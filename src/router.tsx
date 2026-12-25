import type { RouteObject } from 'react-router'
import { RouteBoundary } from '@/components/RouteBoundary'
import { RouteError } from '@/components/RouteError'
import { Home } from '@/routes/Home'
import { NotFound } from '@/routes/NotFound'

/** Every page of the app. `extra` is for tests that need a page of their own. */
export function appRoutes(extra: RouteObject[] = []): RouteObject[] {
  return [
    {
      element: <RouteBoundary />,
      errorElement: <RouteError />,
      children: [
        { index: true, element: <Home /> },
        ...extra,
        { path: '*', element: <NotFound /> },
      ],
    },
  ]
}
