// تنسيق الرسائل زي ديسكورد بالظبط:
//   # / ## / ### عناوين · *مائل* · **عريض** · ***عريض مائل*** · __تحته خط__
//   ~~مشطوب~~ · > اقتباس · - قايمة · -# نص صغير · `كود` · ```بلوك كود```
//   ||مخفي|| · [نص](رابط)
// كل حاجة بتترسم كعناصر React، مفيش HTML خام، فمفيش XSS من نص أي مستخدم.
// التنسيق بيشتغل على رسايل أي حد، مش على رسايل اللي كتب بس.

import { Fragment, useState, type ReactNode } from 'react'
import { t } from '../i18n'

// ---------- التنسيق جوه السطر ----------

const INLINE = new RegExp(
  [
    /\[([^\]\n]+)\]\(([^)\s]+)\)/.source, // 1,2 رابط بنص مستعار
    /\*\*\*([^*\n]+)\*\*\*/.source, // 3 عريض مائل
    /\*\*([^*\n]+)\*\*/.source, // 4 عريض
    /__([^_\n]+)__/.source, // 5 تحته خط
    /~~([^~\n]+)~~/.source, // 6 مشطوب
    /\|\|([^|\n]+)\|\|/.source, // 7 مخفي
    /`([^`\n]+)`/.source, // 8 كود
    /\*([^*\n]+)\*/.source, // 9 مائل
  ].join('|'),
  'g',
)

// الروابط المسموحة بس http/https — أي حاجة تانية بتظهر كنص عادي
const safeHref = (href: string) => (/^https?:\/\//i.test(href) ? href : null)

function Spoiler({ children }: { children: ReactNode }) {
  const [shown, setShown] = useState(false)
  return (
    <span
      className={'rt-spoiler' + (shown ? ' is-shown' : '')}
      role="button"
      tabIndex={0}
      aria-label={shown ? undefined : t('نص مخفي — دوس عشان يظهر')}
      onClick={() => setShown(true)}
      onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') setShown(true) }}
    >
      {children}
    </span>
  )
}

export function inline(text: string, depth = 0): ReactNode[] {
  if (!text) return []
  if (depth > 4) return [text]

  const nodes: ReactNode[] = []
  let last = 0
  const re = new RegExp(INLINE.source, 'g')
  let m: RegExpExecArray | null

  while ((m = re.exec(text)) !== null) {
    if (m.index > last) nodes.push(<Fragment key={'t' + last}>{text.slice(last, m.index)}</Fragment>)

    const [, linkText, linkHref, boldItalic, bold, underline, strike, spoiler, code, italic] = m
    const key = 'i' + m.index

    if (linkText !== undefined) {
      const href = safeHref(linkHref)
      nodes.push(
        href
          ? <a key={key} className="rt-link" href={href} target="_blank" rel="noopener noreferrer">{linkText}</a>
          : <Fragment key={key}>{m[0]}</Fragment>,
      )
    } else if (boldItalic !== undefined) {
      nodes.push(<strong key={key}><em>{inline(boldItalic, depth + 1)}</em></strong>)
    } else if (bold !== undefined) {
      nodes.push(<strong key={key}>{inline(bold, depth + 1)}</strong>)
    } else if (underline !== undefined) {
      nodes.push(<u key={key}>{inline(underline, depth + 1)}</u>)
    } else if (strike !== undefined) {
      nodes.push(<s key={key}>{inline(strike, depth + 1)}</s>)
    } else if (spoiler !== undefined) {
      nodes.push(<Spoiler key={key}>{inline(spoiler, depth + 1)}</Spoiler>)
    } else if (code !== undefined) {
      nodes.push(<code key={key} className="rt-code">{code}</code>)
    } else if (italic !== undefined) {
      nodes.push(<em key={key}>{inline(italic, depth + 1)}</em>)
    }

    last = m.index + m[0].length
  }

  if (last < text.length) nodes.push(<Fragment key={'t-end'}>{text.slice(last)}</Fragment>)
  return nodes
}

// ---------- التنسيق على مستوى السطر ----------

export function RichText({ text, className = '' }: { text: string; className?: string }) {
  const lines = text.split('\n')
  const blocks: ReactNode[] = []

  const quote: string[] = []
  const list: string[] = []
  let codeLines: string[] = []
  let inCode = false

  const flushQuote = (key: string) => {
    if (!quote.length) return
    blocks.push(<blockquote key={key} className="rt-quote">{quote.map((q, i) => <p key={i}>{inline(q)}</p>)}</blockquote>)
    quote.length = 0
  }
  const flushList = (key: string) => {
    if (!list.length) return
    blocks.push(<ul key={key} className="rt-list">{list.map((li, i) => <li key={i}>{inline(li)}</li>)}</ul>)
    list.length = 0
  }

  lines.forEach((line, index) => {
    const key = 'l' + index

    // بلوك كود
    if (line.trim().startsWith('```')) {
      if (inCode) {
        blocks.push(<pre key={key} className="rt-block"><code>{codeLines.join('\n')}</code></pre>)
        codeLines = []
        inCode = false
      } else {
        flushQuote('q' + index)
        flushList('u' + index)
        codeLines = []
        inCode = true
      }
      return
    }
    if (inCode) { codeLines.push(line); return }

    // عناوين
    const heading = line.match(/^(#{1,3})\s+(.*)$/)
    if (heading) {
      flushQuote('q' + index)
      flushList('u' + index)
      const level = heading[1].length
      blocks.push(<div key={key} className={'rt-h' + level}>{inline(heading[2])}</div>)
      return
    }

    // نص صغير
    if (line.startsWith('-# ')) {
      flushQuote('q' + index)
      flushList('u' + index)
      blocks.push(<div key={key} className="rt-sub">{inline(line.slice(3))}</div>)
      return
    }

    // اقتباس
    if (line.startsWith('> ')) {
      flushList('u' + index)
      quote.push(line.slice(2))
      return
    }

    // قايمة
    if (/^-\s+/.test(line)) {
      flushQuote('q' + index)
      list.push(line.replace(/^-\s+/, ''))
      return
    }

    flushQuote('q' + index)
    flushList('u' + index)

    if (!line.trim()) { blocks.push(<div key={key} className="rt-gap" />); return }
    blocks.push(<p key={key} className="rt-p">{inline(line)}</p>)
  })

  flushQuote('q-end')
  flushList('u-end')
  if (inCode) blocks.push(<pre key="c-end" className="rt-block"><code>{codeLines.join('\n')}</code></pre>)

  return <div className={'rt ' + className}>{blocks}</div>
}

