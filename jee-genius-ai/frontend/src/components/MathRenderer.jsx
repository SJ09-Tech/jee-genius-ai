import React, { useMemo } from 'react'
import ReactMarkdown from 'react-markdown'
import remarkGfm from 'remark-gfm'
import remarkMath from 'remark-math'
import rehypeKatex from 'rehype-katex'
import remarkBreaks from 'remark-breaks'
import katex from 'katex'
import 'katex/dist/katex.min.css'

/**
 * Wraps bare LaTeX symbols and commands that are NOT already enclosed in $ or $$
 * so that symbols like \omega, \theta, \lambda, \frac{a}{b}, \sqrt{x}
 * are rendered as real mathematical symbols and equations instead of raw text.
 */
export function wrapBareLatex(str) {
  if (!str || typeof str !== 'string') return ''

  // 1. Split text into segments of existing math ($...$ or $$...$$) and plain text
  const segments = []
  const mathRegex = /(\$\$[\s\S]*?\$\$|\$[^$\n]+?\$)/g
  let lastIdx = 0
  let m
  while ((m = mathRegex.exec(str)) !== null) {
    if (m.index > lastIdx) {
      segments.push({ isMath: false, text: str.slice(lastIdx, m.index) })
    }
    segments.push({ isMath: true, text: m[0] })
    lastIdx = mathRegex.lastIndex
  }
  if (lastIdx < str.length) {
    segments.push({ isMath: false, text: str.slice(lastIdx) })
  }

  // Common LaTeX symbols, Greek letters, arrows, and operators
  const greekAndSymbols = 'alpha|beta|gamma|delta|epsilon|varepsilon|zeta|eta|theta|vartheta|iota|kappa|lambda|mu|nu|xi|pi|varpi|rho|varrho|sigma|varsigma|tau|upsilon|phi|varphi|chi|psi|omega|Gamma|Delta|Theta|Lambda|Xi|Pi|Sigma|Upsilon|Phi|Psi|Omega|approx|pm|mp|times|div|cdot|propto|infty|nabla|partial|leq|geq|neq|ll|gg|hbar|ell|degree|angle|leftrightarrow|rightarrow|leftarrow|Rightarrow|Leftarrow|Leftrightarrow'

  for (let i = 0; i < segments.length; i++) {
    if (!segments[i].isMath) {
      let t = segments[i].text
      // Wrap bare fractions e.g. \frac{a}{b} or \frac{1}{2}
      t = t.replace(/(\\frac\{[^{}]+\}\{[^{}]+\})/g, (match) => `$${match}$`)
      // Wrap bare square roots e.g. \sqrt{x} or \sqrt[n]{x}
      t = t.replace(/(\\sqrt(?:\[.*?\])?\{[^{}]+\})/g, (match) => `$${match}$`)
      // Wrap bare vectors e.g. \vec{r}, \vec{\tau}, \vec{L}
      t = t.replace(/(\\vec\{[^{}]+\})/g, (match) => `$${match}$`)
      // Wrap bare unit vectors e.g. \hat{n}, \hat{i}
      t = t.replace(/(\\hat\{[^{}]+\})/g, (match) => `$${match}$`)
      // Wrap bare summations and integrals e.g. \sum_{i=1}^n, \int r^2 dm
      t = t.replace(/(\\sum(?:_\{[^{}]+\})?(?:\^\{[^{}]+\})?)/g, (match) => `$${match}$`)
      t = t.replace(/(\\int(?:_\{[^{}]+\})?(?:\^\{[^{}]+\})?)/g, (match) => `$${match}$`)
      // Wrap bare Greek letters and symbols e.g. \omega, \theta, \lambda, \Delta
      const symRegex = new RegExp('(\\\\(' + greekAndSymbols + ')(?![a-zA-Z]))', 'g')
      t = t.replace(symRegex, (match) => `$${match}$`)
      segments[i].text = t
    }
  }

  return segments.map(s => s.text).join('')
}

/**
 * Preprocesses markdown and math content so that:
 * 1. \[ ... \] and \( ... \) are normalized to $$ ... $$ and $ ... $
 * 2. Bare LaTeX commands (\omega, \frac, etc.) outside $...$ are wrapped in $
 * 3. Display equations $$ ... $$ have dedicated newlines so they don't bunch into inline sentences
 * 4. Bullet points and sub-formulas have proper spacing and line breaks
 */
