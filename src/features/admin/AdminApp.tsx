import { Navigate, Route, Routes } from 'react-router'
import { AdminPublicOnly, RequireAdmin } from '@/features/admin/AdminGuards'
import { AdminLoginPage } from '@/features/admin/AdminLoginPage'
import { AdminShell } from '@/features/admin/AdminShell'
import { AuditPage } from '@/features/admin/AuditPage'
import { CostsPage } from '@/features/admin/CostsPage'
import { LogsPage } from '@/features/admin/LogsPage'
import { ReviewDetailPage, ReviewPage } from '@/features/admin/ReviewPages'
import { adminSession } from '@/features/admin/session'
import { UserDetailPage } from '@/features/admin/UserDetailPage'
import { UsersPage } from '@/features/admin/UsersPage'
import { NotFound } from '@/routes/NotFound'
import { AdminSessionProvider } from '@/lib/auth/SessionProvider'

/**
 * The whole admin area, loaded only when someone opens /admin. It has its own session, so an
 * admin and a user can be signed in at once in one browser without mixing up.
 */
export function AdminApp() {
  return (
    <AdminSessionProvider session={adminSession}>
      <Routes>
        <Route element={<AdminPublicOnly />}>
          <Route path="login" element={<AdminLoginPage />} />
        </Route>
        <Route element={<RequireAdmin />}>
          <Route element={<AdminShell />}>
            <Route index element={<Navigate to="users" replace />} />
            <Route path="users" element={<UsersPage />} />
            <Route path="users/:id" element={<UserDetailPage />} />
            <Route path="logs" element={<LogsPage />} />
            <Route path="review" element={<ReviewPage />} />
            <Route path="review/:id" element={<ReviewDetailPage />} />
            <Route path="costs" element={<CostsPage />} />
            <Route path="audit" element={<AuditPage />} />
          </Route>
        </Route>
        <Route path="*" element={<NotFound />} />
      </Routes>
    </AdminSessionProvider>
  )
}
