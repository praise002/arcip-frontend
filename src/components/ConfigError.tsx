export function ConfigError({ message }: { message: string }) {
  return (
    <main className="mx-auto flex min-h-screen max-w-lg flex-col justify-center gap-3 p-6">
      <h1 className="text-xl font-semibold">ARCIP is not configured</h1>
      <p role="alert" className="text-red-700">
        {message}
      </p>
      <p className="text-sm text-neutral-600">
        Copy <code>.env.example</code> to <code>.env</code>, set the values, and restart the dev
        server.
      </p>
    </main>
  )
}
