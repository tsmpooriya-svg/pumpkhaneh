import * as React from "react";

const EMOJI_SEQUENCE = /((?:\p{Regional_Indicator}{2})|(?:\p{Extended_Pictographic}(?:\uFE0F|\uFE0E)?(?:\p{Emoji_Modifier})?(?:\u200D(?:\p{Extended_Pictographic}|\p{Regional_Indicator})(?:\uFE0F|\uFE0E)?(?:\p{Emoji_Modifier})?)*))/gu;

export function EmojiText({ text }: { text: string }) {
  return (
    <>
      {text.split(EMOJI_SEQUENCE).map((part, index) =>
        index % 2 === 1 ? (
          <span key={`${part}-${index}`} className="font-emoji align-[-0.12em]">
            {part}
          </span>
        ) : (
          part
        ),
      )}
    </>
  );
}
