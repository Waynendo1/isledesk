import type { Messages } from '../locales';

const REPOSITORY = 'https://github.com/Waynendo1/isledesk';
const AUTHOR = 'https://x.com/Waynendo1';

export function Footer({ t }: { t: Messages }) {
  return (
    <footer className="footer">
      <div className="wrap footer-grid">
        <p className="footer-slogan">{t.footer.slogan}</p>
        <div>
          <h2>{t.footer.privacyTitle}</h2>
          <p>{t.footer.privacy}</p>
        </div>
        <div>
          <h2>{t.footer.statusTitle}</h2>
          <p>{t.footer.status}</p>
          <p className="footer-links">
            <a href={REPOSITORY}>{t.footer.github}</a>
            <a href={AUTHOR}>{t.footer.author}</a>
          </p>
        </div>
      </div>
    </footer>
  );
}
