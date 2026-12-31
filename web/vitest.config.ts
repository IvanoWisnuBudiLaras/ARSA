import path from 'node:path';
import { defineConfig } from 'vitest/config';

export default defineConfig({
	esbuild: {
		jsx: 'automatic'
	},
	resolve: {
		alias: {
			'@': path.resolve('./src'),
			$lib: path.resolve('./src/lib')
		}
	},
	test: {
		include: ['src/tests/**/*.test.ts'],
		environment: 'node'
	}
});
