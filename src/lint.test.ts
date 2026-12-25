import { ESLint } from 'eslint'
import { describe, expect, it } from 'vitest'

const eslint = new ESLint({ cwd: process.cwd() })

async function lint(code: string, filePath: string) {
  const [result] = await eslint.lintText(code, { filePath })
  return result?.messages ?? []
}

const rules = (messages: { ruleId: string | null }[]) => messages.map((m) => m.ruleId)

describe('lint rules (AC-SCF-10)', { timeout: 30_000 }, () => {
  it('rejects dangerouslySetInnerHTML', async () => {
    const code = `export const A = ({ html }: { html: string }) => <div dangerouslySetInnerHTML={{ __html: html }} />\n`
    const messages = await lint(code, 'src/features/x/A.tsx')
    expect(messages.some((m) => /dangerouslySetInnerHTML/.test(m.message))).toBe(true)
  })

  it('rejects fetch outside src/lib/api', async () => {
    const messages = await lint(`export const go = () => fetch('/x')\n`, 'src/features/x/go.ts')
    expect(messages.some((m) => /fetch/.test(m.message))).toBe(true)
  })

  it('rejects window.fetch outside src/lib/api', async () => {
    const messages = await lint(
      `export const go = () => window.fetch('/x')\n`,
      'src/features/x/go.ts',
    )
    expect(messages.some((m) => /fetch/.test(m.message))).toBe(true)
  })

  it('allows fetch inside src/lib/api', async () => {
    const messages = await lint(`export const go = () => fetch('/x')\n`, 'src/lib/api/go.ts')
    expect(messages.filter((m) => /fetch/.test(m.message))).toEqual([])
  })

  it('allows fetch in tests, e2e and scripts', async () => {
    for (const path of ['src/x.test.ts', 'e2e/x.spec.ts', 'scripts/x.mjs', 'src/test/x.ts']) {
      const messages = await lint(`export const go = () => fetch('/x')\n`, path)
      expect(messages.filter((m) => /fetch/.test(m.message))).toEqual([])
    }
  })

  it('rejects an image without alt text (jsx-a11y)', async () => {
    const messages = await lint(
      `export const A = () => <img src="/a.png" />\n`,
      'src/features/x/A.tsx',
    )
    expect(rules(messages)).toContain('jsx-a11y/alt-text')
  })

  it('rejects a hook called conditionally (react-hooks)', async () => {
    const code = `import { useState } from 'react'\nexport function A({ on }: { on: boolean }) {\n  if (on) useState(0)\n  return null\n}\n`
    const messages = await lint(code, 'src/features/x/A.tsx')
    expect(rules(messages)).toContain('react-hooks/rules-of-hooks')
  })

  it('rejects console.log in app code', async () => {
    const messages = await lint(
      `export const go = () => console.log('x')\n`,
      'src/features/x/go.ts',
    )
    expect(rules(messages)).toContain('no-console')
  })
})
