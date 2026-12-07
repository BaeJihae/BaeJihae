import { FITTINGS, FURNITURE, ZONES, HOLD, MAST, COLS } from './office-map.js';
import { STARS } from './floor.js';
// Geometry uses the same 32-pixel source frame as the astronaut sheets.
const colors = ['#ff8fc8', '#5ee6ff', '#ffd76a', '#a98bff', '#7ef0c2', '#ff9a5c', '#9fb4ff'];

// A coloured stripe across the top of the helmet tells crew apart.
export function hatBand(seed) {
  const parts = [[11, 3, 11, 1, colors[seed % colors.length]]];
  if ((seed >>> 8) % 2) parts.push([12, 4, 9, 1, colors[(seed >>> 4) % colors.length]]);
  return parts;
}

export function atWork(c) {
  return !c.leaving && !c.walking && !c.path.length && !c.agent.stay && c.spot &&
    c.spot.key.split(':')[0] === c.workZone;
}

export function drawHandwork(ctx, activity, x, y, scale, phase) {
  ctx.save();
  ctx.translate(Math.round(x), Math.round(y));
  ctx.scale(scale * 2, scale * 2);
  const box = (x, y, w, h, color) => { ctx.fillStyle = color; ctx.fillRect(x, y, w, h); };
  const stroke = Math.floor(phase * 4) % 8;
  const reach = stroke < 4 ? stroke : 7 - stroke;
  if (activity === 'thinking') {
    // Little sparkles of an idea.
    const k = Math.floor(phase * 3) % 3;
    box(6 + k * 2, -26 - k * 2, 1, 3, '#ffd76a'); box(5 + k * 2, -25 - k * 2, 3, 1, '#ffd76a');
  } else if (activity === 'editing') {
    // A welding spark from the glove.
    box(4 + reach, -9, 6, 2, '#8d97b5');
    if (stroke >= 3 && stroke <= 6) {
      box(10 + stroke, -10 + stroke, 1, 1, '#ffffff');
      box(11 + stroke, -8 + stroke, 1, 1, '#5ee6ff');
      box(9 + stroke, -6 + stroke, 1, 1, '#ffd76a');
    }
  } else if (activity === 'reading') {
    // A glowing data pad.
    box(-5, -11, 11, 8, '#1d1f3a'); box(-4, -10, 9, 6, '#5ee6ff');
    box(-3, -9, 5, 1, '#ffffff'); box(-3, -7, 7, 1, '#c9f6ff'); box(-3, -5, 4, 1, '#c9f6ff');
  } else if (activity === 'searching') {
    // A scanner beam.
    box(-4 + reach * 2, -16, 4, 2, '#1d1f3a'); box(-3 + reach * 2, -15, 2, 1, '#7ef0c2');
    ctx.fillStyle = 'rgba(126,240,194,.25)';
    ctx.beginPath(); ctx.moveTo(-2 + reach * 2, -14); ctx.lineTo(-8 + reach * 2, 0); ctx.lineTo(4 + reach * 2, 0); ctx.fill();
  } else if (activity === 'running' || activity === 'talking' || activity === 'mcp') {
    const k = Math.floor(phase * 4) % 4;
    if (k < 2) box(9, -14 - k * 2, 2, 2, activity === 'running' ? '#ff8fc8' : '#5ee6ff');
  }
  ctx.restore();
}

// Moving parts of the station, drawn on the same 8-pixels-a-tile grid as the hull.
const T = 8;
const W = COLS * T;
const [, holoX, holoY, holoW] = FITTINGS.find(([kind]) => kind === 'holo');
const [, reactorX, reactorY] = FURNITURE.find(([kind]) => kind === 'reactor');
const bridge = ZONES.find((z) => z.id === 'bridge').rect;

