/**
 * Interface icons (ART_AUDIO.md 1.10), drawn by code: a 24-unit grid, rounded strokes with soft fills, one colour
 * (currentColor). `icon('water')` returns an SVG string for innerHTML.
 */
const S = 'fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"';
const F = 'fill="currentColor" stroke="currentColor" stroke-width="1.4" stroke-linejoin="round"';
const L = 'fill="currentColor" opacity="0.3"';

export const ICONS: Record<string, string> = {
  play: `<path ${F} d="M8 5.5v13l11-6.5z"/>`,
  pause: `<rect ${F} x="6" y="5" width="4" height="14" rx="1.6"/><rect ${F} x="14" y="5" width="4" height="14" rx="1.6"/>`,
  retry: `<path ${S} d="M19 12a7 7 0 1 1-2.2-5.1"/><path ${F} d="M19.5 3.5v5h-5z"/>`,
  home: `<path ${S} d="M4 11.5 12 4.5l8 7"/><path ${F} d="M6.5 11v8h4v-4.5h3V19h4v-8L12 6.4z"/>`,
  next: `<path ${S} d="M5 12h12"/><path ${S} d="m12 6 6 6-6 6"/>`,
  back: `<path ${S} d="M19 12H7"/><path ${S} d="m12 6-6 6 6 6"/>`,
  close: `<path ${S} d="M6.5 6.5 17.5 17.5M17.5 6.5 6.5 17.5"/>`,
  check: `<path ${S} d="m5 12.5 4.5 4.5L19 7.5"/>`,
  lock: `<rect ${F} x="5.5" y="10.5" width="13" height="9.5" rx="2.6"/><path ${S} d="M8.5 10.5V8a3.5 3.5 0 0 1 7 0v2.5"/>`,
  star: `<path ${F} d="m12 3.6 2.5 5.3 5.8.7-4.3 4 1.1 5.8L12 16.6l-5.1 2.8 1.1-5.8-4.3-4 5.8-.7z"/>`,
  settings: `<circle ${S} cx="12" cy="12" r="3.2"/><path ${S} d="M12 3.5v2.3M12 18.2v2.3M3.5 12h2.3M18.2 12h2.3M6 6l1.6 1.6M16.4 16.4 18 18M18 6l-1.6 1.6M7.6 16.4 6 18"/>`,
  music: `<path ${S} d="M9 17.5V6l10-2v11.5"/><ellipse ${F} cx="6.6" cy="17.6" rx="2.6" ry="2.1"/><ellipse ${F} cx="16.6" cy="15.6" rx="2.6" ry="2.1"/>`,
  sound: `<path ${F} d="M4 9.5h3.5L12 5.5v13l-4.5-4H4z"/><path ${S} d="M15.5 9a4.2 4.2 0 0 1 0 6M18.2 6.5a8 8 0 0 1 0 11"/>`,
  haptics: `<rect ${S} x="8" y="4" width="8" height="16" rx="2.4"/><path ${S} d="M4.5 9v6M19.5 9v6"/>`,
  map: `<path ${S} d="M4 6.5 9 4.5l6 2 5-2v13l-5 2-6-2-5 2z"/><path ${S} d="M9 4.5v13M15 6.5v13"/>`,
  // the tools
  hand: `<path ${F} d="M7.5 20c-2-1.5-3.2-4-3.2-6.8V9.5c0-.9.7-1.6 1.6-1.6s1.6.7 1.6 1.6V12V5.8c0-.9.7-1.6 1.6-1.6s1.6.7 1.6 1.6V11V4.6c0-.9.7-1.6 1.6-1.6s1.6.7 1.6 1.6V11V5.6c0-.9.7-1.6 1.6-1.6s1.6.7 1.6 1.6v8.6c0 3.4-2.4 6.3-5.6 6.3z" opacity="0.9"/>`,
  water: `<path ${F} d="M5 9.5h9.5l-1 9.5H6z"/><path ${S} d="M14.5 11.5 20 8M5 11c-2 0-2.5-3.5 0-4"/><path ${S} d="M8 9.5c0-2 1-3 2.3-3s2.3 1 2.3 3"/><path ${F} d="M20.5 12.5c0 .9-.6 1.5-1.2 1.5s-1.2-.6-1.2-1.5.9-2 1.2-2.5c.3.5 1.2 1.6 1.2 2.5z"/>`,
  food: `<path ${F} d="M6 8h12l-1.5 12h-9z"/><path ${S} d="M8 8c0-2.5 1.8-4 4-4s4 1.5 4 4"/><path fill="#fff" d="M12 12.2c-1.6 1.2-2.2 3-1.5 4.8 1.9-.3 3.2-1.8 3.2-3.8 0-.4-.1-.8-.2-1.2-.6.8-1.2 1.3-1.9 1.6.4-.5.6-1 .4-1.4z"/>`,
  jar: `<path ${S} d="M6.5 20h11M7.5 20V11a4.5 4.5 0 0 1 9 0v9"/><circle ${F} cx="12" cy="5.2" r="1.6"/><path ${L} d="M7.5 20V11a4.5 4.5 0 0 1 9 0v9z"/><path ${S} d="M9.5 11.5a2.5 2.5 0 0 1 2-2.3"/>`,
  shield: `<path ${F} d="M5 20c0-9 4-15 14-16-0.5 9-5 15-14 16z" opacity="0.85"/><path ${S} d="M5 20 15 9" stroke="#fff"/>`,
  umbrella: `<path ${F} d="M3 12a9 9 0 0 1 18 0c-1.5-1.3-3-1.3-4.5 0-1.5-1.3-3-1.3-4.5 0-1.5-1.3-3-1.3-4.5 0-1.5-1.3-3-1.3-4.5 0z"/><path ${S} d="M12 12v6a2 2 0 0 1-4 0"/>`,
  tissue: `<path ${F} d="M5 9h14l-1.5 11h-11z" opacity="0.5"/><path ${S} d="M5 9h14l-1.5 11h-11z"/><path ${F} d="M9.5 9c-.5-3 1-5 2.5-5.5 1.5.5 3 2.5 2.5 5.5z"/>`,
  ladybug: `<ellipse ${F} cx="12" cy="13.5" rx="7" ry="6.5"/><circle ${F} cx="12" cy="6.5" r="3"/><path stroke="#fff" stroke-width="1.6" d="M12 8v12"/><circle fill="#fff" cx="9" cy="12" r="1.3"/><circle fill="#fff" cx="15" cy="12" r="1.3"/><circle fill="#fff" cx="9.5" cy="16.5" r="1.1"/><circle fill="#fff" cx="14.5" cy="16.5" r="1.1"/>`,
  song: `<path ${S} d="M9 17.5V6l10-2v11.5"/><ellipse ${F} cx="6.6" cy="17.6" rx="2.6" ry="2.1"/><ellipse ${F} cx="16.6" cy="15.6" rx="2.6" ry="2.1"/>`,
  bubbles: `<circle ${S} cx="9" cy="14.5" r="5.5"/><circle ${S} cx="17.5" cy="6.5" r="3.2"/><circle ${S} cx="19" cy="16.5" r="1.6"/><path ${S} d="M6.2 12.6a3.2 3.2 0 0 1 2.4-1.8"/>`,
  lantern: `<path ${S} d="M8 7h8M9 7V5.5h6V7M7.5 7.5h9l-1 11h-7z"/><path ${F} d="M10 10.5h4l-.5 6h-3z" opacity="0.6"/><path ${S} d="M7 19.5h10"/>`,
  blanket: `<path ${F} d="M4 7c3 1.5 13 1.5 16 0v10c-3 1.5-13 1.5-16 0z" opacity="0.4"/><path ${S} d="M4 7c3 1.5 13 1.5 16 0v10c-3 1.5-13 1.5-16 0zM4 12c3 1.5 13 1.5 16 0M9 8v10M15 8v10"/>`,
  toybox: `<path ${F} d="M3.5 11.5h17v8a1.5 1.5 0 0 1-1.5 1.5H5a1.5 1.5 0 0 1-1.5-1.5z"/><circle ${S} cx="8.5" cy="7.2" r="3"/><path ${F} d="M16 3.2l1.1 2.2 2.4.3-1.8 1.6.5 2.4-2.2-1.2-2.2 1.2.5-2.4-1.8-1.6 2.4-.3z"/><path stroke="#fff" stroke-width="1.6" d="M3.5 15h17"/>`,
  pinwheel: `<path ${F} d="M12 12V3.6c3 .3 4.4 2.4 4 5z"/><path ${F} d="M12 12h8.4c-.3 3-2.4 4.4-5 4z"/><path ${F} d="M12 12v8.4c-3-.3-4.4-2.4-4-5z" opacity="0.6"/><path ${F} d="M12 12H3.6c.3-3 2.4-4.4 5-4z" opacity="0.6"/><path ${S} d="M13 13.5l3.5 8"/>`,
  butterfly: `<path ${F} d="M12 11c-2-5-7.5-6.5-8-3s3 4.5 8 3zM12 11c2-5 7.5-6.5 8-3s-3 4.5-8 3z"/><path ${F} d="M12 12c-2 3.5-6 5-6.5 2.5S8 11.5 12 12zM12 12c2 3.5 6 5 6.5 2.5S16 11.5 12 12z" opacity="0.6"/><path ${S} d="M12 9v8M12 9l-1.6-3M12 9l1.6-3"/>`,
  chime: `<path ${S} d="M5 3.5h14M8 3.5v3M12 3.5v3M16 3.5v3"/><rect ${F} x="6.9" y="6.5" width="2.2" height="9" rx="1"/><rect ${F} x="10.9" y="6.5" width="2.2" height="11.5" rx="1"/><rect ${F} x="14.9" y="6.5" width="2.2" height="7.5" rx="1"/><path ${S} d="M12 18v2"/><circle ${F} cx="12" cy="21" r="1.2"/>`,
  fireflies: `<path ${S} d="M7.5 7.5h9v11a2 2 0 0 1-2 2h-5a2 2 0 0 1-2-2z"/><path ${F} d="M7 4h10v2.6H7z"/><circle ${F} cx="10.4" cy="12.4" r="1.3"/><circle ${F} cx="13.8" cy="15.4" r="1.3"/><circle ${F} cx="11" cy="17.8" r="1"/><circle ${F} cx="19.5" cy="9" r="1"/><circle ${F} cx="4.5" cy="11" r="0.9"/>`,
  sunlamp: `<path ${F} d="M4.5 11a7.5 7.5 0 0 1 15 0z"/><path ${S} d="M12 11v9.5M8 21h8M6.5 14.5l-1.6 1.6M17.5 14.5l1.6 1.6M12 14v1.8"/>`,
  glasses: `<circle ${S} cx="7" cy="13" r="3.6"/><circle ${S} cx="17" cy="13" r="3.6"/><path ${S} d="M10.6 12.5c.8-.8 2-.8 2.8 0M3.4 12 2 10M20.6 12 22 10"/>`,
  kite: `<path ${F} d="M12 2.5 18.5 10 12 17.5 5.5 10z"/><path stroke="#fff" stroke-width="1.4" d="M12 3v14M6 10h12"/><path ${S} d="M12 17.5c-1.5 1.2 1.5 2.2 0 4"/>`,
  musicbox: `<rect ${F} x="3.5" y="10.5" width="15" height="9" rx="2"/><path ${S} d="M18.5 15h2.5v-3.2"/><path ${S} d="M9.5 8.5V3.8l6-1.2v4.6"/><circle ${F} cx="8.3" cy="8.6" r="1.5"/><circle ${F} cx="14.3" cy="7.3" r="1.5"/>`,
  hat: `<path ${F} d="M7 13c0-4 2-6.5 5-6.5s5 2.5 5 6.5z"/><path ${S} d="M2.5 14.5c3 2 16 2 19 0-2-1.2-17-1.2-19 0z"/><path stroke="#fff" stroke-width="1.8" d="M7.3 11.5h9.4"/>`,
  huddle: `<circle ${S} cx="12" cy="12" r="8"/><circle ${F} cx="12" cy="12" r="4.5" opacity="0.5"/><path ${S} d="M9.8 11.5l1 .8M14.2 11.5l-1 .8M10.8 14.3h2.4"/>`,
  camera: `<path ${F} d="M4 8.5h3.5l1.5-2.5h6l1.5 2.5H20v10.5H4z" opacity="0.85"/><circle fill="#fff" cx="12" cy="13.5" r="3.3"/>`,
  // the needs
  drop: `<path ${F} d="M12 3.5c2.5 3.6 6 7.4 6 11a6 6 0 0 1-12 0c0-3.6 3.5-7.4 6-11z"/>`,
  sun: `<circle ${F} cx="12" cy="12" r="4.3"/><path ${S} d="M12 2.8v2.4M12 18.8v2.4M2.8 12h2.4M18.8 12h2.4M5.5 5.5l1.7 1.7M16.8 16.8l1.7 1.7M18.5 5.5l-1.7 1.7M7.2 16.8l-1.7 1.7"/>`,
  leaf: `<path ${F} d="M4.5 19.5C4 10 9.5 4.5 19.5 4.5 19.5 14 14 19.5 4.5 19.5z"/><path stroke="#fff" stroke-width="1.6" stroke-linecap="round" d="M5 19 14 10"/>`,
  heart: `<path ${F} d="M12 19.5C4.5 14.5 4 9.5 6.5 7.3c2-1.7 4.5-.8 5.5 1.2 1-2 3.5-2.9 5.5-1.2 2.5 2.2 2 7.2-5.5 12.2z"/>`,
  seed: `<path ${S} d="M12 20v-9"/><path ${S} d="M12 11 6 4.5M12 11 18 4.5M12 11V3.5M12 11 8.5 4M12 11l3.5-7M12 11 4.5 7M12 11l7.5-4"/><ellipse ${F} cx="12" cy="20.3" rx="1.2" ry="1.8"/>`,
  wish: `<circle ${S} cx="12" cy="12" r="7.5" stroke-dasharray="1.6 2.2"/><circle ${F} cx="12" cy="12" r="2.6"/><path ${S} d="M12 2.5v2M12 19.5v2M2.5 12h2M19.5 12h2"/>`,
  meadow: `<path ${F} d="M3 20c2-4.5 5.5-6.5 9-6.5s7 2 9 6.5z" opacity="0.5"/><path ${S} d="M8 15V9M16 14V7.5"/><circle ${S} cx="8" cy="7" r="2.6"/><circle ${S} cx="16" cy="5.5" r="2.6"/>`,
  album: `<rect ${S} x="4" y="5" width="16" height="14" rx="2.6"/><circle ${F} cx="9" cy="10" r="1.6"/><path ${S} d="m5 17 4.5-4 3.5 3 2.5-2 3.5 3"/>`,
  shop: `<path ${S} d="M4 9.5 5.5 4.5h13L20 9.5"/><path ${F} d="M4 9.5c0 1.6 1.3 2.5 2.7 2.5s2.6-.9 2.6-2.5c0 1.6 1.2 2.5 2.7 2.5s2.7-.9 2.7-2.5c0 1.6 1.2 2.5 2.6 2.5S20 11.1 20 9.5z"/><path ${S} d="M5.5 12v7.5h13V12M10 19.5v-4h4v4"/>`,
};

export function icon(name: string, size = 24): string {
  return `<svg viewBox="0 0 24 24" width="${size}" height="${size}" aria-hidden="true">${ICONS[name] ?? ''}</svg>`;
}
