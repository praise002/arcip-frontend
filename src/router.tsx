import type { RouteObject } from 'react-router'
import { AppShell } from '@/components/AppShell'
import { RouteBoundary } from '@/components/RouteBoundary'
import { RouteError } from '@/components/RouteError'
import { PublicOnly, RequireAuth } from '@/routes/guards'
import { CallbackPage } from '@/features/auth/CallbackPage'
import { SettingsPage } from '@/features/settings/SettingsPage'
import { AlertPage } from '@/features/alerts/AlertPage'
import { AlertsPage } from '@/features/alerts/AlertsPage'
import { DashboardPage } from '@/features/dashboard/DashboardPage'
import { CompetitorDetailPage } from '@/features/competitors/CompetitorDetailPage'
import { CompetitorsPage } from '@/features/competitors/CompetitorsPage'
import { ReportPage } from '@/features/reports/ReportPage'
import { ReportsPage } from '@/features/reports/ReportsPage'
import { ResearchPage } from '@/features/research/ResearchPage'
import { ProductsPage } from '@/features/products/ProductsPage'
import { ForgotPasswordPage } from '@/features/auth/ForgotPasswordPage'
import { LoginPage } from '@/features/auth/LoginPage'
import { RegisterPage } from '@/features/auth/RegisterPage'
import { VerifyEmailPage } from '@/features/auth/VerifyEmailPage'
import { NotFound } from '@/routes/NotFound'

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
                { index: true, element: <DashboardPage /> },
                { path: 'products', element: <ProductsPage /> },
                { path: 'competitors', element: <CompetitorsPage /> },
                { path: 'competitors/:id', element: <CompetitorDetailPage /> },
                { path: 'research', element: <ResearchPage /> },
                { path: 'reports', element: <ReportsPage /> },
                { path: 'reports/:id', element: <ReportPage /> },
                { path: 'settings', element: <SettingsPage /> },
                { path: 'alerts', element: <AlertsPage /> },
                { path: 'alerts/:id', element: <AlertPage /> },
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
