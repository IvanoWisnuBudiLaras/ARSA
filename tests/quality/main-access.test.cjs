// Jalankan dari akar repo dengan node --test tests/quality/main-access.test.cjs.
const { test } = require('node:test')
const assert = require('node:assert/strict')
const { readFileSync } = require('node:fs')
const source = readFileSync('.github/workflows/main-access.yml', 'utf8').split('script: |\n')[1]
const AsyncFunction = Object.getPrototypeOf(async () => {}).constructor
const run = new AsyncFunction('github', 'context', source)
const approval = { user: { login: 'Owner' }, state: 'APPROVED', commit_id: 'abc' }

function scenario(name, permission, reviews, expected, shared = false) {
  test(name, async () => {
    const statuses = []
    const pr = { head: { sha: 'abc' }, user: { login: 'author' }, number: 1 }
    const list = [pr]
    if (shared) list.push({ ...pr, number: 2, user: { login: 'team' } })
    const repos = {
      getCollaboratorPermissionLevel: async ({ username }) => ({
        data: { permission: username === 'team' ? 'write' : permission }
      }),
      createCommitStatus: async status => statuses.push(status)
    }
    const github = {
      rest: { repos, pulls: { list, listReviews: reviews } },
      paginate: async items => items
    }
    await run(github, { repo: { owner: 'owner', repo: 'ARSA' } })
    assert.deepEqual(statuses.map(s => s.state), ['pending', expected])
    assert.equal(statuses[1].sha, 'abc')
    assert.equal(statuses[1].context, 'ARSA / Akses main')
  })
}

for (const role of ['admin', 'write', 'maintain']) scenario(role, role, [], 'success')
for (const role of ['read', 'none', 'triage']) scenario(role, role, [], 'failure')
scenario('Pemilik menyetujui revisi terbaru', 'read', [approval], 'success')
scenario('Akun lain menyetujui', 'read', [{ ...approval, user: { login: 'other' } }], 'failure')
scenario('Revisi lama', 'read', [{ ...approval, commit_id: 'old' }], 'failure')
for (const state of ['DISMISSED', 'CHANGES_REQUESTED']) {
  scenario(state, 'read', [approval, { ...approval, state }], 'failure')
}
scenario('Dua PR berbagi commit', 'read', [], 'failure', true)
