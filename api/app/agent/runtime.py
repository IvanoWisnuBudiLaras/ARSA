"""Loop eksekusi terkendali untuk agen keputusan ARSA.

Runtime membatasi langkah, token, durasi total, pengulangan tanpa kemajuan,
dan memvalidasi setiap usulan alat melalui ``ToolRegistry`` sebelum eksekusi.
"""

from __future__ import annotations

import json
import time
from typing import Any

from app.agent.contracts import (
    AgentRunResult,
    AgentTraceEntry,
    RuntimeConfig,
    RuntimeContext,
)
from app.agent.registry import (
    ToolAuthorizationError,
    ToolRegistry,
    ToolRegistryError,
    ToolValidationError,
)
from app.ai.contracts import MinimumContext, ProviderError
from app.ai.provider import AIProvider, invoke_provider


def _estimate_tokens(text: str) -> int:
    """Estimasi konservatif token berbasis panjang karakter agar deterministik."""
    if not text:
        return 0
    return max(1, (len(text) + 3) // 4)


def _call_fingerprint(tool_name: str, arguments: dict[str, Any]) -> str:
    canonical = json.dumps(arguments, sort_keys=True, separators=(",", ":"), default=str)
    return f"{tool_name}:{canonical}"


class AgentRuntime:
    """Menjalankan loop agen terbatas dengan jejak audit tanpa data rahasia."""

    def __init__(self, *, provider: AIProvider, registry: ToolRegistry) -> None:
        self._provider = provider
        self._registry = registry

    def run(
        self,
        context: RuntimeContext,
        *,
        config: RuntimeConfig | None = None,
    ) -> AgentRunResult:
        cfg = config or RuntimeConfig()
        start_wall = time.monotonic()
        trace: list[AgentTraceEntry] = []
        seen_calls: set[str] = set()
        tokens_used = _estimate_tokens(context.question)
        last_output: dict[str, Any] | None = None

        if tokens_used > cfg.max_tokens:
            return AgentRunResult(
                status="stopped",
                stop_reason="token_limit_exceeded",
                steps_executed=0,
                tokens_used=tokens_used,
                trace=trace,
            )

        for step in range(1, cfg.max_steps + 1):
            elapsed = time.monotonic() - start_wall
            if elapsed >= cfg.max_wall_seconds:
                return AgentRunResult(
                    status="stopped",
                    stop_reason="wall_time_exceeded",
                    steps_executed=step - 1,
                    tokens_used=tokens_used,
                    trace=trace,
                    last_tool_output=last_output,
                )

            min_ctx = MinimumContext(
                request_id=context.request_id,
                business_id=context.business_id,
                profile_version=context.profile_version,
                question=context.question,
                allowed_tools=list(context.allowed_tools),
                evidence_ids=list(context.evidence_ids),
            )

            call_start = time.monotonic()
            try:
                response = invoke_provider(self._provider, min_ctx)
            except ProviderError as exc:
                duration_ms = int((time.monotonic() - call_start) * 1000)
                trace.append(
                    AgentTraceEntry(
                        step=step,
                        tool_name="provider",
                        status="rejected" if exc.kind == "invalid_tool_proposal" else "error",
                        duration_ms=duration_ms,
                        reason=exc.kind,
                    )
                )
                return AgentRunResult(
                    status="stopped" if exc.kind == "invalid_tool_proposal" else "failed",
                    stop_reason=exc.kind,
                    steps_executed=step,
                    tokens_used=tokens_used,
                    trace=trace,
                    last_tool_output=last_output,
                )

            response_tokens = _estimate_tokens(response.text or "") + sum(
                _estimate_tokens(json.dumps(tc.arguments, sort_keys=True, default=str))
                for tc in response.tool_calls
            )
            tokens_used += response_tokens
            if tokens_used > cfg.max_tokens:
                trace.append(
                    AgentTraceEntry(
                        step=step,
                        tool_name="runtime",
                        status="stopped",
                        duration_ms=int((time.monotonic() - call_start) * 1000),
                        reason="token_limit_exceeded",
                    )
                )
                return AgentRunResult(
                    status="stopped",
                    stop_reason="token_limit_exceeded",
                    steps_executed=step,
                    tokens_used=tokens_used,
                    trace=trace,
                    last_tool_output=last_output,
                )

            if response.kind == "answer":
                return AgentRunResult(
                    status="completed",
                    final_text=response.text,
                    steps_executed=step,
                    tokens_used=tokens_used,
                    trace=trace,
                    last_tool_output=last_output,
                )

            for proposal in response.tool_calls:
                tool_start = time.monotonic()
                fingerprint = _call_fingerprint(proposal.tool_name, proposal.arguments)
                if fingerprint in seen_calls:
                    trace.append(
                        AgentTraceEntry(
                            step=step,
                            tool_name=proposal.tool_name,
                            status="stopped",
                            duration_ms=int((time.monotonic() - tool_start) * 1000),
                            reason="repeated_no_progress",
                        )
                    )
                    return AgentRunResult(
                        status="stopped",
                        stop_reason="repeated_no_progress",
                        steps_executed=step,
                        tokens_used=tokens_used,
                        trace=trace,
                        last_tool_output=last_output,
                    )
                seen_calls.add(fingerprint)

                try:
                    tool, validated_input = self._registry.validate_and_authorize(
                        proposal.tool_name,
                        proposal.arguments,
                        role=context.role,
                    )
                except ToolRegistryError:
                    trace.append(
                        AgentTraceEntry(
                            step=step,
                            tool_name=proposal.tool_name,
                            status="rejected",
                            duration_ms=int((time.monotonic() - tool_start) * 1000),
                            reason="unknown_tool",
                        )
                    )
                    return AgentRunResult(
                        status="stopped",
                        stop_reason="unknown_tool",
                        steps_executed=step,
                        tokens_used=tokens_used,
                        trace=trace,
                        last_tool_output=last_output,
                    )
                except ToolAuthorizationError:
                    trace.append(
                        AgentTraceEntry(
                            step=step,
                            tool_name=proposal.tool_name,
                            status="rejected",
                            duration_ms=int((time.monotonic() - tool_start) * 1000),
                            reason="unauthorized_role",
                        )
                    )
                    return AgentRunResult(
                        status="stopped",
                        stop_reason="unauthorized_role",
                        steps_executed=step,
                        tokens_used=tokens_used,
                        trace=trace,
                        last_tool_output=last_output,
                    )
                except ToolValidationError:
                    trace.append(
                        AgentTraceEntry(
                            step=step,
                            tool_name=proposal.tool_name,
                            status="rejected",
                            duration_ms=int((time.monotonic() - tool_start) * 1000),
                            reason="invalid_arguments",
                        )
                    )
                    return AgentRunResult(
                        status="stopped",
                        stop_reason="invalid_arguments",
                        steps_executed=step,
                        tokens_used=tokens_used,
                        trace=trace,
                        last_tool_output=last_output,
                    )

                try:
                    result = tool.handler(context, validated_input)
                except PermissionError:
                    trace.append(
                        AgentTraceEntry(
                            step=step,
                            tool_name=tool.name,
                            status="rejected",
                            duration_ms=int((time.monotonic() - tool_start) * 1000),
                            reason="cross_business_denied",
                        )
                    )
                    return AgentRunResult(
                        status="stopped",
                        stop_reason="cross_business_denied",
                        steps_executed=step,
                        tokens_used=tokens_used,
                        trace=trace,
                        last_tool_output=last_output,
                    )
                except Exception:
                    trace.append(
                        AgentTraceEntry(
                            step=step,
                            tool_name=tool.name,
                            status="error",
                            duration_ms=int((time.monotonic() - tool_start) * 1000),
                            reason="tool_execution_error",
                        )
                    )
                    return AgentRunResult(
                        status="failed",
                        stop_reason="tool_execution_error",
                        steps_executed=step,
                        tokens_used=tokens_used,
                        trace=trace,
                        last_tool_output=last_output,
                    )

                duration_ms = int((time.monotonic() - tool_start) * 1000)
                trace.append(
                    AgentTraceEntry(
                        step=step,
                        tool_name=tool.name,
                        status="ok",
                        duration_ms=duration_ms,
                    )
                )
                last_output = result

        return AgentRunResult(
            status="stopped",
            stop_reason="max_steps_exceeded",
            steps_executed=cfg.max_steps,
            tokens_used=tokens_used,
            trace=trace,
            last_tool_output=last_output,
        )
