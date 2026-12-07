import { COLS, ROWS, TILE, DECKS, SPANS, LADDERS, HULL, HORIZON, MAST, DOOR, ZONES, HOLD, FITTINGS } from './office-map.js';

// Paint on an 8-pixel tile grid, then scale up: the station cut open, seen side on.
const T = 8;
const W = COLS * T, H = ROWS * T;
export const SPACE_COLOR = '#0b1026';
export const PLANET_COLOR = '#35368a';
const HORIZON_Y = Math.round(HORIZON * T);
// Back walls are dark so the white suits stand out; each room has its own light.
export const ROOM_STYLE = {
  bridge: ['#283163', '#ff8fc8'], comms: ['#22405e', '#5ee6ff'], archive: ['#25365b', '#5ee6ff'],
  dome: ['#171d45', '#a98bff'], dock: ['#2f2c5c', '#ffd76a'], lab: ['#333659', '#7ef0c2'],
  pods: ['#2c2656', '#a98bff'], reactor: ['#3a2350', '#ff8fc8'], garden: ['#1b4142', '#7ef0c2'],
};

export function noise(x, y) {
  let n = Math.imul(x + 193, 73856093) ^ Math.imul(y + 17, 19349663);
  n = Math.imul(n ^ (n >>> 16), 0x45d9f3b);
  return (n ^ (n >>> 16)) >>> 0;
}

export const shade = (hex, k) => {
  const n = parseInt(hex.slice(1), 16);
  const c = (v) => Math.max(0, Math.min(255, Math.round(v * k)));
  return `rgb(${c(n >> 16)},${c((n >> 8) & 255)},${c(n & 255)})`;
};

// Height of the planet's surface at column x: a gentle curve that meets the
// horizon at both ends of the world.
export function surfaceY(x) {
  const u = (x - W / 2) / (W / 2);
  return HORIZON_Y - Math.round(7 * (1 - u * u));
}

// The stars that twinkle later, so the animation and the static layer agree.
export const STARS = [];
for (let y = 0; y < HORIZON_Y - 4; y += 3) {
  for (let x = 0; x < W; x += 3) {
    const n = noise(x, y);
    if (n % 23) continue;
    STARS.push([x + (n >> 5) % 3, y + (n >> 7) % 3, (n >> 9) % 7]);
  }
}

