import { createBrowserRouter } from 'react-router'
import { RouterProvider } from 'react-router/dom'
import { session } from '@/lib/auth'
import { SessionProvider } from '@/lib/auth/SessionProvider'
import { appRoutes } from '@/router'

const router = createBrowserRouter(appRoutes())

export default function App() {
  return (
    <SessionProvider session={session}>
      <RouterProvider router={router} />
    </SessionProvider>
  )
}