export function drawDeckDetails(ctx, t, chartTime, bellAt) {
  ctx.save();
  ctx.scale(4, 4);
  const box = (x, y, w, h, color) => { ctx.fillStyle = color; ctx.fillRect(x, y, w, h); };

  // Stars twinkle one at a time.
  for (let i = 0; i < STARS.length; i += 3) {
    const [x, y, k] = STARS[i];
    const p = (t * 0.7 + i * 0.37) % 4;
    if (p < 0.35) box(x, y, 1, 1, '#0d1230');
    else if (p > 3.6 && k < 3) { box(x - 1, y, 3, 1, 'rgba(255,255,255,.7)'); box(x, y - 1, 1, 3, 'rgba(255,255,255,.7)'); }
  }
  // Now and then a shooting star crosses the sky.
  const shot = t % 23;
  if (shot < 1.2) {
    const sx = 60 + ((Math.floor(t / 23) * 97) % 300) + shot * 70, sy = 6 + shot * 18;
    for (let i = 0; i < 10; i++) box(Math.round(sx - i * 3), Math.round(sy - i * 0.8), 2, 1, `rgba(255,255,255,${(1 - i / 10).toFixed(2)})`);
  }
  // A little shuttle drifts past every minute or so.
  const lap = (t % 70) / 70;
  if (lap < 0.6) {
    const px = Math.round(-20 + lap / 0.6 * (W + 40)), py = 44 + Math.round(Math.sin(t) * 1);
    box(px, py, 10, 3, '#e6ebf7'); box(px + 10, py + 1, 2, 1, '#e6ebf7'); box(px + 3, py - 1, 4, 1, '#8d97b5');
    box(px + 7, py + 1, 1, 1, '#5ee6ff'); box(px + 4, py + 1, 1, 1, '#5ee6ff');
    box(px - 2 - (Math.floor(t * 10) % 2), py + 1, 2, 1, '#ff9a5c');
  }

  // Beacon on top of the antenna tower: a slow red blink.
  const mx = MAST[0] * T + 4, blink = (t % 2) < 0.25;
  box(mx - 1, 0, 3, 2, blink ? '#ff5d7a' : '#7a2a3c');
  if (blink) { box(mx - 3, 0, 7, 1, 'rgba(255,93,122,.35)'); box(mx, -1, 1, 4, 'rgba(255,93,122,.35)'); }
  // Navigation lights at both ends of the hull.
  if ((t + 1) % 3 < 0.3) box(2 * T - 12, 8 * T, 2, 2, '#ff5d7a');
  if ((t + 2) % 3 < 0.3) box(53 * T + 9, 8 * T + 2, 2, 2, '#7ef0c2');
  // The engine breathes a soft pink flame.
  const flame = 3 + Math.floor((t * 12) % 3);
  box(2 * T - 12 - flame, 9 * T + 10, flame, 3 * T - 20, 'rgba(255,143,200,.55)');
  box(2 * T - 14 - flame, 9 * T + 13, flame, 3 * T - 26, 'rgba(255,240,250,.6)');

  // The hologram planet turns while the crew think; a moon orbits it.
  const hx = holoX * T + holoW * T / 2, hy = (holoY + 1) * T - 13;
  ctx.fillStyle = 'rgba(94,230,255,.55)';
  ctx.beginPath(); ctx.arc(hx, hy, 4, 0, Math.PI * 2); ctx.fill();
  const spin = Math.floor(chartTime * 3) % 8;
  box(hx - 3 + spin % 6, hy - 1, 2, 1, 'rgba(255,255,255,.8)');
  ctx.strokeStyle = 'rgba(169,139,255,.7)'; ctx.lineWidth = 0.5;
  ctx.beginPath(); ctx.ellipse(hx, hy, 9, 3, 0, 0, Math.PI * 2); ctx.stroke();
  const a = chartTime * 1.3;
  box(Math.round(hx + Math.cos(a) * 9) - 1, Math.round(hy + Math.sin(a) * 3) - 1, 2, 2, '#ff8fc8');

  // The reactor glows in a slow pulse.
  const pulse = 0.18 + 0.12 * Math.sin(t * 2.4);
  ctx.fillStyle = `rgba(255,143,200,${pulse.toFixed(3)})`;
  ctx.beginPath(); ctx.arc((reactorX + 1) * T, (reactorY + 1) * T - 8, 13, 0, Math.PI * 2); ctx.fill();
  // Grow lights in the garden.
  const [gx, gy, gw] = HOLD.rect;
  ctx.fillStyle = `rgba(255,143,200,${(0.06 + 0.03 * Math.sin(t)).toFixed(3)})`;
  ctx.fillRect(gx * T, gy * T + 5, gw * T, 3 * T - 11);

  // The bridge alarm spins when someone calls for you.
  const elapsed = t - bellAt;
  const ax = (bridge[0] + bridge[2] - 1) * T + 2, ay = bridge[1] * T + 3;
  box(ax - 2, ay, 6, 2, '#555f80');
  const on = elapsed < 1.8 && Math.floor(elapsed * 6) % 2 === 0;
  box(ax - 1, ay + 2, 4, 3, on ? '#ff5d7a' : '#7a2a3c');
  if (on) {
    ctx.fillStyle = 'rgba(255,93,122,.12)';
    ctx.fillRect(bridge[0] * T, bridge[1] * T + 2, bridge[2] * T, bridge[3] * T - 2);
  }
  ctx.restore();
}
