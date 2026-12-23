import type { Messages } from '../locales';
import type { Region } from '../types';
import { format } from '../utils/format';
import { IslandMap } from './IslandMap';

interface HeroProps {
  t: Messages;
  region: Region;
  onRegion: (region: Region) => void;
  sampleHref: string;
}

export function Hero({ t, region, onRegion, sampleHref }: HeroProps) {
  return (
    <section className="hero">
      <div className="wrap hero-grid">
        <div className="hero-copy">
          <h1>{t.hero.title}</h1>
          <p className="hero-lead">{t.hero.lead}</p>
          <div className="actions">
            <a className="button button-gold" href="#plan">{t.hero.start}</a>
            <a className="button button-line" href={sampleHref}>{t.hero.example}</a>
          </div>
          <p className="hero-note">{t.hero.note} <a href="#check">{t.hero.checkLink}</a></p>
        </div>
        <figure className="hero-map">
          <IslandMap t={t} region={region} onRegion={onRegion} />
          <figcaption aria-live="polite">{format(t.hero.mapCaption, { region: t.regions[region] })}</figcaption>
        </figure>
      </div>
    </section>
  );
}
