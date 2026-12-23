import type { Messages } from '../locales';

export function Faq({ t }: { t: Messages }) {
  return (
    <section className="section section-white" id="faq">
      <div className="wrap faq">
        <div className="section-head">
          <h2>{t.faq.title}</h2>
        </div>
        <div>
          {t.faq.items.map(({ q, a }, i) => (
            // Index keys keep an answer open when the language changes.
            <details key={i}>
              <summary>{q}</summary>
              <p>{a}</p>
            </details>
          ))}
        </div>
      </div>
    </section>
  );
}
