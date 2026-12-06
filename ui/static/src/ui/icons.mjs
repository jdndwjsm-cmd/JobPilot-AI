// Exact frozen B.6 artwork from jobpilot-ai@v0.7.3-gate-b6-baseline (ui/static/dossier-art.mjs)
export const dossierEvidenceArt = `<svg aria-hidden="true" class="hero-evidence-art" xmlns="http://www.w3.org/2000/svg" width="480" height="250" viewBox="0 0 480 250" fill="none">
  <path d="M19 207H458M73 25V235m301-218v212" stroke="#719482" stroke-opacity=".45" stroke-dasharray="3 6"/>
  <path d="M31 208v-13m-6 6h12m395-134V52m-7 7h14M337 224v-14m-6 7h12" stroke="#b2cab6" stroke-width="1.5"/>
  <rect x="92" y="38" width="228" height="163" rx="12" transform="rotate(-7 92 38)" fill="#477261" stroke="#80a492"/>
  <rect x="74" y="43" width="221" height="164" rx="12" fill="#f5f4e8"/>
  <path d="M74 55a12 12 0 0 1 12-12h197a12 12 0 0 1 12 12v31H74z" fill="#e1ebd9"/>
  <path d="M93 58h11l6 6v12H93zM104 58v7h6" stroke="#36644f" stroke-width="1.7" stroke-linejoin="round"/>
  <path d="M123 66h37m7 0h16" stroke="#757f6e" stroke-width="2.5" stroke-linecap="round"/>
  <path d="M93 106h147m-147 15h124m-124 48h128m-128 14h93" stroke="#a6b4a5" stroke-width="3" stroke-linecap="round"/>
  <rect x="89" y="135" width="154" height="21" rx="4" fill="#dbe9c6"/>
  <path d="M96 145h139" stroke="#87a875" stroke-width="3" stroke-linecap="round"/>
  <path d="M244 145h22c16 0 16-24 32-24h19" stroke="#c4d9b1" stroke-width="2" stroke-dasharray="3 4" stroke-linecap="round"/>
  <circle cx="244" cy="145" r="5" fill="#35664c" stroke="#d9ebcb" stroke-width="2"/>
  <rect x="309" y="88" width="129" height="101" rx="11" fill="#d1e4ac"/>
  <circle cx="333" cy="112" r="10" fill="#3c6b50"/>
  <path d="m329 112 3 3 5-6" stroke="#edf5dd" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/>
  <path d="M352 112h62m-89 25h89m-89 13h69m-69 13h77" stroke="#83a176" stroke-width="3" stroke-linecap="round"/>
</svg>`;

