import * as React from "react";

import { EmojiText } from "@/components/support/emoji-text";
import { cn } from "@/lib/utils";

/**
 * قالب‌بندی محدود و امنِ پیام‌ها. متن همچنان plain text ذخیره می‌شود و فقط
 * چند نشانهٔ ساده در زمان نمایش به استایل تبدیل می‌شوند؛ بنابراین HTML خام
 * هیچ‌وقت وارد حباب پیام نمی‌شود.
 */
const MARKUP = /(\*\*[^*\n]+\*\*|~~[^~\n]+~~|`[^`\n]+`|\*[^*\n]+\*|_[^_\n]+_)/g;

function renderLine(line: string, lineIndex: number): React.ReactNode[] {
  const parts: React.ReactNode[] = [];
  let cursor = 0;
  let tokenIndex = 0;

  for (const match of line.matchAll(MARKUP)) {
    const token = match[0];
    const start = match.index ?? 0;
    if (start > cursor) parts.push(<EmojiText key={`${lineIndex}-plain-${tokenIndex++}`} text={line.slice(cursor, start)} />);

    const isBold = token.startsWith("**") && token.endsWith("**");
    const isStrike = token.startsWith("~~") && token.endsWith("~~");
    const isCode = token.startsWith("`") && token.endsWith("`");
    const isItalic = !isBold && !isStrike && !isCode && ((token.startsWith("*") && token.endsWith("*")) || (token.startsWith("_") && token.endsWith("_")));
    const inner = token.slice(isBold || isStrike ? 2 : 1, isBold || isStrike ? -2 : -1);
    const content = <EmojiText text={inner} />;

    if (isBold) {
      parts.push(<strong key={`${lineIndex}-bold-${tokenIndex++}`} className="font-semibold text-[var(--fg-primary)]">{content}</strong>);
    } else if (isStrike) {
      parts.push(<s key={`${lineIndex}-strike-${tokenIndex++}`} className="decoration-[var(--brand)]">{content}</s>);
    } else if (isCode) {
      parts.push(<code key={`${lineIndex}-code-${tokenIndex++}`} dir="ltr" className="rounded-md border border-[var(--border-subtle)] bg-[color-mix(in_oklab,var(--bg-inset)_80%,transparent)] px-1.5 py-0.5 font-mono text-micro text-[var(--brand-text)]">{content}</code>);
    } else if (isItalic) {
      parts.push(<em key={`${lineIndex}-italic-${tokenIndex++}`} className="text-[var(--fg-primary)]">{content}</em>);
    } else {
      parts.push(<EmojiText key={`${lineIndex}-text-${tokenIndex++}`} text={token} />);
    }
    cursor = start + token.length;
  }

  if (cursor < line.length) parts.push(<EmojiText key={`${lineIndex}-tail`} text={line.slice(cursor)} />);
  return parts;
}

export function MessageBody({ text, className }: { text: string; className?: string }) {
  return (
    <p className={cn("whitespace-pre-line break-words", className)}>
      {text.split("\n").map((line, index) => (
        <React.Fragment key={`line-${index}`}>
          {renderLine(line, index)}
          {index < text.split("\n").length - 1 && <br />}
        </React.Fragment>
      ))}
    </p>
  );
}
