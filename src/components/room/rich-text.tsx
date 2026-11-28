import { Fragment, type ReactNode } from "react";

/**
 * Small, safe renderer for chat text: paragraphs, "- " lists, numbered lists,
 * **bold**, `code`, links and @mentions. No HTML is ever injected.
 */
export function RichText({ text, handles = [] }: { text: string; handles?: string[] }) {
  const blocks: ReactNode[] = [];
  const lines = text.replace(/\r/g, "").split("\n");
  let list: { ordered: boolean; items: string[] } | null = null;
  let para: string[] = [];

  const flushPara = () => {
    if (para.length) {
      blocks.push(
        <p key={`p${blocks.length}`} className="whitespace-pre-wrap">
          {inline(para.join("\n"), handles)}
        </p>,
      );
      para = [];
    }
  };
  const flushList = () => {
    if (list) {
      const items = list.items.map((it, i) => <li key={i}>{inline(it, handles)}</li>);
      blocks.push(
        list.ordered ? (
          <ol key={`l${blocks.length}`} className="list-decimal pl-5 marker:text-muted">
            {items}
          </ol>
        ) : (
          <ul key={`l${blocks.length}`} className="list-disc pl-5 marker:text-muted">
            {items}
          </ul>
        ),
      );
      list = null;
    }
  };

  for (const line of lines) {
    const bullet = line.match(/^\s*[-*•]\s+(.*)$/);
    const numbered = line.match(/^\s*\d+[.)]\s+(.*)$/);
    if (bullet || numbered) {
      flushPara();
      const ordered = Boolean(numbered);
      if (!list || list.ordered !== ordered) {
        flushList();
        list = { ordered, items: [] };
      }
      list.items.push((bullet ?? numbered)![1]);
    } else if (!line.trim()) {
      flushPara();
      flushList();
    } else {
      flushList();
      const heading = line.match(/^#{1,4}\s+(.*)$/);
      if (heading) {
        flushPara();
        blocks.push(
          <p key={`h${blocks.length}`} className="font-medium">
            {inline(heading[1], handles)}
          </p>,
        );
      } else para.push(line);
    }
  }
  flushPara();
  flushList();
  return <div className="flex flex-col gap-2">{blocks}</div>;
}

function inline(text: string, handles: string[]): ReactNode[] {
  const out: ReactNode[] = [];
  const re = /(\*\*[^*]+\*\*|`[^`]+`|https?:\/\/[^\s)]+|@[a-z0-9]+)/gi;
  let last = 0;
  let m: RegExpExecArray | null;
  let i = 0;
  while ((m = re.exec(text))) {
    if (m.index > last) out.push(<Fragment key={i++}>{text.slice(last, m.index)}</Fragment>);
    const tok = m[0];
    if (tok.startsWith("**")) out.push(<strong key={i++} className="font-medium">{tok.slice(2, -2)}</strong>);
    else if (tok.startsWith("`"))
      out.push(
        <code key={i++} className="rounded-[5px] bg-raised px-1 py-px font-mono text-[12.5px]">
          {tok.slice(1, -1)}
        </code>,
      );
    else if (tok.startsWith("http"))
      out.push(
        <a key={i++} href={tok} target="_blank" rel="noreferrer noopener" className="text-accent-ink underline decoration-[color:var(--line-strong)] underline-offset-2 hover:decoration-current break-all">
          {tok}
        </a>,
      );
    else if (handles.includes(tok.slice(1).toLowerCase()))
      out.push(
        <span key={i++} className="rounded-[5px] bg-accent-soft px-1 text-accent-ink">
          {tok}
        </span>,
      );
    else out.push(<Fragment key={i++}>{tok}</Fragment>);
    last = m.index + tok.length;
  }
  if (last < text.length) out.push(<Fragment key={i++}>{text.slice(last)}</Fragment>);
  return out;
}