export function preprocessMath(content) {
  if (!content || typeof content !== 'string') return ''

  // 0. Protect markdown table rows!
  // In Markdown tables, any newline (\n\n) immediately terminates and breaks the table.
  // Convert any block math ($$ ... $$ or \[ ... \]) inside table rows (| ... |)
  // to inline math ($ ... $) so each table row remains on a single line.
  const lines = content.split('\n')
  const safeLines = lines.map(line => {
    const trimmed = line.trim()
    if (trimmed.startsWith('|') && trimmed.endsWith('|')) {
      return line
        .replace(/\\\[([\s\S]*?)\\\]/g, (m, f) => `$${f.trim()}$`)
        .replace(/\$\$\s*([\s\S]*?)\s*\$\$/g, (m, f) => `$${f.trim()}$`)
    }
    return line
  })
  let text = safeLines.join('\n')

  // 1. Normalize LaTeX delimiters \[ \] -> $$ and \( \) -> $
  text = text.replace(/\\\[([\s\S]*?)\\\]/g, (match, formula) => `\n\n$$\n${formula.trim()}\n$$\n\n`)
  text = text.replace(/\\\(([\s\S]*?)\\\)/g, (match, formula) => `$${formula.trim()}$`)

  // 2. Wrap bare LaTeX symbols (\omega, \frac{a}{b}, etc.) outside $...$
  text = wrapBareLatex(text)

  // 3. Normalize non-standard list bullets (e.g. "  o " or "  • ") to standard markdown "-"
  text = text.replace(/^(\s*)[o•](\s+)/gm, '$1-$2')

  // 4. Promote items where a numbered concept or title is followed by a formula and optional variable definitions:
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

  // 5. Ensure all $$ ... $$ block math is properly isolated with blank lines before and after
  text = text.replace(/\n*\s*\$\$\s*\n*([\s\S]*?)\n*\s*\$\$\s*\n*/g, (match, formula) => `\n\n$$\n${formula.trim()}\n$$\n\n`)

  // 6. In bullet points, ensure sub-lines starting with formulas or sub-items have clean line breaks
  text = text.replace(/(\n\s*[-*]\s+)(.*?)(?=\n\s*[-*]|\n\n|$)/gs, (match, bullet, item) => {
    return `${bullet}${item.trim()}\n`
  })

  // 7. Ensure markdown tables have clean preceding and following blank lines so GFM parses them reliably,
  // and normalize double pipes (e.g. `|| Chemistry | ...`) into clean empty cells `| | Chemistry | ...`
  text = text.replace(/^\|\|/gm, '| |')
  text = text.replace(/([^\n|])\n\s*(\|.+?\|)/g, '$1\n\n$2')
  text = text.replace(/(\|.+?\|)\n([^\n|])/g, '$1\n\n$2')

  return text
}

/**
 * Renders inline text that might contain math (e.g., inside mindmap nodes, questions, options, tags).
 * Uses ReactMarkdown with KaTeX to guarantee 100% robust math typesetting without layout breakage.
 */
export function InlineMathText({ text, style = {}, className = '' }) {
  if (!text) return null
  const content = typeof text === 'string' ? wrapBareLatex(text) : String(text)

  return (
    <span className={`inline-math-container ${className}`} style={{ display: 'inline', ...style }}>
      <ReactMarkdown
        remarkPlugins={[remarkGfm, remarkMath]}
        rehypePlugins={[[rehypeKatex, { throwOnError: false, strict: false }]]}
        components={{
          p: ({ children }) => <span style={{ display: 'inline' }}>{children}</span>,
          div: ({ children }) => <span style={{ display: 'inline' }}>{children}</span>
        }}
      >
        {content}
      </ReactMarkdown>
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
        remarkPlugins={[remarkGfm, remarkMath, remarkBreaks]}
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
            <div className="table-responsive-container" style={{
              overflowX: 'auto',
              WebkitOverflowScrolling: 'touch',
              margin: '1.5rem 0',
              borderRadius: 10,
              border: '1px solid rgba(13, 148, 136, 0.3)',
              background: 'rgba(15, 23, 42, 0.75)',
              boxShadow: '0 4px 20px rgba(0, 0, 0, 0.25)'
            }}>
              <table style={{
                width: '100%',
                minWidth: '550px',
                borderCollapse: 'collapse',
                fontSize: '0.88rem',
                textAlign: 'left'
              }}>
                {children}
              </table>
            </div>
          ),
          thead: ({ children }) => (
            <thead style={{
              background: 'linear-gradient(135deg, rgba(13, 148, 136, 0.22), rgba(6, 182, 212, 0.15))',
              borderBottom: '2px solid rgba(13, 148, 136, 0.45)'
            }}>
              {children}
            </thead>
          ),
          tbody: ({ children }) => (
            <tbody>
              {children}
            </tbody>
          ),
          th: ({ children }) => (
            <th style={{
              padding: '0.8rem 1.1rem',
              fontWeight: 700,
              color: 'var(--accent, #0d9488)',
              fontFamily: 'Space Grotesk, sans-serif',
              fontSize: '0.82rem',
              textTransform: 'uppercase',
              letterSpacing: '0.05em',
              borderRight: '1px solid rgba(255, 255, 255, 0.06)',
              whiteSpace: 'nowrap'
            }}>
              {children}
            </th>
          ),
          tr: ({ children }) => (
            <tr style={{
              borderBottom: '1px solid rgba(255, 255, 255, 0.05)',
              transition: 'background 0.15s ease'
            }}>
              {children}
            </tr>
          ),
          td: ({ children }) => (
            <td style={{
              padding: '0.75rem 1.1rem',
              color: 'var(--text-secondary, #94a3b8)',
              borderRight: '1px solid rgba(255, 255, 255, 0.04)',
              verticalAlign: 'top',
              lineHeight: 1.65
            }}>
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
