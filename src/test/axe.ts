import { axe } from 'vitest-axe'
import { expect } from 'vitest'

/** Fails the test if the rendered page has an accessibility violation axe can detect. */
export async function expectNoA11yViolations(container: HTMLElement): Promise<void> {
  const results = await axe(container)
  const found = results.violations.map((v) => `${v.id}: ${v.help} (${v.nodes.length})`)
  expect(found).toEqual([])
}
