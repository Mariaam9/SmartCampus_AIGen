import type { ReactNode } from 'react'

/** Rendu markdown minimal et sûr (gras, listes à puces, paragraphes) sans dangerouslySetInnerHTML. */
function inline(text: string): ReactNode[] {
  return text.split(/(\*\*[^*]+\*\*)/g).map((part, i) =>
    part.startsWith('**') && part.endsWith('**') && part.length > 4 ? <strong key={i}>{part.slice(2, -2)}</strong> : part,
  )
}

export function MessageContent({ text }: { text: string }) {
  const blocks: ReactNode[] = []
  let list: string[] = []
  const flush = () => {
    if (list.length) {
      blocks.push(
        <ul key={`ul${blocks.length}`} className="flex flex-col gap-1.5">
          {list.map((li, i) => <li key={i}>{inline(li)}</li>)}
        </ul>,
      )
      list = []
    }
  }
  text.split('\n').forEach((line) => {
    const m = line.match(/^\s*[-*•]\s+(.*)$/)
    if (m) list.push(m[1])
    else {
      flush()
      if (line.trim()) blocks.push(<p key={`p${blocks.length}`}>{inline(line)}</p>)
    }
  })
  flush()
  return <div className="msg-content flex flex-col gap-2 font-body text-body-lg">{blocks}</div>
}