const PATHS = {
  brand: '<path d="M12 2.5 14.3 9.7 21.5 12 14.3 14.3 12 21.5 9.7 14.3 2.5 12 9.7 9.7Z" fill="currentColor"/>',
  home: '<path d="M3.5 10.5 12 3.5l8.5 7M5.5 9.2V20h13V9.2M9.8 20v-5.5h4.4V20" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"/>',
  discover: '<circle cx="11" cy="11" r="6.5" fill="none" stroke="currentColor" stroke-width="1.75"/><path d="m16 16 4.2 4.2" stroke="currentColor" stroke-width="1.75" stroke-linecap="round"/>',
  analysis: '<path d="M12 3v3.5M12 17.5V21M3 12h3.5M17.5 12H21M12 6.8l1.6 3.6 3.6 1.6-3.6 1.6L12 17.2l-1.6-3.6-3.6-1.6 3.6-1.6Z" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round" stroke-linecap="round"/>',
  workbench: '<rect x="3.5" y="4.5" width="17" height="15" rx="2.5" fill="none" stroke="currentColor" stroke-width="1.75"/><path d="M3.5 9.5h17M9.5 9.5v10" stroke="currentColor" stroke-width="1.75"/>',
  chat: '<path d="M4.5 6.5a2.5 2.5 0 0 1 2.5-2.5h10a2.5 2.5 0 0 1 2.5 2.5v7.5a2.5 2.5 0 0 1-2.5 2.5h-6.5L6 20v-3.5h-1.5a0 0 0 0 1 0 0Z" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linejoin="round"/><path d="M8.5 9.2h7M8.5 12.6h4.6" stroke="currentColor" stroke-width="1.75" stroke-linecap="round"/>',
  profile: '<circle cx="12" cy="8.2" r="3.6" fill="none" stroke="currentColor" stroke-width="1.75"/><path d="M5 19.5c1.1-3.4 3.8-5 7-5s5.9 1.6 7 5" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round"/>',
  plus: '<path d="M12 5v14M5 12h14" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"/>',
  right: '<path d="M5 12h13.5M13.5 6.8 18.8 12l-5.3 5.2" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>',
  back: '<path d="M19 12H5.5M10.5 6.8 5.2 12l5.3 5.2" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>',
  check: '<path d="m5.2 12.6 4.4 4.4 9.2-9.6" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>',
  close: '<path d="M6.5 6.5 17.5 17.5M17.5 6.5 6.5 17.5" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/>',
  pause: '<path d="M9 6.5v11M15 6.5v11" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>',
  play: '<path d="m8 6 10 6-10 6Z" fill="currentColor"/>',
  pin: '<path d="M12 20.5s6-5.2 6-10.3a6 6 0 1 0-12 0c0 5.1 6 10.3 6 10.3Z" fill="none" stroke="currentColor" stroke-width="1.75"/><circle cx="12" cy="10.2" r="2" fill="currentColor"/>',
  shield: '<path d="M12 3 5 6v5.7c0 4.6 3 7.8 7 9.3 4-1.5 7-4.7 7-9.3V6Z" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linejoin="round"/><path d="m9.2 12.2 2 2 4-4.2" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>',
  link: '<path d="M10 13.5a4 4 0 0 0 5.6.3l2.6-2.6a4 4 0 0 0-5.6-5.6l-1.3 1.3M14 10.5a4 4 0 0 0-5.6-.3l-2.6 2.6a4 4 0 0 0 5.6 5.6l1.3-1.3" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round"/>',
  portfolio: '<rect x="3" y="7" width="18" height="13" rx="2.5" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linejoin="round"/><path d="M8 7V5a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2M3 12h18" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"/>',
  external: '<path d="M7 17 17 7M8 7h9v9" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>',
  copy: '<rect x="9" y="9" width="11" height="11" rx="2" fill="none" stroke="currentColor" stroke-width="1.75"/><path d="M5 15H4.5A1.5 1.5 0 0 1 3 13.5v-9A1.5 1.5 0 0 1 4.5 3h9A1.5 1.5 0 0 1 15 4.5V5" fill="none" stroke="currentColor" stroke-width="1.75"/>',
  refresh: '<path d="M19.5 12a7.5 7.5 0 1 1-2.1-5.2L20 9.4M20 4.5v5h-5" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>',
  filter: '<path d="M4 6h16M7 12h10M10 18h4" stroke="currentColor" stroke-width="1.85" stroke-linecap="round"/>',
  spark: '<path d="M12 3.5 13.9 9.1 19.5 11 13.9 12.9 12 18.5 10.1 12.9 4.5 11 10.1 9.1Z" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"/>',
  eye: '<path d="M2.8 12S6.3 6.2 12 6.2 21.2 12 21.2 12 17.7 17.8 12 17.8 2.8 12 2.8 12Z" fill="none" stroke="currentColor" stroke-width="1.75"/><circle cx="12" cy="12" r="2.6" fill="none" stroke="currentColor" stroke-width="1.75"/>',
  star: '<path d="m12 3.8 2.5 5.1 5.6.8-4.1 4 1 5.6-5-2.6-5 2.6 1-5.6-4.1-4 5.6-.8Z" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"/>',
  target: '<circle cx="12" cy="12" r="8" fill="none" stroke="currentColor" stroke-width="1.75"/><circle cx="12" cy="12" r="3.6" fill="none" stroke="currentColor" stroke-width="1.75"/><circle cx="12" cy="12" r="1.1" fill="currentColor"/>',
  doc: '<path d="M7 3.5h7l4 4v13H7a1.5 1.5 0 0 1-1.5-1.5V5A1.5 1.5 0 0 1 7 3.5Z" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linejoin="round"/><path d="M14 3.5V8h4M9 12h6M9 15.5h4.5" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/>',
  chevron: '<path d="m9 6.5 5.5 5.5L9 17.5" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>',
};

export function icon(name, size = 16) {
  const body = PATHS[name] || PATHS.spark;
  return `<svg aria-hidden="true" width="${size}" height="${size}" viewBox="0 0 24 24" class="ico ico-${name}">${body}</svg>`;
}
