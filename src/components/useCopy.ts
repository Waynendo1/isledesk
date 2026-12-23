import { useState } from 'react';

/** Copies text and reports the result until the text changes. */
export function useCopy() {
  const [last, setLast] = useState<{ text: string; ok: boolean }>();
  return {
    result: (text: string) => (last?.text === text ? last.ok : undefined),
    copy: async (text: string) => {
      try {
        await navigator.clipboard.writeText(text);
        setLast({ text, ok: true });
      } catch {
        setLast({ text, ok: false });
      }
    },
  };
}
