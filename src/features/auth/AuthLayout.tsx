import type { ReactNode } from 'react'

/** The frame around every sign-in page: a heading, an optional line under it, then the form. */
export function AuthLayout({
  title,
  intro,
  children,
}: {
  title: string
  intro?: ReactNode
  children: ReactNode
}) {
  return (
    <main className="mx-auto grid w-full max-w-md gap-6 p-6 pt-12">
      <header className="grid gap-2">
        <h1 className="text-2xl font-semibold">{title}</h1>
        {intro ? <div className="text-neutral-600">{intro}</div> : null}
      </header>
      {children}
    </main>
  )
}
