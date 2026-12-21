import Markdown, { type Components } from 'react-markdown'
import remarkBreaks from 'remark-breaks'

const ALLOWED = ['p', 'br', 'strong', 'em', 'del', 'ul', 'ol', 'li', 'a', 'h1', 'h2', 'h3', 'h4', 'h5', 'h6']

const Subheading: Components['h3'] = ({ children }) => <p className="cv-md-heading font-semibold text-neutral-800 mt-1.5">{children}</p>

const COMPONENTS: Components = {
  p: ({ children }) => <p>{children}</p>,
  strong: ({ children }) => <strong className="font-semibold text-neutral-900">{children}</strong>,
  ul: ({ children }) => <ul className="list-disc pl-4 space-y-0.5 marker:text-neutral-400">{children}</ul>,
  ol: ({ children }) => <ol className="list-decimal pl-4 space-y-0.5 marker:text-neutral-500">{children}</ol>,
  a: ({ children, href }) => (
    <a href={href} className="underline decoration-neutral-400">
      {children}
    </a>
  ),
  h1: Subheading,
  h2: Subheading,
  h3: Subheading,
  h4: Subheading,
  h5: Subheading,
  h6: Subheading,
}

export function CvMarkdown({ source, className = 'space-y-1' }: { source: string | null; className?: string }) {
  if (!source?.trim()) return null
  return (
    <div className={`cv-markdown ${className}`}>
      <Markdown remarkPlugins={[remarkBreaks]} allowedElements={ALLOWED} unwrapDisallowed skipHtml components={COMPONENTS}>
        {source}
      </Markdown>
    </div>
  )
}
