import { screen } from '@testing-library/react'
import type { RouteObject } from 'react-router'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { renderRoutes, SIGNED_IN, testSession } from '@/test/renderRoutes'

let broken = true

function Bomb() {
  if (broken) throw new Error('database password is hunter2')
  return <p>Recovered</p>
}

const bomb: RouteObject = { path: 'boom', element: <Bomb /> }
const failingLoader: RouteObject = {
  path: 'loader',
  loader: () => {
    throw new Error('loader exploded')
  },
  element: <p>Never shown</p>,
}

function renderAt(path: string) {
  return renderRoutes(path, { session: testSession(SIGNED_IN), extra: [bomb, failingLoader] })
}

afterEach(() => {
  broken = true
  vi.restoreAllMocks()
})

describe('routes', () => {
  it('shows the home page at /', async () => {
    renderAt('/')

    expect(await screen.findByRole('heading', { level: 1, name: 'Dashboard' })).toBeInTheDocument()
  })

  it.each(['/nope', '/a/b/c'])('shows the not-found page at %s, with a way home', (path) => {
    renderAt(path)

    expect(screen.getByRole('heading', { level: 1, name: 'Page not found' })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Go to the home page' })).toHaveAttribute('href', '/')
  })
})

describe('error page', () => {
  it('replaces a page that throws, with a Try again button', () => {
    vi.spyOn(console, 'error').mockImplementation(() => undefined)

    renderAt('/boom')

    expect(
      screen.getByRole('heading', { level: 1, name: 'Something went wrong' }),
    ).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Try again' })).toBeInTheDocument()
  })

  it('does not show the error text to the person', () => {
    vi.spyOn(console, 'error').mockImplementation(() => undefined)

    renderAt('/boom')

    expect(screen.queryByText(/hunter2/)).not.toBeInTheDocument()
  })

  it('shows the page again when Try again is pressed and the cause is gone', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => undefined)
    const { user } = renderAt('/boom')

    broken = false
    await user.click(screen.getByRole('button', { name: 'Try again' }))

    expect(screen.getByText('Recovered')).toBeInTheDocument()
  })

  it('shows the error page again when the cause is still there', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => undefined)
    const { user } = renderAt('/boom')

    await user.click(screen.getByRole('button', { name: 'Try again' }))

    expect(screen.getByRole('heading', { name: 'Something went wrong' })).toBeInTheDocument()
  })

  it('goes away when the person follows the link home', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => undefined)
    const { user } = renderAt('/boom')

    await user.click(screen.getByRole('link', { name: 'Go to the home page' }))

    expect(await screen.findByRole('heading', { level: 1, name: 'Dashboard' })).toBeInTheDocument()
  })

  it('also covers a failure outside the page, such as a loader', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => undefined)

    renderAt('/loader')

    expect(
      await screen.findByRole('heading', { level: 1, name: 'Something went wrong' }),
    ).toBeInTheDocument()
    expect(screen.queryByText(/loader exploded/)).not.toBeInTheDocument()
  })
})

describe('first load of a page that is downloaded on demand', () => {
  it('shows the loading screen while the page is on its way', () => {
    const warn = vi.spyOn(console, 'warn')
    const pending: RouteObject = { path: 'slow', lazy: () => new Promise<never>(() => undefined) }

    renderRoutes('/slow', { extra: [pending] })

    expect(screen.getByRole('status')).toHaveTextContent('Loading…')
    expect(warn).not.toHaveBeenCalledWith(expect.stringContaining('HydrateFallback'))
  })
})
