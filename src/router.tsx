import type { RouteObject } from 'react-router'
import { AppShell } from '@/components/AppShell'
import { RouteBoundary } from '@/components/RouteBoundary'
import { RouteError } from '@/components/RouteError'
import { Home } from '@/routes/Home'
import { PublicOnly, RequireAuth } from '@/routes/guards'
import { CallbackPage } from '@/features/auth/CallbackPage'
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
                { index: true, element: <Home /> },
                { path: 'products', element: <ProductsPage /> },
                { path: 'competitors', element: <CompetitorsPage /> },
                { path: 'competitors/:id', element: <CompetitorDetailPage /> },
                { path: 'research', element: <ResearchPage /> },
                { path: 'reports', element: <ReportsPage /> },
                { path: 'reports/:id', element: <ReportPage /> },
                ...protectedExtra,
              ],
            },
          ],
        },
        // Outside PublicOnly: signing in here must not redirect before the saved path is used.
        { path: 'auth/callback', element: <CallbackPage /> },
        ...extra,
        { path: '*', element: <NotFound /> },
      ],
    },
  ]
}
