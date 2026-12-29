import type { ComponentProps } from 'react'
import ReactMarkdown from 'react-markdown'
import remarkGfm from 'remark-gfm'
import { ExternalLink } from '@/components/ExternalLink'

/** A report's text can start with `#`, but the page already has its one h1: shift headings down. */
function shifted(level: 2 | 3 | 4 | 5 | 6) {
  const Tag = `h${level}` as const
  return function Heading({ children }: ComponentProps<'h2'>) {
    return <Tag className="mt-4 mb-2 font-semibold">{children}</Tag>
  }
}

/**
 * Renders text from the backend as markdown, and nothing else. Raw HTML in it is dropped, images
 * are not loaded (no tracking pixels), and links go through the same check as every other link.
 */
export function Markdown({ children }: { children: string }) {
  return (
    <div className="prose-like grid gap-2 leading-relaxed [&_li]:ml-5 [&_ol]:list-decimal [&_table]:w-full [&_td]:border [&_td]:p-1 [&_th]:border [&_th]:p-1 [&_ul]:list-disc">
      <ReactMarkdown
        remarkPlugins={[remarkGfm]}
        skipHtml
        components={{
          h1: shifted(2),
          h2: shifted(3),
          h3: shifted(4),
          h4: shifted(5),
          h5: shifted(6),
          h6: shifted(6),
          a: ({ href, children: label }) => <ExternalLink href={href}>{label}</ExternalLink>,
          img: () => null,
        }}
      >
        {children}
      </ReactMarkdown>
    </div>
  )
}
