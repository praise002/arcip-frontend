// @vitest-environment node
import { spawnSync } from 'node:child_process'
import { expect, it } from 'vitest'

it('schema.d.ts is what openapi.json generates (no drift)', () => {
  const run = spawnSync('node', ['scripts/gen-api.mjs', '--check'], { encoding: 'utf8' })

  expect(run.stderr).toBe('')
  expect(run.status).toBe(0)
})
