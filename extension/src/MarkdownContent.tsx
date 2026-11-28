import type { ReactNode } from "react";

const INLINE_MARKDOWN =
  /\[([^\]]+)\]\((https?:\/\/[^)\s]+)\)|\*\*(.+?)\*\*|__(.+?)__|`([^`]+)`|\*([^*]+)\*|_([^_]+)_/g;

function renderInline(text: string, keyPrefix: string): ReactNode[] {
  const nodes: ReactNode[] = [];
  let lastIndex = 0;
  let matchIndex = 0;

  for (const match of text.matchAll(INLINE_MARKDOWN)) {
    const index = match.index ?? 0;
    if (index > lastIndex) {
      nodes.push(text.slice(lastIndex, index));
    }

    const key = `${keyPrefix}-${matchIndex++}`;
    if (match[1] !== undefined && match[2] !== undefined) {
      try {
        const url = new URL(match[2]);
        nodes.push(
          <a
            href={url.toString()}
            key={key}
            target="_blank"
            rel="noopener noreferrer"
            style={{ color: "inherit", textDecoration: "underline" }}
          >
            {match[1]}
          </a>,
        );
      } catch {
        nodes.push(match[1]);
      }
    } else if (match[3] !== undefined || match[4] !== undefined) {
      nodes.push(<strong key={key}>{match[3] ?? match[4]}</strong>);
    } else if (match[5] !== undefined) {
      nodes.push(
        <code
          key={key}
          style={{
            padding: "1px 4px",
            borderRadius: 3,
            background: "rgba(148, 163, 184, 0.18)",
          }}
        >
          {match[5]}
        </code>,
      );
    } else {
      nodes.push(<em key={key}>{match[6] ?? match[7]}</em>);
    }
    lastIndex = index + match[0].length;
  }

  if (lastIndex < text.length) nodes.push(text.slice(lastIndex));
  return nodes;
}

function isBlockStart(line: string): boolean {
  return (
    /^#{1,6}\s/.test(line) ||
    /^```/.test(line) ||
    /^\s*([-*+])\s+/.test(line) ||
    /^\s*\d+[.)]\s+/.test(line) ||
    /^\s*>/.test(line) ||
    /^\s*([-*_]\s*){3,}$/.test(line)
  );
}

function renderHeading(level: number, key: string, content: ReactNode): ReactNode {
  const style = { margin: "12px 0 6px", color: "inherit" };
  switch (level) {
    case 1:
      return <h1 key={key} style={style}>{content}</h1>;
    case 2:
      return <h2 key={key} style={style}>{content}</h2>;
    case 3:
      return <h3 key={key} style={style}>{content}</h3>;
    case 4:
      return <h4 key={key} style={style}>{content}</h4>;
    case 5:
      return <h5 key={key} style={style}>{content}</h5>;
    case 6:
      return <h6 key={key} style={style}>{content}</h6>;
    default:
      return content;
  }
}

export default function MarkdownContent({ content }: { content: string }) {
  const lines = content.replace(/\r\n?/g, "\n").split("\n");
  const blocks: ReactNode[] = [];
  let index = 0;

  while (index < lines.length) {
    const line = lines[index];
    if (!line.trim()) {
      index += 1;
      continue;
    }

    if (/^```/.test(line)) {
      const codeLines: string[] = [];
      index += 1;
      while (index < lines.length && !/^```/.test(lines[index])) {
        codeLines.push(lines[index]);
        index += 1;
      }
      if (index < lines.length) index += 1;
      blocks.push(
        <pre
          key={`code-${blocks.length}`}
          style={{
            overflowX: "auto",
            padding: 10,
            borderRadius: 6,
            background: "rgba(148, 163, 184, 0.12)",
          }}
        >
          <code>{codeLines.join("\n")}</code>
        </pre>,
      );
      continue;
    }

    const heading = /^(#{1,6})\s+(.+)$/.exec(line);
    if (heading) {
      const level = heading[1].length;
      const key = `heading-${blocks.length}`;
      blocks.push(
        renderHeading(
          level,
          key,
          renderInline(heading[2], key),
        ),
      );
      index += 1;
      continue;
    }

    if (/^\s*([-*_]\s*){3,}$/.test(line)) {
      blocks.push(
        <hr key={`rule-${blocks.length}`} style={{ opacity: 0.35 }} />,
      );
      index += 1;
      continue;
    }

    const bullet = /^\s*([-*+])\s+/.test(line);
    const numbered = /^\s*\d+[.)]\s+/.test(line);
    if (bullet || numbered) {
      const items: string[] = [];
      while (index < lines.length) {
        const itemMatch = numbered
          ? /^\s*\d+[.)]\s+(.*)$/.exec(lines[index])
          : /^\s*[-*+]\s+(.*)$/.exec(lines[index]);
        if (!itemMatch) break;
        items.push(itemMatch[1]);
        index += 1;
      }
      const List = numbered ? "ol" : "ul";
      blocks.push(
        <List
          key={`list-${blocks.length}`}
          style={{ margin: "6px 0 10px", paddingLeft: 22 }}
        >
          {items.map((item, itemIndex) => (
            <li key={`item-${itemIndex}`} style={{ marginBottom: 4 }}>
              {renderInline(item, `list-${blocks.length}-${itemIndex}`)}
            </li>
          ))}
        </List>,
      );
      continue;
    }

    if (/^\s*>/.test(line)) {
      const quoteLines: string[] = [];
      while (index < lines.length && /^\s*>/.test(lines[index])) {
        quoteLines.push(lines[index].replace(/^\s*>\s?/, ""));
        index += 1;
      }
      blocks.push(
        <blockquote
          key={`quote-${blocks.length}`}
          style={{
            margin: "8px 0",
            paddingLeft: 10,
            borderLeft: "2px solid currentColor",
            opacity: 0.85,
          }}
        >
          {quoteLines.map((quoteLine, quoteIndex) => (
            <p key={`quote-line-${quoteIndex}`} style={{ margin: "4px 0" }}>
              {renderInline(quoteLine, `quote-${blocks.length}-${quoteIndex}`)}
            </p>
          ))}
        </blockquote>,
      );
      continue;
    }

    const paragraph: string[] = [];
    while (
      index < lines.length &&
      lines[index].trim() &&
      (paragraph.length === 0 || !isBlockStart(lines[index]))
    ) {
      paragraph.push(lines[index]);
      index += 1;
    }
    blocks.push(
      <p
        key={`paragraph-${blocks.length}`}
        style={{ margin: "0 0 10px", whiteSpace: "pre-wrap" }}
      >
        {paragraph.map((paragraphLine, lineIndex) => (
          <span key={`line-${lineIndex}`}>
            {lineIndex > 0 && <br />}
            {renderInline(paragraphLine, `paragraph-${blocks.length}-${lineIndex}`)}
          </span>
        ))}
      </p>,
    );
  }

  return <div style={{ whiteSpace: "normal" }}>{blocks}</div>;
}
