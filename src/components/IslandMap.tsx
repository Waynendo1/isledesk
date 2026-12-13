import type { Messages } from '../locales';
import { REGIONS, type Region } from '../types';

type Point = [number, number];

// Simplified coastline drawn for this project from approximate coordinates:
// x = (longitude - 108.5) * 200, y = (20.25 - latitude) * 211.
const COAST: Point[] = [
  [210, 53], [290, 57], [330, 38], [370, 38], [420, 32], [436, 19], [486, 53], [508, 127],
  [466, 148], [430, 200], [416, 234], [400, 306], [350, 344], [316, 380], [250, 401],
  [240, 435], [200, 433], [130, 411], [90, 407], [40, 369], [32, 295], [26, 243],
  [60, 200], [110, 148], [130, 106], [156, 70],
];
const VIEW = { x: -110, y: -90, width: 760, height: 640 };
const MARKERS: Record<Region, Point> = {
  haikou: [364, 46],
  qionghai: [394, 211],
  wanning: [378, 306],
  sanya: [202, 422],
};
const DEPTHS = [190, 150, 112, 78, 48, 22];

/** Closed Catmull-Rom curve through the points, written as cubic Béziers. */
function smooth(points: Point[]): string {
  const at = (i: number) => points[(i + points.length) % points.length];
  const round = (n: number) => Math.round(n * 10) / 10;
  const curves = points.map((p, i) => {
    const [before, next, after] = [at(i - 1), at(i + 1), at(i + 2)];
    const c1 = [p[0] + (next[0] - before[0]) / 6, p[1] + (next[1] - before[1]) / 6];
    const c2 = [next[0] - (after[0] - p[0]) / 6, next[1] - (after[1] - p[1]) / 6];
    return `C${[...c1, ...c2, ...next].map(round).join(' ')}`;
  });
  return `M${points[0].join(' ')}${curves.join('')}Z`;
}
const ISLAND = smooth(COAST);

interface IslandMapProps {
  t: Messages;
  region: Region;
  onRegion: (region: Region) => void;
}

export function IslandMap({ t, region, onRegion }: IslandMapProps) {
  return (
    <div className="map">
      <svg viewBox={`${VIEW.x} ${VIEW.y} ${VIEW.width} ${VIEW.height}`} aria-hidden="true">
        {/* Wide strokes stacked under the land read as depth contours. */}
        {DEPTHS.map((width, i) => (
          <path key={width} d={ISLAND} className="depth" style={{ strokeWidth: width * 2, opacity: 0.16 + i * 0.05 }} />
        ))}
        <path d={ISLAND} className="land" />
      </svg>
      <div role="group" aria-label={t.hero.mapLabel}>
        {REGIONS.map((option) => {
          const [x, y] = MARKERS[option];
          return (
            <button
              key={option}
              type="button"
              className={option === 'qionghai' ? 'marker marker-left' : 'marker'}
              aria-pressed={option === region}
              onClick={() => onRegion(option)}
              style={{
                left: `${((x - VIEW.x) / VIEW.width) * 100}%`,
                top: `${((y - VIEW.y) / VIEW.height) * 100}%`,
              }}
            >
              <span className="marker-dot" />
              <span className="marker-name">{t.regions[option]}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
