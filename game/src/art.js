// Hand-drawn inline SVG art: creatures, card icons, map icons. No external assets.

const ICON_PATHS = {
  sword: 'M6 18 L16 4 l2 2 L8 20 l-2-2 Z M4 16 l4 4 M14 4 l6 6',
  shield: 'M12 3 l7 3 v6 c0 4.5 -3 7.5 -7 9 c-4 -1.5 -7 -4.5 -7 -9 V6 Z',
  heart: 'M12 20 C6 15 3 11.5 3 8.2 C3 5.4 5.2 3.5 7.7 3.5 C9.5 3.5 11.2 4.6 12 6 C12.8 4.6 14.5 3.5 16.3 3.5 C18.8 3.5 21 5.4 21 8.2 C21 11.5 18 15 12 20 Z',
  flame: 'M12 3 C13 7 17 9 17 13.5 A5 5 0 0 1 7 13.5 C7 10.5 9 9 10 6.5 C10.6 8.4 11.6 9.4 12.6 9.8 C12.2 7.4 12 5.2 12 3 Z',
  bolt: 'M13 2 L5 13 h5 l-1.5 9 L18 10 h-5.5 Z',
  coin: 'M12 4 a8 8 0 1 0 0 16 a8 8 0 0 0 0 -16 M12 7.5 v9 M9.5 9.5 c0-1 1.1-1.6 2.5-1.6 c1.4 0 2.5.7 2.5 1.7 c0 2.6-5 1.4-5 4 c0 1 1.1 1.7 2.5 1.7 c1.4 0 2.5-.6 2.5-1.6',
  skull: 'M12 3 a7.5 7.5 0 0 1 7.5 7.5 c0 3-1.6 5-4 6.2 V20 h-7 v-3.3 C6.1 15.5 4.5 13.5 4.5 10.5 A7.5 7.5 0 0 1 12 3 Z M9 11.5 a1.6 1.6 0 1 0 .01 0 M15 11.5 a1.6 1.6 0 1 0 .01 0',
  fire: 'M12 3 C13 7 17 9 17 13.5 A5 5 0 0 1 7 13.5 C7 10.5 9 9 10 6.5 C10.6 8.4 11.6 9.4 12.6 9.8 C12.2 7.4 12 5.2 12 3 Z M5 21 h14',
  question: 'M9.5 9 a2.7 2.7 0 1 1 4.4 2 c-1.2.8-1.9 1.4-1.9 3 M12 18.5 a.8.8 0 1 0 .01 0',
  chest: 'M4 10 h16 v9 H4 Z M4 10 a8 5 0 0 1 16 0 M10 13 h4 v3.5 h-4 Z',
  bell: 'M12 3 a1.8 1.8 0 0 1 1.8 1.8 C16 6 17 8.4 17 12 l1.2 4 H5.8 L7 12 c0-3.6 1-6 3.2-7.2 A1.8 1.8 0 0 1 12 3 Z M10 19 a2.2 2.2 0 0 0 4 0',
  drum: 'M5 7 a7 2.6 0 0 0 14 0 a7 2.6 0 0 0 -14 0 M5 7 v9 a7 2.6 0 0 0 14 0 V7 M5 11.5 l7 3 7-3',
  vial: 'M10 3 h4 M11 3 v5 l-3.4 6.4 A3.4 3.4 0 0 0 10.6 20 h2.8 a3.4 3.4 0 0 0 3-5.6 L13 8 V3 M8.4 15 h7.2',
  crown: 'M4 17 L3 8 l5.5 4 L12 5 l3.5 7 L21 8 l-1 9 Z M4.5 20 h15',
  idol: 'M9 4 h6 v3 H9 Z M8 7 h8 l1 13 H7 Z M10.5 11 a.9.9 0 1 0 .01 0 M13.5 11 a.9.9 0 1 0 .01 0 M10 15.5 h4',
  stone: 'M5 15 L9 5 h7 l3 6 -4 8 H8 Z M9 5 l3 6 7 0',
  anchor: 'M12 4 a2 2 0 1 0 .01 0 M12 6 v13 M6 12 H3 a9 9 0 0 0 18 0 h-3 M8.5 9.5 h7',
  glove: 'M8 21 V9 a2 2 0 0 1 4 0 V6.5 a2 2 0 0 1 4 0 V11 a2 2 0 0 1 4 2 c0 4.5-2.6 8-7 8 Z',
  feather: 'M19 4 C11 5 5.5 10.5 4.6 18.4 L4 20 l1.6-.6 C13.5 18.5 19 13 19 4 Z M4.6 18.4 C8 13 12.5 9 17 6.5',
  wind: 'M4 8 h9 a2.6 2.6 0 1 0 -2.6-2.6 M3 12.5 h13 a2.6 2.6 0 1 1 -2.6 2.6 M4 17 h6',
  leaf: 'M5 19 C5 10 10 4.5 20 4 c.5 10-5 15-14 15 M5 19 C8 14 12 10 17 7',
  star: 'M12 3 l2.7 5.6 6.1.8 -4.4 4.2 1.1 6 -5.5-2.9 -5.5 2.9 1.1-6 -4.4-4.2 6.1-.8 Z',
  drop: 'M12 3 C12 3 6 10 6 14 a6 6 0 0 0 12 0 C18 10 12 3 12 3 Z',
  eye: 'M2.5 12 C5.5 6.5 9 4.5 12 4.5 C15 4.5 18.5 6.5 21.5 12 C18.5 17.5 15 19.5 12 19.5 C9 19.5 5.5 17.5 2.5 12 Z M12 9.5 a2.5 2.5 0 1 0 .01 0',
  boot: 'M7 3 v10 l-3 4 v3 h13 v-3.5 L10 13 V3 Z',
};

