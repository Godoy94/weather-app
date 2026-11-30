import { iconKind, weatherGlyph } from '../lib/weather';

export function WeatherIcon({ code, day, className }: { code: number; day: boolean; className?: string }) {
  const glyph = weatherGlyph(iconKind(code), day);
  return (
    <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
      {glyph.fills.map((shape) => (
        <path key={shape} d={shape} fill="currentColor" />
      ))}
      {glyph.strokes.map((stroke) => (
        <path
          key={stroke.d}
          d={stroke.d}
          fill="none"
          stroke="currentColor"
          strokeWidth={stroke.width}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      ))}
    </svg>
  );
}
