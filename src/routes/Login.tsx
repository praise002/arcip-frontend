import { Link } from 'react-router'

/** Placeholder until the sign-in form (F1.4). */
export function Login() {
  return (
    <main className="mx-auto max-w-md p-6">
      <h1 className="text-2xl font-semibold">Sign in</h1>
      <p className="mt-2 text-neutral-600">
        New here?{' '}
        <Link to="/register" className="underline">
          Create an account
        </Link>
      </p>
    </main>
  )
}