export function icon(name, size = 18) {
  const path = ICON_PATHS[name] || ICON_PATHS.star;
  return `<svg class="icon" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none"
    stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"
    aria-hidden="true"><path d="${path}"/></svg>`;
}

// Creature silhouettes, drawn as layered shapes with a glowing eye. viewBox 0 0 200 200.
const CREATURES = {
  imp: `
    <path d="M100 38 C70 38 52 66 54 96 L40 150 L66 138 L74 168 L88 142 L100 170 L112 142 L126 168 L134 138 L160 150 L146 96 C148 66 130 38 100 38 Z"/>
    <path d="M62 52 L38 22 L76 34 Z M138 52 L162 22 L124 34 Z"/>
    <path d="M54 96 L22 118 L46 128 Z M146 96 L178 118 L154 128 Z"/>`,
  rat: `
    <path d="M30 148 C26 112 58 84 104 82 C146 80 172 104 176 132 L196 140 L172 152 C168 166 140 176 100 176 C58 176 34 168 30 148 Z"/>
    <circle cx="66" cy="84" r="17"/><circle cx="104" cy="76" r="15"/>
    <path d="M30 150 C8 158 4 176 14 188 C22 178 30 168 40 162 Z"/>
    <path d="M168 138 l26 4 M166 148 l24 10"/>`,
  acolyte: `
    <path d="M100 26 C74 26 60 52 62 82 L48 176 L74 164 L86 180 L100 166 L114 180 L126 164 L152 176 L138 82 C140 52 126 26 100 26 Z"/>
    <path d="M100 44 C84 44 74 60 76 78 C78 94 88 104 100 104 C112 104 122 94 124 78 C126 60 116 44 100 44 Z" class="inner"/>
    <path d="M150 60 l8 108 M150 60 a11 11 0 1 0 .01 0"/>`,
  brute: `
    <path d="M52 66 C52 40 74 26 100 26 C126 26 148 40 148 66 L162 176 L128 176 L118 128 L82 128 L72 176 L38 176 Z"/>
    <path d="M38 70 L10 130 L34 140 L48 96 Z M162 70 L190 130 L166 140 L152 96 Z"/>
    <circle cx="100" cy="58" r="24"/>`,
  wraith: `
    <path d="M100 24 C66 24 46 56 50 96 L38 172 L62 150 L78 178 L94 152 L106 178 L122 150 L138 176 L150 96 C154 56 134 24 100 24 Z"/>
    <path d="M100 48 C82 48 70 66 72 86 C74 104 86 116 100 116 C114 116 126 104 128 86 C130 66 118 48 100 48 Z" class="inner"/>`,
  knight: `
    <path d="M100 20 L132 34 L136 84 L124 176 L76 176 L64 84 L68 34 Z"/>
    <path d="M100 20 C92 4 76 0 62 6 C76 12 84 22 88 34 Z"/>
    <path d="M64 84 L28 120 L44 134 L68 108 Z M136 84 L172 60 L182 76 L140 108 Z"/>
    <path d="M78 58 h44 M100 44 v34" class="inner-line"/>`,
  moth: `
    <path d="M96 78 C60 40 18 34 10 62 C4 84 34 104 66 104 C40 112 26 132 38 148 C52 166 84 142 96 116 Z"/>
    <path d="M104 78 C140 40 182 34 190 62 C196 84 166 104 134 104 C160 112 174 132 162 148 C148 166 116 142 104 116 Z"/>
    <ellipse cx="100" cy="112" rx="15" ry="46"/>
    <path d="M92 70 C82 50 66 40 52 38 M108 70 C118 50 134 40 148 38"/>`,
  golem: `
    <path d="M56 60 C56 34 76 22 100 22 C124 22 144 34 144 60 L156 176 L120 176 L110 124 L90 124 L80 176 L44 176 Z"/>
    <path d="M100 22 a26 26 0 0 1 26 26 l-8 30 H82 L74 48 a26 26 0 0 1 26-26 Z"/>
    <path d="M44 66 L14 116 L38 128 L54 92 Z M156 66 L186 116 L162 128 L146 92 Z"/>`,
  matriarch: `
    <path d="M100 30 C78 30 64 52 66 78 L40 176 L70 160 L84 182 L100 162 L116 182 L130 160 L160 176 L134 78 C136 52 122 30 100 30 Z"/>
    <path d="M66 78 L18 46 L30 84 L58 104 Z M134 78 L182 46 L170 84 L142 104 Z"/>
    <path d="M100 30 L86 6 L100 18 L114 6 Z"/>`,
  warden: `
    <path d="M100 14 C70 14 50 44 54 84 L36 184 L68 168 L84 190 L100 170 L116 190 L132 168 L164 184 L146 84 C150 44 130 14 100 14 Z"/>
    <path d="M100 14 a30 30 0 0 1 30 30 l-6 36 H76 L70 44 a30 30 0 0 1 30-30 Z"/>
    <path d="M54 84 L8 128 L34 142 L58 110 Z M146 84 L192 44 L196 66 L150 110 Z"/>
    <path d="M100 14 L100 2 M84 20 L70 6 M116 20 L130 6"/>`,
  hero: `
    <path d="M100 30 C78 30 64 54 66 84 L52 178 L80 166 L92 184 L100 168 L108 184 L120 166 L148 178 L134 84 C136 54 122 30 100 30 Z"/>
    <path d="M100 30 C86 30 76 44 78 60 C80 74 89 82 100 82 C111 82 120 74 122 60 C124 44 114 30 100 30 Z" class="inner"/>
    <path d="M134 84 L172 40 L184 52 L142 104 Z"/>`,
};

export function creatureArt(art, hue, size = 190) {
  const body = CREATURES[art] || CREATURES.imp;
  return `<svg class="creature" width="${size}" height="${size}" viewBox="0 0 200 200" aria-hidden="true">
    <defs>
      <linearGradient id="cg-${art}" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stop-color="hsl(${hue} 42% 34%)"/>
        <stop offset="1" stop-color="hsl(${hue} 55% 13%)"/>
      </linearGradient>
    </defs>
    <g fill="url(#cg-${art})" stroke="hsl(${hue} 70% 62% / .55)" stroke-width="2.5" stroke-linejoin="round">${body}</g>
    <circle cx="86" cy="82" r="5" fill="hsl(${hue} 95% 72%)"/>
    <circle cx="114" cy="82" r="5" fill="hsl(${hue} 95% 72%)"/>
  </svg>`;
}

export function cardArtIcon(card) {
  if (card.type === 'attack') return 'sword';
  if (card.type === 'power') return 'star';
  if (/block/i.test(card.text)) return 'shield';
  if (/poison/i.test(card.text)) return 'drop';
  if (/draw/i.test(card.text)) return 'eye';
  return 'flame';
}
