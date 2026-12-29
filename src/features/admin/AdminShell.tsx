import { useEffect, useRef } from 'react'
import { NavLink, Outlet, useLocation } from 'react-router'
import { Button } from '@/components/ui/button'
import { adminEmail, forgetAdminEmail } from '@/features/admin/session'
import { useAdminSession } from '@/lib/auth/context'
import { cn } from '@/lib/utils'

const NAV = [
  { to: '/admin/users', label: 'Users' },
  { to: '/admin/logs', label: 'Research logs' },
  { to: '/admin/review', label: 'Review queue' },
  { to: '/admin/costs', label: 'Costs' },
  { to: '/admin/audit', label: 'Audit log' },
]

/** The frame around admin pages. A different header from the app, so the two are never mixed up. */
export function AdminShell() {
  const { logout } = useAdminSession()
  const location = useLocation()
  const main = useRef<HTMLElement>(null)
  const first = useRef(true)

  useEffect(() => {
    if (first.current) {
      first.current = false
      return
    }
    main.current?.focus()
  }, [location.pathname])

  return (
    <div className="min-h-screen bg-neutral-100">
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:absolute focus:top-2 focus:left-2 focus:z-20 focus:rounded focus:bg-white focus:p-2"
      >
        Skip to content
      </a>
      <header className="flex items-center justify-between gap-4 bg-neutral-900 px-6 py-3 text-white">
        <div className="flex items-center gap-6">
          <span className="text-lg font-semibold">ARCIP Admin</span>
          <nav aria-label="Admin" className="flex gap-4 text-sm">
            {NAV.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                className={({ isActive }) =>
                  cn('py-1', isActive ? 'font-semibold underline' : 'text-neutral-300')
                }
              >
                {item.label}
              </NavLink>
            ))}
          </nav>
        </div>
        <div className="flex items-center gap-3 text-sm">
          <span>{adminEmail() ?? 'Admin'}</span>
          <Button
            variant="outline"
            className="text-neutral-900"
            onClick={() => {
              forgetAdminEmail()
              void logout()
            }}
          >
            Sign out
          </Button>
        </div>
      </header>
      <main id="main" ref={main} tabIndex={-1} className="mx-auto max-w-6xl p-6 outline-none">
        <Outlet />
      </main>
    </div>
  )
}
