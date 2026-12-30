import { Link } from 'react-router'
import { buttonVariants } from '@/components/ui/button'

const FEATURES = [
  {
    title: 'Add your competitors',
    text: 'Give a website address and ARCIP finds the pages worth watching, such as pricing and product pages.',
  },
  {
    title: 'Get researched reports',
    text: 'Each report brings the sources together and compares the competitor with your own product.',
  },
  {
    title: 'Hear about changes',
    text: 'Run research on a schedule and get an email when something important changes.',
  },
]

/** What a signed-out visitor sees at `/`. Signed-in users get the dashboard there instead. */
export function HomePage() {
  return (
    <div className="mx-auto grid min-h-svh w-full max-w-4xl grid-rows-[auto_1fr_auto] gap-12 p-6">
      <header className="flex items-center justify-between gap-4">
        <p className="text-lg font-semibold">ARCIP</p>
        <nav aria-label="Account" className="flex gap-2">
          <Link to="/login" className={buttonVariants({ variant: 'ghost' })}>
            Sign in
          </Link>
          <Link to="/register" className={buttonVariants()}>
            Create account
          </Link>
        </nav>
      </header>
      <main className="grid content-center gap-12">
        <section className="grid gap-4 text-center">
          <h1 className="text-4xl font-semibold text-balance">
            Know what your competitors are doing
          </h1>
          <p className="mx-auto max-w-xl text-lg text-muted-foreground">
            ARCIP researches the companies you compete with and sends you what it finds, with its
            sources.
          </p>
          <p>
            <Link to="/register" className={buttonVariants({ size: 'lg' })}>
              Get started
            </Link>
          </p>
        </section>
        <ul className="grid gap-4 sm:grid-cols-3">
          {FEATURES.map((feature) => (
            <li key={feature.title} className="grid content-start gap-2 rounded-lg border p-4">
              <h2 className="font-medium">{feature.title}</h2>
              <p className="text-sm text-muted-foreground">{feature.text}</p>
            </li>
          ))}
        </ul>
      </main>
      <footer className="text-center text-sm text-muted-foreground">
        Automated Research &amp; Competitive Intelligence Platform
      </footer>
    </div>
  )
}
