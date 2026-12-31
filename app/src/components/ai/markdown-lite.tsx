import * as React from "react";
import { cn } from "@/lib/utils";

/**
 * Safe markdown-lite renderer for AI output.
 *
 * Security contract: AI text is NEVER passed to dangerouslySetInnerHTML.
 * Everything renders as React text nodes (escaped by construction), links
 * are rendered as plain text (AI-invented URLs must not become clickable),
 * and only a small block/inline subset is recognised: headings, bold,
 * italic, inline code, code fences, bullet/numbered lists, blockquotes,
 * horizontal rules, paragraphs.
 */

function renderInline(text: string, keyPrefix: string): React.ReactNode[] {
  const nodes: React.ReactNode[] = [];
  // Tokenise **bold**, *italic*, `code`, [label](url) -> label only.
  const pattern = /(\*\*[^*]+\*\*|\*[^*\n]+\*|`[^`\n]+`|\[[^\]]+\]\([^)]*\))/g;
  let lastIndex = 0;
  let match: RegExpExecArray | null;
  let i = 0;
  while ((match = pattern.exec(text)) !== null) {
    if (match.index > lastIndex) nodes.push(text.slice(lastIndex, match.index));
    const token = match[0];
    const key = `${keyPrefix}-${i++}`;
    if (token.startsWith("**")) {
      nodes.push(
        <strong key={key} className="font-semibold text-ink">
          {token.slice(2, -2)}
        </strong>,
      );
    } else if (token.startsWith("`")) {
      nodes.push(
        <code
          key={key}
          className="rounded-sm border border-hairline-soft bg-white/[0.06] px-1.5 py-0.5 font-mono text-[0.85em] text-lime"
        >
          {token.slice(1, -1)}
        </code>,
      );
    } else if (token.startsWith("[")) {
      // Link syntax: show the label, never the (possibly invented) URL.
      const label = token.slice(1, token.indexOf("]"));
      nodes.push(<span key={key}>{label}</span>);
    } else {
      nodes.push(<em key={key}>{token.slice(1, -1)}</em>);
    }
    lastIndex = match.index + token.length;
  }
  if (lastIndex < text.length) nodes.push(text.slice(lastIndex));
  return nodes;
}

export function MarkdownLite({ content, className }: { content: string; className?: string }) {
  const blocks: React.ReactNode[] = [];
  const lines = content.replace(/\r\n/g, "\n").split("\n");
  let i = 0;
  let blockIndex = 0;
  const key = () => `b${blockIndex++}`;

  while (i < lines.length) {
    const line = lines[i] ?? "";

    if (!line.trim()) {
      i += 1;
      continue;
    }

    // Code fence
    if (line.trim().startsWith("```")) {
      const codeLines: string[] = [];
      i += 1;
      while (i < lines.length && !(lines[i] ?? "").trim().startsWith("```")) {
        codeLines.push(lines[i] ?? "");
        i += 1;
      }
      i += 1; // closing fence
      blocks.push(
        <pre
          key={key()}
          className="overflow-x-auto rounded-sm border border-hairline-soft bg-black/50 p-4 font-mono text-[13px] leading-relaxed text-body"
        >
          <code>{codeLines.join("\n")}</code>
        </pre>,
      );
      continue;
    }

    // Headings
    const heading = /^(#{1,4})\s+(.*)$/.exec(line.trim());
    if (heading) {
      const level = heading[1]!.length;
      const text = heading[2] ?? "";
      const classes =
        level <= 2
          ? "mt-6 text-lg font-bold tracking-tight text-ink first:mt-0"
          : "mt-5 text-[15px] font-semibold text-ink first:mt-0";
      blocks.push(
        level <= 2 ? (
          <h3 key={key()} className={classes}>
            {renderInline(text, key())}
          </h3>
        ) : (
          <h4 key={key()} className={classes}>
            {renderInline(text, key())}
          </h4>
        ),
      );
      i += 1;
      continue;
    }

    // Horizontal rule
    if (/^(-{3,}|\*{3,})$/.test(line.trim())) {
      blocks.push(<hr key={key()} className="border-hairline-soft" />);
      i += 1;
      continue;
    }

    // Blockquote (demo label etc.)
    if (line.trim().startsWith(">")) {
      const quoteLines: string[] = [];
      while (i < lines.length && (lines[i] ?? "").trim().startsWith(">")) {
        quoteLines.push((lines[i] ?? "").trim().replace(/^>\s?/, ""));
        i += 1;
      }
      blocks.push(
        <blockquote
          key={key()}
          className="rounded-sm border border-lime/30 bg-lime/[0.06] px-4 py-3 text-sm leading-relaxed text-body"
        >
          {renderInline(quoteLines.join(" "), key())}
        </blockquote>,
      );
      continue;
    }

    // Lists (bullet or numbered, single level)
    const isBullet = /^\s*[-*•]\s+/.test(line);
    const isNumbered = /^\s*\d+[.)]\s+/.test(line);
    if (isBullet || isNumbered) {
      const items: string[] = [];
      while (i < lines.length) {
        const current = lines[i] ?? "";
        if (isBullet && /^\s*[-*•]\s+/.test(current)) {
          items.push(current.replace(/^\s*[-*•]\s+/, ""));
          i += 1;
        } else if (isNumbered && /^\s*\d+[.)]\s+/.test(current)) {
          items.push(current.replace(/^\s*\d+[.)]\s+/, ""));
          i += 1;
        } else {
          break;
        }
      }
      const ListTag = isNumbered ? "ol" : "ul";
      blocks.push(
        <ListTag
          key={key()}
          className={cn(
            "space-y-2 text-[15px] leading-relaxed text-body",
            isNumbered ? "list-decimal pl-6" : "list-none",
          )}
        >
          {items.map((item, itemIndex) => (
            <li key={itemIndex} className={isNumbered ? undefined : "flex gap-2.5"}>
              {!isNumbered ? (
                <span aria-hidden className="mt-[9px] size-1.5 shrink-0 rounded-full bg-lime" />
              ) : null}
              <span>{renderInline(item, `${key()}-${itemIndex}`)}</span>
            </li>
          ))}
        </ListTag>,
      );
      continue;
    }

    // Paragraph (join consecutive plain lines)
    const paragraph: string[] = [line.trim()];
    i += 1;
    while (i < lines.length) {
      const next = lines[i] ?? "";
      if (
        !next.trim() ||
        /^(#{1,4})\s+/.test(next.trim()) ||
        next.trim().startsWith(">") ||
        next.trim().startsWith("```") ||
        /^\s*[-*•]\s+/.test(next) ||
        /^\s*\d+[.)]\s+/.test(next)
      ) {
        break;
      }
      paragraph.push(next.trim());
      i += 1;
    }
    blocks.push(
      <p key={key()} className="text-[15px] leading-relaxed text-body">
        {renderInline(paragraph.join(" "), key())}
      </p>,
    );
  }

  return <div className={cn("space-y-4", className)}>{blocks}</div>;
}