export function paintStatic(_sprites, scale) {
  const art = document.createElement('canvas');
  art.width = W; art.height = H;
  const ctx = art.getContext('2d');
  const box = (x, y, w, h, color) => { ctx.fillStyle = color; ctx.fillRect(x, y, w, h); };
  const line = (x1, y1, x2, y2, color) => {
    const steps = Math.max(Math.abs(x2 - x1), Math.abs(y2 - y1), 1);
    for (let i = 0; i <= steps; i++) box(Math.round(x1 + (x2 - x1) * i / steps), Math.round(y1 + (y2 - y1) * i / steps), 1, 1, color);
  };
  const disc = (cx, cy, r, color) => {
    for (let y = -r; y <= r; y++) {
      const w = Math.round(Math.sqrt(r * r - y * y));
      box(cx - w, cy + y, w * 2 + 1, 1, color);
    }
  };

  // ---- Space: banded deep blue, a soft nebula and stars ----------------------
  const bands = ['#0b1026', '#0d1230', '#10153a', '#131843', '#171b4c', '#1c1f56'];
  for (let y = 0; y < HORIZON_Y; y++) box(0, y, W, 1, bands[Math.min(bands.length - 1, Math.floor(y / HORIZON_Y * bands.length))]);
  // Nebula clouds, dithered so they stay pixel-crisp.
  for (const [cx, cy, rx, ry, color] of [[70, 22, 60, 16, '#3b2168'], [380, 30, 70, 18, '#1f3a6b'], [250, 8, 50, 10, '#40205e']]) {
    for (let y = cy - ry; y < cy + ry; y++) for (let x = cx - rx; x < cx + rx; x++) {
      const d = ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2;
      if (d < 1 && noise(x, y) % 100 < (1 - d) * 70) box(x, y, 1, 1, color);
    }
  }
  for (const [x, y, k] of STARS) {
    const color = ['#ffffff', '#cfe8ff', '#ffd9ef', '#fff4c7', '#9fb4ff', '#ffffff', '#b9fff0'][k];
    box(x, y, 1, 1, color);
    if (k === 0) { box(x - 1, y, 1, 1, 'rgba(255,255,255,.35)'); box(x + 1, y, 1, 1, 'rgba(255,255,255,.35)'); box(x, y - 1, 1, 1, 'rgba(255,255,255,.35)'); box(x, y + 1, 1, 1, 'rgba(255,255,255,.35)'); }
  }
  // A small ringed planet and a crescent moon far away.
  disc(28, 14, 6, '#ffb98f'); disc(28, 14, 4, '#ffcfa8'); box(24, 13, 3, 1, '#f39c7a');
  line(17, 17, 39, 11, '#ffe1b0'); line(18, 17, 38, 12, '#c98d6e');
  disc(420, 12, 5, '#e9ecff'); disc(422, 11, 5, bands[1]);

  // ---- The planet below ------------------------------------------------------
  for (let x = 0; x < W; x++) {
    const top = surfaceY(x);
    box(x, top - 3, 1, 1, 'rgba(255,143,200,.35)');
    box(x, top - 2, 1, 1, 'rgba(255,143,200,.6)');
    box(x, top - 1, 1, 1, '#9fe9ff');
    box(x, top, 1, H - top, PLANET_COLOR);
  }
  // Continents and cloud streaks, slanted with the curve.
  for (let y = HORIZON_Y - 6; y < H; y += 2) for (let x = 0; x < W; x += 2) {
    if (y < surfaceY(x) + 2) continue;
    const n = noise(Math.floor(x / 14), Math.floor(y / 6));
    if (n % 5 === 0) box(x, y, 2, 2, '#3c3f98');
    else if (n % 7 === 0) box(x, y, 2, 2, '#3b4fa0');
    if (noise(x, y) % 37 === 0) box(x, y, 6, 1, '#5f69c9');
  }

  // ---- Solar wings on a truss behind the antenna -----------------------------
  const mastX = MAST[0] * T + 3;
  const panel = (x, y, w, h) => {
    box(x - 1, y - 1, w + 2, h + 2, '#1d1f3a');
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
      const edge = i % 6 === 5 || j % 4 === 3;
      box(x + i, y + j, 1, 1, edge ? '#16295e' : (i + j) % 7 === 0 ? '#5d8be8' : '#2f55b5');
    }
    box(x, y, w, 1, '#7aa3ff');
  };
  box(118, 18, 214, 2, '#8d97b5'); box(118, 18, 214, 1, '#c7cfe6');
  for (let x = 120; x < 330; x += 8) line(x, 18, x + 4, 20, '#555f80');
  for (const px of [124, 156, 254, 286]) { panel(px, 4, 28, 12); panel(px, 22, 28, 10); box(px + 13, 16, 2, 6, '#555f80'); }
  // Antenna tower from the station roof up to the sky.
  box(mastX - 1, 2, 5, 28, '#555f80'); box(mastX, 2, 3, 28, '#8d97b5'); box(mastX, 2, 1, 28, '#c7cfe6');
  for (let y = 4; y < 28; y += 4) line(mastX - 1, y, mastX + 3, y + 3, '#555f80');
  box(mastX - 4, 0, 11, 2, '#8d97b5');
  // A short mast with a dish over the bridge.
  const mini = 10 * T + 3;
  box(mini, 16, 2, 16, '#8d97b5'); disc(mini + 1, 14, 4, '#c7cfe6'); disc(mini + 1, 14, 2, '#e8ecf6'); box(mini, 13, 2, 2, '#ff8fc8');
  // Thin support cables from the tower to the corridor roof.
  line(mastX + 1, 3, 4 * T, 4 * T - 2, '#3e4670'); line(mastX + 1, 3, 52 * T, 4 * T - 2, '#3e4670');

  // ---- Hull: white-grey plates with seams and rivets --------------------------
  for (const [row, [l, r]] of Object.entries(HULL)) {
    for (let y = row * T; y < row * T + T; y++) {
      for (let x = l * T; x < r * T; x++) {
        const plate = noise(Math.floor(x / 16), Math.floor(y / 8)) % 3;
        let color = ['#aeb8d2', '#a5afca', '#b6c0d9'][plate];
        if (y >= 15 * T) color = ['#8e98b8', '#8792b2', '#96a0bf'][plate];
        if (y % 8 === 0 || x % 16 === 0) color = '#7a84a6';
        else if (y % 8 === 2 && x % 16 === 2) color = '#e6ebf7';
        box(x, y, 1, 1, color);
      }
    }
  }
  // A pink racing stripe and round portholes along the belly.
  for (const [row, [l, r]] of Object.entries(HULL)) {
    if (+row === 15) { box(l * T, row * T + 3, (r - l) * T, 2, '#ff8fc8'); box(l * T, row * T + 5, (r - l) * T, 1, '#c9629b'); }
    if (+row === 16) for (let x = l * T + 10; x < r * T - 8; x += 14) {
      box(x - 2, row * T + 2, 5, 4, '#3e4670'); box(x - 1, row * T + 1, 3, 6, '#3e4670');
      box(x - 1, row * T + 2, 3, 4, '#ffe7a6'); box(x - 1, row * T + 2, 1, 1, '#ffffff');
    }
  }
  // End caps: an engine at the left, a docking port at the right.
  for (let j = 0; j < 10; j++) box(3 * T - 4 - j, 7 * T + 4 + j * 3, 4 + j, 30 - j * 4 > 6 ? 6 : 4, '#7a84a6');
  box(2 * T - 6, 9 * T, 10, 3 * T, '#555f80'); box(2 * T - 10, 9 * T + 4, 6, 3 * T - 8, '#3e4670');
  box(2 * T - 12, 9 * T + 8, 3, 3 * T - 16, '#ff8fc8');
  box(53 * T, 8 * T, 6, 4 * T, '#8d97b5'); box(53 * T + 6, 9 * T, 4, 2 * T, '#555f80'); box(53 * T + 9, 9 * T + 6, 2, 4, '#5ee6ff');

  // ---- Glass corridor along the top deck --------------------------------------
  box(3 * T, 4 * T - 2, 50 * T, 2, '#8d97b5'); box(3 * T, 4 * T - 2, 50 * T, 1, '#e6ebf7');
  box(3 * T, 4 * T, 50 * T, 3 * T, 'rgba(150, 210, 255, 0.10)');
  for (let x = 3 * T; x <= 53 * T; x += 16) box(x, 4 * T, 1, 3 * T, 'rgba(190, 225, 255, 0.35)');
  for (let x = 3 * T + 4; x < 53 * T; x += 32) line(x, 4 * T + 2, x + 6, 4 * T + 8, 'rgba(255,255,255,.35)');

  // ---- Rooms: dark back walls with panel seams and a strip light ---------------
  const room = (id, [rx, ry, rw, rh]) => {
    const [color, glow] = ROOM_STYLE[id];
    const x = rx * T, y = ry * T, w = rw * T, h = rh * T;
    box(x, y, w, h, color);
    for (let px = x + 7; px < x + w; px += 8) box(px, y + 3, 1, h - 9, shade(color, 0.82));
    for (let py = y + 9; py < y + h - 6; py += 6) for (let px = x + 2; px < x + w; px += 16) box(px + (py % 16), py, 2, 1, shade(color, 1.25));
    box(x, y, w, 2, '#1d1f3a');
    box(x + 2, y + 2, w - 4, 1, glow);
    box(x + 2, y + 3, w - 4, 1, shade(color, 1.4));
    box(x, y + h - 6, w, 6, shade(color, 0.7));
    box(x, y + h - 6, w, 1, shade(color, 1.35));
  };
  for (const z of [...ZONES, HOLD]) room(z.id, z.rect);
  // The top-deck cabins get a hard roof and side frames.
  for (const id of ['bridge', 'comms']) {
    const [rx, ry, rw] = ZONES.find((z) => z.id === id).rect;
    box(rx * T - 3, ry * T - 5, rw * T + 6, 5, '#8d97b5'); box(rx * T - 3, ry * T - 5, rw * T + 6, 1, '#e6ebf7');
    box(rx * T - 3, ry * T - 1, rw * T + 6, 1, '#555f80');
    for (const px of [rx * T - 3, (rx + rw) * T]) box(px, ry * T, 3, 3 * T, '#7a84a6');
  }
  // Big windows onto the stars in the observation dome and portholes elsewhere.
  const window = (x, y, w, h) => {
    box(x - 1, y - 1, w + 2, h + 2, '#c7cfe6');
    box(x, y, w, h, '#090c22');
    for (let i = 0; i < w * h / 18; i++) {
      const n = noise(x + i, y + i * 7);
      box(x + n % w, y + (n >> 6) % h, 1, 1, ['#ffffff', '#ffd9ef', '#9fb4ff'][n % 3]);
    }
    line(x + 1, y + h - 2, x + 4, y + 1, 'rgba(255,255,255,.25)');
  };
  const dome = ZONES.find((z) => z.id === 'dome').rect;
  for (const wx of [13.5, 27]) window(Math.round(wx * T), dome[1] * T + 5, 34, 9);
  for (const id of ['archive', 'lab', 'pods', 'bridge', 'comms']) {
    const [rx, ry, rw] = ZONES.find((z) => z.id === id).rect;
    const x = Math.round((rx + rw / 2) * T), y = ry * T + 10;
    if (id === 'bridge' || id === 'comms') { window(x - 6, y - 3, 12, 7); continue; }
    disc(x, y, 4, '#c7cfe6'); disc(x, y, 3, '#090c22'); box(x - 1, y - 1, 1, 1, '#ffffff');
  }
  // Bulkheads between neighbouring rooms, each with an open doorway frame.
  const rooms = [...ZONES, HOLD].filter((z) => z.rect[1] > 6);
  for (const z of rooms) {
    const [rx, ry, , rh] = z.rect;
    if (!rooms.some((o) => o !== z && o.rect[1] === ry && o.rect[0] + o.rect[2] === rx)) continue;
    const x = rx * T, y = ry * T;
    box(x - 2, y, 4, rh * T, '#7a84a6'); box(x - 1, y, 1, rh * T, '#c7cfe6');
    box(x - 5, y + 3, 10, 2, '#555f80'); box(x - 1, y + 4, 2, 1, '#7ef0c2');
  }

  // ---- Deck floors: metal grating over a beam ---------------------------------
  for (const deck of DECKS) {
    const fy = (deck + 1) * T;
    const [l, r] = deck === DECKS[0] ? [3, 53] : HULL[deck + 1];
    for (let x = l * T; x < r * T; x++) box(x, fy, 1, 2, x % 4 === 0 ? '#7a84a6' : '#c7cfe6');
    box(l * T, fy + 2, (r - l) * T, 1, '#555f80');
    for (let x = l * T + 4; x < r * T; x += 16) { box(x, fy + 3, 5, 4, '#3e4670'); box(x + 2, fy + 4, 1, 1, '#5ee6ff'); }
  }
  for (const deck of DECKS.slice(1)) {
    const [l, r] = SPANS[deck];
    for (const x of [l * T - 3, (r + 1) * T]) box(x, (deck - 2) * T, 3, 3 * T, '#555f80');
  }

  // Ladders through hatches between decks.
  for (const { x, top, bottom } of LADDERS) {
    const lx = x * T, y1 = (top + 1) * T, y2 = (bottom + 1) * T;
    box(lx - 1, y1, T + 2, 3, '#1d1f3a');
    box(lx + 1, y1 - 2, 1, y2 - y1 + 2, '#8d97b5'); box(lx + 6, y1 - 2, 1, y2 - y1 + 2, '#8d97b5');
    for (let y = y1 + 1; y < y2; y += 3) box(lx + 1, y, 6, 1, '#e6ebf7');
  }

  // The airlock where new crew come aboard.
  const [dx, dy] = DOOR;
  const ax = dx * T - 2, ay = (dy - 2) * T + 2;
  box(ax - 1, ay - 1, 14, 3 * T - 1, '#555f80');
  box(ax, ay, 12, 3 * T - 3, '#8d97b5'); box(ax + 2, ay + 2, 8, 3 * T - 7, '#3e4670');
  disc(ax + 6, ay + 7, 2, '#9fe9ff'); box(ax + 5, ay + 12, 2, 8, '#2b3563');
  box(ax + 13, ay + 4, 2, 2, '#7ef0c2');

  // Hydroponic beds in the garden: leafy rows under grow lights.
  const [gx, gy, gw] = HOLD.rect;
  for (let bx = gx * T + 4; bx < (gx + gw) * T - 18; bx += 22) {
    box(bx, gy * T + 4, 16, 1, '#ff8fc8');
    for (const by of [gy * T + 9, gy * T + 15]) {
      box(bx, by + 3, 16, 3, '#7a84a6'); box(bx, by + 3, 16, 1, '#c7cfe6');
      for (let i = 0; i < 16; i += 3) { box(bx + i, by, 2, 3, noise(bx + i, by) % 3 ? '#4fc48e' : '#7ef0c2'); box(bx + i + 1, by - 1, 1, 1, '#2a6e4e'); }
    }
  }

  // ---- Fittings sit on or hang above a deck's walkable row -------------------
  for (const [type, tx, ty, tw] of FITTINGS) {
    const x = tx * T, w = tw * T, base = (ty + 1) * T;
    if (type === 'holo') {
      // A hologram table: a projector and the planet floating over it.
      box(x + 14, base - 5, w - 28, 3, '#555f80'); box(x + 14, base - 5, w - 28, 1, '#c7cfe6');
      box(x + 20, base - 2, 2, 2, '#3e4670'); box(x + w - 22, base - 2, 2, 2, '#3e4670');
      box(x + w / 2 - 6, base - 6, 12, 1, '#5ee6ff');
      for (let j = 0; j < 12; j++) box(x + w / 2 - 6 + j / 2, base - 18 + j, 12 - j, 1, 'rgba(94,230,255,.10)');
    } else if (type === 'disks') {
      box(x, base - 15, w, 15, '#1d1f3a');
      for (const sy of [base - 14, base - 7]) {
        for (let n = 1; n < w - 1; n += 2) box(x + n, sy + 1, 1, 5, ['#5ee6ff', '#ff8fc8', '#ffd76a', '#a98bff'][(n + sy) % 4]);
        box(x, sy + 6, w, 1, '#555f80');
      }
    } else if (type === 'screens' || type === 'mission') {
      const y = base - 18;
      box(x + 1, y, w - 2, 10, '#1d1f3a'); box(x + 2, y + 1, w - 4, 8, type === 'mission' ? '#2a4d4a' : '#173b5c');
      if (type === 'mission') {
        box(x + 3, y + 2, 3, 3, '#7ef0c2'); box(x + 7, y + 3, 6, 1, '#c7cfe6'); box(x + 3, y + 6, 3, 2, '#ffd76a'); box(x + 7, y + 6, 4, 1, '#c7cfe6');
      } else {
        line(x + 3, y + 7, x + 7, y + 3, '#5ee6ff'); line(x + 8, y + 4, x + 12, y + 6, '#ff8fc8'); box(x + 3, y + 2, 3, 1, '#ffd76a');
      }
    } else if (type === 'starmap') {
      const y = base - 19;
      box(x, y, w, 12, '#1d1f3a'); box(x + 1, y + 1, w - 2, 10, '#101538');
      const pts = [[3, 7], [6, 3], [10, 5], [13, 2]];
      for (let i = 1; i < pts.length; i++) line(x + pts[i - 1][0], y + pts[i - 1][1], x + pts[i][0], y + pts[i][1], '#5a6ab8');
      for (const [px, py] of pts) box(x + px, y + py, 1, 1, '#ffffff');
    } else if (type === 'clock') {
      // Mission clock: a little digital readout.
      const y = base - 17;
      box(x + 2, y, w - 4, 7, '#1d1f3a');
      for (let n = 0; n < 4; n++) box(x + 3 + n * 3 + (n > 1 ? 1 : 0), y + 2, 2, 3, '#ff8fc8');
      box(x + 8, y + 2, 1, 1, '#ff8fc8'); box(x + 8, y + 4, 1, 1, '#ff8fc8');
    } else if (type === 'tools') {
      const y = base - 18;
      box(x, y, w, 9, '#3e4670'); box(x, y, w, 1, '#8d97b5');
      for (let px = x + 2; px < x + w - 2; px += 3) box(px, y + 2, 1, 1, '#1d1f3a');
      line(x + 3, y + 7, x + 7, y + 2, '#c7cfe6'); box(x + 6, y + 1, 4, 2, '#8d97b5');
      box(x + 12, y + 2, 1, 6, '#ffd76a'); box(x + 11, y + 2, 3, 2, '#c7cfe6');
      box(x + 17, y + 2, 5, 3, '#ff8fc8'); box(x + 19, y + 5, 1, 2, '#c7cfe6');
    } else if (type === 'locker') {
      box(x + 1, base - 9, w - 2, 9, '#8d97b5'); box(x + 1, base - 9, w - 2, 1, '#e6ebf7');
      box(x + w / 2, base - 9, 1, 9, '#555f80'); box(x + w / 2 - 2, base - 6, 1, 2, '#7ef0c2'); box(x + w / 2 + 2, base - 6, 1, 2, '#7ef0c2');
    }
  }

  const canvas = document.createElement('canvas');
  canvas.width = COLS * TILE * scale; canvas.height = ROWS * TILE * scale;
  const out = canvas.getContext('2d');
  out.imageSmoothingEnabled = false;
  out.drawImage(art, 0, 0, canvas.width, canvas.height);
  return canvas;
}