// ---------- شريط التنسيق ----------

export const MAX_MESSAGE = 1000

export type ToolbarAction = { id: string; label: string; title: string; wrap: [string, string]; block?: boolean; placeholder: string }

export const TOOLS: ToolbarAction[] = [
  { id: 'bold', label: 'B', title: t('عريض'), wrap: ['**', '**'], placeholder: t('نص عريض') },
  { id: 'italic', label: 'I', title: t('مائل'), wrap: ['*', '*'], placeholder: t('نص مائل') },
  { id: 'bi', label: 'BI', title: t('عريض ومائل'), wrap: ['***', '***'], placeholder: t('عريض مائل') },
  { id: 'underline', label: 'U', title: t('تحته خط'), wrap: ['__', '__'], placeholder: t('تحته خط') },
  { id: 'strike', label: 'S', title: t('مشطوب'), wrap: ['~~', '~~'], placeholder: t('مشطوب') },
  { id: 'spoiler', label: '||', title: t('نص مخفي'), wrap: ['||', '||'], placeholder: t('نص مخفي') },
  { id: 'code', label: '</>', title: t('كود'), wrap: ['`', '`'], placeholder: t('كود') },
  { id: 'block', label: '```', title: t('بلوك كود'), wrap: ['```\n', '\n```'], block: true, placeholder: t('بلوك كود') },
  { id: 'h1', label: 'H1', title: t('عنوان 1'), wrap: ['# ', ''], block: true, placeholder: t('عنوان') },
  { id: 'h2', label: 'H2', title: t('عنوان 2'), wrap: ['## ', ''], block: true, placeholder: t('عنوان') },
  { id: 'h3', label: 'H3', title: t('عنوان 3'), wrap: ['### ', ''], block: true, placeholder: t('عنوان') },
  { id: 'quote', label: '>', title: t('اقتباس'), wrap: ['> ', ''], block: true, placeholder: t('اقتباس') },
  { id: 'list', label: '-', title: t('قايمة'), wrap: ['- ', ''], block: true, placeholder: t('بند') },
  { id: 'sub', label: '-#', title: t('نص صغير'), wrap: ['-# ', ''], block: true, placeholder: t('نص صغير') },
  { id: 'link', label: 'URL', title: t('رابط بنص'), wrap: ['[', '](https://)'], placeholder: t('نص الرابط') },
]

// بتحط علامة التنسيق حوالين النص المحدد، أو في أول السطر لو التنسيق سطري
export function applyTool(
  el: HTMLTextAreaElement | null,
  tool: ToolbarAction,
  value: string,
): { text: string; caret: number } {
  const start = el?.selectionStart ?? value.length
  const end = el?.selectionEnd ?? value.length
  const picked = value.slice(start, end) || tool.placeholder

  if (tool.block) {
    // بنحط العلامة في أول السطر الحالي
    const lineStart = value.lastIndexOf('\n', start - 1) + 1
    const text = value.slice(0, lineStart) + tool.wrap[0] + value.slice(lineStart)
    return { text, caret: start + tool.wrap[0].length + (end - start) }
  }

  const text = value.slice(0, start) + tool.wrap[0] + picked + tool.wrap[1] + value.slice(end)
  return { text, caret: start + tool.wrap[0].length + picked.length + tool.wrap[1].length }
}
