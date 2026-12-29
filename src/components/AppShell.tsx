import { useEffect, useRef, useState } from 'react'
import { Link, NavLink, Outlet, useLocation } from 'react-router'
import { Button } from '@/components/ui/button'
import { NAV } from '@/components/nav'
import { useProfile } from '@/features/profile/useProfile'
import { useSession } from '@/lib/auth/context'
import { cn } from '@/lib/utils'

function UserMenu() {
  const { data: profile } = useProfile()
  const { logout, logoutAll } = useSession()
  const [open, setOpen] = useState(false)
  const [busy, setBusy] = useState(false)
  const name = profile ? `${profile.first_name} ${profile.last_name}`.trim() : 'Account'

  useEffect(() => {
    if (!open) return
    const close = (event: KeyboardEvent) => event.key === 'Escape' && setOpen(false)
    document.addEventListener('keydown', close)
    return () => document.removeEventListener('keydown', close)
  }, [open])

  async function run(action: () => Promise<void>) {
    setBusy(true)
    await action()
  }

  return (
    <div className="relative">
      <Button
        variant="outline"
        aria-expanded={open}
        aria-controls="user-menu"
        onClick={() => setOpen((value) => !value)}
      >
        {name}
      </Button>
      {open ? (
        <div
          id="user-menu"
          className="absolute right-0 z-10 mt-1 grid w-60 gap-1 rounded-md border bg-white p-2 shadow-md"
        >
          {profile ? <p className="px-2 py-1 text-sm text-neutral-600">{profile.email}</p> : null}
          <Button variant="ghost" disabled={busy} onClick={() => void run(logout)}>
            Sign out
          </Button>
          <Button variant="ghost" disabled={busy} onClick={() => void run(logoutAll)}>
            Sign out of all devices
          </Button>
        </div>
      ) : null}
    </div>
  )
}

function RestoredNotice() {
  const { restored, dismissRestored } = useSession()
  if (!restored) return null
  return (
    <div
      role="status"
      className="flex items-center justify-between gap-4 bg-amber-50 px-6 py-3 text-sm text-amber-950"
    >
      <p>Your account was restored. Your schedule is paused; turn it back on in Settings.</p>
      <Button variant="ghost" onClick={dismissRestored}>
        Dismiss
      </Button>
    </div>
  )
}

/** The frame around every signed-in page: skip link, header, navigation, notices, the page. */
export function AppShell() {
  const location = useLocation()
  const main = useRef<HTMLElement>(null)
  const first = useRef(true)

  // Move focus to the page when it changes, so keyboard and screen reader users start there.
  useEffect(() => {
    if (first.current) {
      first.current = false
      return
    }
    main.current?.focus()
  }, [location.pathname])

  return (
    <div className="min-h-screen bg-neutral-50">
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:absolute focus:top-2 focus:left-2 focus:z-20 focus:rounded focus:bg-white focus:p-2"
      >
        Skip to content
      </a>
      <header className="flex items-center justify-between gap-4 border-b bg-white px-6 py-3">
        <div className="flex items-center gap-6">
          <Link to="/" className="text-lg font-semibold">
            ARCIP
          </Link>
          <nav aria-label="Main" className="flex gap-4 text-sm">
            {NAV.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                className={({ isActive }) =>
                  cn('py-1', isActive ? 'font-semibold underline' : 'text-neutral-600')
                }
              >
                {item.label}
              </NavLink>
            ))}
          </nav>
        </div>
        <UserMenu />
      </header>
      <RestoredNotice />
      <main id="main" ref={main} tabIndex={-1} className="mx-auto max-w-5xl p-6 outline-none">
        <Outlet />
      </main>
    </div>
  )
}
