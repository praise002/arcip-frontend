import { render, screen, within } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { Markdown } from '@/components/Markdown'

const view = (text: string) => render(<Markdown>{text}</Markdown>)

describe('Markdown (a report is text from a model reading the web)', () => {
  it('drops raw HTML instead of running or showing it', () => {
    const { container } = view(
      'Hello <script>window.hacked = 1</script><img src=x onerror="window.hacked = 2"> <b>bold</b> there',
    )
    expect(container.querySelector('script')).toBeNull()
    expect(container.querySelector('img')).toBeNull()
    expect(container.querySelector('b')).toBeNull()
    expect((window as unknown as { hacked?: number }).hacked).toBeUndefined()
    expect(container).toHaveTextContent('Hello')
  })

  it('does not load images, so a report cannot track the reader', () => {
    const { container } = view('![pixel](https://tracker.example/p.gif)')
    expect(container.querySelector('img')).toBeNull()
  })

  it('does not turn a javascript: or data: link into a link', () => {
    view('[click me](javascript:alert(1)) and [also](data:text/html;base64,AAAA)')
    expect(screen.queryByRole('link')).not.toBeInTheDocument()
    expect(screen.getByText('click me')).toBeInTheDocument()
  })

  it('opens a normal link safely', () => {
    view('[Their pricing](https://rival.example/pricing)')
    const link = screen.getByRole('link', { name: 'Their pricing' })
    expect(link).toHaveAttribute('href', 'https://rival.example/pricing')
    expect(link).toHaveAttribute('target', '_blank')
    expect(link).toHaveAttribute('rel', 'noopener noreferrer')
  })

  it('moves every heading down one level, because the page already has an h1', () => {
    const { container } = view('# One\n\n## Two\n\n### Three')
    expect(container.querySelector('h1')).toBeNull()
    expect(within(container).getByRole('heading', { level: 2, name: 'One' })).toBeInTheDocument()
    expect(within(container).getByRole('heading', { level: 3, name: 'Two' })).toBeInTheDocument()
    expect(within(container).getByRole('heading', { level: 4, name: 'Three' })).toBeInTheDocument()
  })

  it('renders lists, bold text and tables', () => {
    const { container } = view('- one\n- two\n\n**strong**\n\n| a | b |\n|---|---|\n| 1 | 2 |')
    expect(container.querySelectorAll('li')).toHaveLength(2)
    expect(container.querySelector('strong')).toHaveTextContent('strong')
    expect(container.querySelector('table')).not.toBeNull()
  })
})
