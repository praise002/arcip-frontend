export type NavItem = { to: string; label: string; end?: boolean }

/** The main navigation. Each milestone adds its pages here. */
export const NAV: NavItem[] = [
  { to: '/', label: 'Dashboard', end: true },
  { to: '/products', label: 'Products' },
  { to: '/competitors', label: 'Competitors' },
  { to: '/research', label: 'Research' },
  { to: '/reports', label: 'Reports' },
  { to: '/alerts', label: 'Alerts' },
  { to: '/settings', label: 'Settings' },
]
