import type { ComponentType } from 'react'
import type { RouteObject } from 'react-router'
import { AppShell } from '@/components/AppShell'
import { LoadingScreen } from '@/components/LoadingScreen'
import { RouteBoundary } from '@/components/RouteBoundary'
import { RouteError } from '@/components/RouteError'
import { PublicOnly, RequireAuth } from '@/routes/guards'
import { CallbackPage } from '@/features/auth/CallbackPage'
import { ForgotPasswordPage } from '@/features/auth/ForgotPasswordPage'
import { LoginPage } from '@/features/auth/LoginPage'
import { RegisterPage } from '@/features/auth/RegisterPage'
import { VerifyEmailPage } from '@/features/auth/VerifyEmailPage'
import { NotFound } from '@/routes/NotFound'

/**
 * A page that is downloaded when it is first opened, so the first load carries only what the
 * sign-in pages need. (Reports pull in the markdown renderer, the largest dependency.)
 */
function page<M extends Record<string, ComponentType>>(load: () => Promise<M>, name: keyof M) {
  return { lazy: async () => ({ Component: (await load())[name] }) }
}

/**
 * Every page of the app. `extra` (no guard) and `protectedExtra` (behind sign-in) are for tests
 * that need a page of their own.
 */
export function appRoutes(
  extra: RouteObject[] = [],
  protectedExtra: RouteObject[] = [],
): RouteObject[] {
  return [
    {
      element: <RouteBoundary />,
      errorElement: <RouteError />,
      // Shown on a first load that lands on a page which is still downloading.
      HydrateFallback: LoadingScreen,
      children: [
        {
          element: <PublicOnly />,
          children: [
            { path: 'login', element: <LoginPage /> },
            { path: 'register', element: <RegisterPage /> },
            { path: 'forgot-password', element: <ForgotPasswordPage /> },
            { path: 'verify-email', element: <VerifyEmailPage /> },
          ],
        },
        {
          element: <RequireAuth />,
          children: [
            {
              element: <AppShell />,
              children: [
                {
                  index: true,
                  ...page(() => import('@/features/dashboard/DashboardPage'), 'DashboardPage'),
                },
                {
                  path: 'products',
                  ...page(() => import('@/features/products/ProductsPage'), 'ProductsPage'),
                },
                {
                  path: 'competitors',
                  ...page(
                    () => import('@/features/competitors/CompetitorsPage'),
                    'CompetitorsPage',
                  ),
                },
                {
                  path: 'competitors/:id',
                  ...page(
                    () => import('@/features/competitors/CompetitorDetailPage'),
                    'CompetitorDetailPage',
                  ),
                },
                {
                  path: 'research',
                  ...page(() => import('@/features/research/ResearchPage'), 'ResearchPage'),
                },
                {
                  path: 'reports',
                  ...page(() => import('@/features/reports/ReportsPage'), 'ReportsPage'),
                },
                {
                  path: 'reports/:id',
                  ...page(() => import('@/features/reports/ReportPage'), 'ReportPage'),
                },
                {
                  path: 'settings',
                  ...page(() => import('@/features/settings/SettingsPage'), 'SettingsPage'),
                },
                {
                  path: 'alerts',
                  ...page(() => import('@/features/alerts/AlertsPage'), 'AlertsPage'),
                },
                {
                  path: 'alerts/:id',
                  ...page(() => import('@/features/alerts/AlertPage'), 'AlertPage'),
                },
                ...protectedExtra,
              ],
            },
          ],
        },
        // The admin area is its own app with its own session, loaded only when it is opened.
        {
          path: 'admin/*',
          lazy: async () => ({
            Component: (await import('@/features/admin/AdminApp')).AdminApp,
          }),
        },
        // Outside PublicOnly: signing in here must not redirect before the saved path is used.
        { path: 'auth/callback', element: <CallbackPage /> },
        ...extra,
        { path: '*', element: <NotFound /> },
      ],
    },
  ]
}
