import { z } from 'zod'

const schema = z.object({
  VITE_API_URL: z
    .string({ error: 'VITE_API_URL is required' })
    .url({ error: 'VITE_API_URL must be a URL such as http://localhost:8020' })
    .refine((value) => /^https?:\/\//.test(value), {
      error: 'VITE_API_URL must start with http:// or https://',
    })
    .transform((value) => value.replace(/\/+$/, '')),
  /** Optional. Turns on error reporting. Empty means off. */
  VITE_SENTRY_DSN: z
    .string()
    .url({ error: 'VITE_SENTRY_DSN must be a URL, or left empty' })
    .optional()
    .or(z.literal('').transform(() => undefined)),
})

export type Env = z.infer<typeof schema>
export type EnvResult = { ok: true; env: Env } | { ok: false; message: string }

/** Reads the build-time settings; never throws, so the app can show the problem. */
export function parseEnv(raw: Record<string, unknown>): EnvResult {
  const parsed = schema.safeParse(raw)
  if (parsed.success) return { ok: true, env: parsed.data }
  return { ok: false, message: parsed.error.issues.map((issue) => issue.message).join('. ') }
}
