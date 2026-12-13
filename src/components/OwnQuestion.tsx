import { useState, type FormEvent } from 'react';
import { internalMessages } from '../locales/internal';
import type { Lang } from '../types';

interface OwnQuestionProps {
  lang: Lang;
  onAsk: (question: string) => void;
  onEdit: () => void;
}

/** Text box for testing the keyword rules. Internal builds only; see Ask.tsx. */
export function OwnQuestion({ lang, onAsk, onEdit }: OwnQuestionProps) {
  const [text, setText] = useState('');
  const t = internalMessages[lang];

  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (text.trim()) onAsk(text.trim());
  };

  return (
    <form onSubmit={submit} autoComplete="off">
      <label htmlFor="question">{t.label}</label>
      <textarea
        id="question"
        rows={3}
        maxLength={500}
        value={text}
        aria-describedby="question-note"
        onChange={(e) => {
          setText(e.target.value);
          onEdit();
        }}
      />
      <p id="question-note" className="small">{t.note}</p>
      <button type="submit" className="button button-green">{t.submit}</button>
    </form>
  );
}
