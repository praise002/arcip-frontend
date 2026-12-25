import { Link } from 'react-router'

export function NotFound() {
  return (
    <main className="mx-auto flex min-h-screen max-w-lg flex-col justify-center gap-4 p-6">
      <h1 className="text-2xl font-semibold">Page not found</h1>
      <p className="text-neutral-600">There is nothing at this address.</p>
      <Link className="underline" to="/">
        Go to the home page
      </Link>
    </main>
  )
}
