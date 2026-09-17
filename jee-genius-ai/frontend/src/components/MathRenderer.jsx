import React, { useMemo } from 'react'
import ReactMarkdown from 'react-markdown'
import remarkMath from 'remark-math'
import rehypeKatex from 'rehype-katex'
import remarkBreaks from 'remark-breaks'
import katex from 'katex'
import 'katex/dist/katex.min.css'

/**
 * Preprocesses markdown and math content so that:
 * 1. \[ ... \] and \( ... \) are normalized to $$ ... $$ and $ ... $
 * 2. Display equations $$ ... $$ have dedicated newlines so they don't bunch into inline sentences
 * 3. Bullet points and sub-formulas have proper spacing and line breaks
 */
export function preprocessMath(content) {
  if (!content || typeof content !== 'string') return ''

  let text = content

  // 1. Normalize LaTeX delimiters \[ \] -> $$ and \( \) -> $
  text = text.replace(/\\\[([\s\S]*?)\\\]/g, (match, formula) => `\n\n$$\n${formula.trim()}\n$$\n\n`)
  text = text.replace(/\\\(([\s\S]*?)\\\)/g, (match, formula) => `$${formula.trim()}$`)

  // 2. Normalize non-standard list bullets (e.g. "  o " or "  • ") to standard markdown "-"
  text = text.replace(/^(\s*)[o•](\s+)/gm, '$1-$2')

  // 3. Promote items where a numbered concept or title is followed by a formula and optional variable definitions:
  // e.g. "1. Pressure of an Ideal Gas: $P = ...$ where m is mass..."
  text = text.replace(/^(\s*(?:\d+\.|\-|\*)\s+[^:\n$]+):\s*\$([^$\n]+?(?:=|\\frac|\\sqrt|\\int|\\sum)[^$\n]*?)\$(?:\s+(where|Where|with|where:)\s+([^\n]+))?$/gm,
    (match, title, formula, whereWord, whereClause) => {
      let res = `\n${title}:\n\n$$\n${formula.trim()}\n$$\n`
      if (whereClause) {
        res += `\n*${whereWord || 'where'} ${whereClause.trim()}*\n`
      }
      return res
    }
  )

  // 4. Ensure all $$ ... $$ block math is properly isolated with blank lines before and after
  text = text.replace(/\n*\s*\$\$\s*\n*([\s\S]*?)\n*\s*\$\$\s*\n*/g, (match, formula) => `\n\n$$\n${formula.trim()}\n$$\n\n`)

  // 5. In bullet points, ensure sub-lines starting with formulas or sub-items have clean line breaks
  text = text.replace(/(\n\s*[-*]\s+)(.*?)(?=\n\s*[-*]|\n\n|$)/gs, (match, bullet, item) => {
    return `${bullet}${item.trim()}\n`
  })

  return text
}

/**
 * Renders inline text that might contain math (e.g., inside mindmap nodes, options, tags)
 */
export function InlineMathText({ text, style, className = '' }) {
  if (!text) return null
  if (typeof text !== 'string') return <span>{text}</span>

  // Quick check if text contains math delimiters
  if (!text.includes('$') && !text.includes('\\')) {
    return <span style={style} className={className}>{text}</span>
  }

  // Parse text into segments of math and plain text
  const parts = []
  const regex = /\$([^$]+)\$/g
  let lastIndex = 0
  let match

  while ((match = regex.exec(text)) !== null) {
    if (match.index > lastIndex) {
      parts.push({ type: 'text', value: text.slice(lastIndex, match.index) })
    }
    parts.push({ type: 'math', value: match[1] })
    lastIndex = regex.lastIndex
  }
  if (lastIndex < text.length) {
    parts.push({ type: 'text', value: text.slice(lastIndex) })
  }

  return (
    <span style={style} className={className}>
      {parts.map((p, idx) => {
        if (p.type === 'text') return <span key={idx}>{p.value}</span>
        try {
          const html = katex.renderToString(p.value, {
            throwOnError: false,
            displayMode: false
          })
          return <span key={idx} dangerouslySetInnerHTML={{ __html: html }} />
        } catch {
          return <span key={idx}>${p.value}$</span>
        }
      })}
    </span>
  )
}

/**
 * Primary Math & Markdown Renderer for JEE Genius AI
 * Renders full markdown with KaTeX math, preserved line breaks, clean typography,
 * and high-contrast styling for JEE aspirants.
 */
export default function MathRenderer({ content, subject = 'Physics', className = '', style = {} }) {
  const processed = useMemo(() => preprocessMath(content), [content])

  const subjectColors = {
    Physics: 'var(--physics, #3b82f6)',
    Chemistry: 'var(--chemistry, #10b981)',
    Mathematics: 'var(--maths, #f59e0b)',
    Biology: '#10b981',
    'General Ability (GAT)': '#f59e0b'
  }
  const accentColor = subjectColors[subject] || 'var(--accent, #0d9488)'

  return (
    <div className={`math-renderer-container ${className}`} style={{ lineHeight: 1.85, fontSize: '0.94rem', ...style }}>
      <ReactMarkdown
        remarkPlugins={[remarkMath, remarkBreaks]}
        rehypePlugins={[[rehypeKatex, { throwOnError: false, strict: false }]]}
        components={{
          h1: ({ children }) => (
            <h1 style={{ fontFamily: 'Space Grotesk', color: 'var(--text-primary)', fontSize: '1.45rem', fontWeight: 800, margin: '1.5rem 0 1rem', borderBottom: '1px solid var(--border)', paddingBottom: '0.5rem' }}>
              {children}
            </h1>
          ),
          h2: ({ children }) => (
            <h2 style={{ fontFamily: 'Space Grotesk', color: 'var(--accent)', fontSize: '1.25rem', fontWeight: 700, margin: '1.75rem 0 0.85rem', borderBottom: '1px solid var(--border)', paddingBottom: '0.5rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              {children}
            </h2>
          ),
          h3: ({ children }) => (
            <h3 style={{ color: accentColor, fontSize: '1.05rem', margin: '1.35rem 0 0.6rem', fontWeight: 700, display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
              {children}
            </h3>
          ),
          h4: ({ children }) => (
            <h4 style={{ color: 'var(--text-primary)', fontSize: '0.95rem', margin: '1rem 0 0.4rem', fontWeight: 600 }}>
              {children}
            </h4>
          ),
          strong: ({ children }) => (
            <strong style={{ color: 'var(--text-primary)', fontWeight: 700 }}>
              {children}
            </strong>
          ),
          p: ({ children }) => (
            <p style={{ margin: '0.7rem 0', color: 'var(--text-secondary)', lineHeight: 1.85 }}>
              {children}
            </p>
          ),
          ul: ({ children }) => (
            <ul style={{ paddingLeft: '1.5rem', margin: '0.65rem 0', display: 'flex', flexDirection: 'column', gap: '0.45rem' }}>
              {children}
            </ul>
          ),
          ol: ({ children }) => (
            <ol style={{ paddingLeft: '1.5rem', margin: '0.65rem 0', display: 'flex', flexDirection: 'column', gap: '0.55rem' }}>
              {children}
            </ol>
          ),
          li: ({ children }) => (
            <li style={{ color: 'var(--text-secondary)', lineHeight: 1.85, paddingLeft: '0.2rem' }}>
              {children}
            </li>
          ),
          blockquote: ({ children }) => (
            <blockquote style={{ borderLeft: '3px solid var(--accent)', background: 'rgba(13, 148, 136, 0.08)', borderRadius: '0 8px 8px 0', padding: '0.75rem 1rem', margin: '1rem 0', color: 'var(--text-primary)', fontStyle: 'normal' }}>
              {children}
            </blockquote>
          ),
          code: ({ inline, children }) => {
            if (inline) {
              return (
                <code style={{ fontFamily: 'JetBrains Mono', background: 'rgba(6,182,212,0.12)', color: '#06b6d4', padding: '2px 7px', borderRadius: 6, fontSize: '0.88em' }}>
                  {children}
                </code>
              )
            }
            return (
              <pre style={{ fontFamily: 'JetBrains Mono', background: 'var(--bg-secondary)', border: '1px solid var(--border)', padding: '1rem', borderRadius: 8, overflowX: 'auto', margin: '0.75rem 0' }}>
                <code>{children}</code>
              </pre>
            )
          },
          table: ({ children }) => (
            <div style={{ overflowX: 'auto', margin: '1rem 0' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.88rem' }}>
                {children}
              </table>
            </div>
          ),
          th: ({ children }) => (
            <th style={{ border: '1px solid var(--border)', background: 'var(--bg-secondary)', padding: '0.6rem 0.9rem', textAlign: 'left', fontWeight: 700, color: 'var(--text-primary)' }}>
              {children}
            </th>
          ),
          td: ({ children }) => (
            <td style={{ border: '1px solid var(--border)', padding: '0.55rem 0.9rem', color: 'var(--text-secondary)' }}>
              {children}
            </td>
          )
        }}
      >
        {processed}
      </ReactMarkdown>
    </div>
  )
}
