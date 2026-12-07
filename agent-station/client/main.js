import { spaceAudio } from './space-audio.js';
import { Office, sailorTitle, CREW_ACTIVITY, activityLabel, WORLD_W, WORLD_H } from './office.js';
import { ZONES } from './office-map.js';
import { ROOM_STYLE } from './floor.js';

const $ = (sel) => document.querySelector(sel);
const SPRITES = 'assets/sprites/';

function loadImage(src) {
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => { console.warn(`could not load ${src}`); resolve(null); };
    img.src = src;
  });
}

async function loadSprites() {
  const manifest = await (await fetch(SPRITES + 'manifest.json')).json();
  const props = Object.entries(manifest.props);
  const [fx, chars, propImgs] = await Promise.all([
    loadImage(SPRITES + manifest.fx.file),
    Promise.all(manifest.character.list.map((c) => loadImage(SPRITES + c.file))),
    Promise.all(props.map(([, p]) => loadImage(SPRITES + p.file))),
    document.fonts?.load('700 12px "Pretendard Variable"').catch(() => {}),
  ]);
  return { manifest, fx, chars, props: Object.fromEntries(props.map(([name], i) => [name, propImgs[i]])), textures: {} };
}

const sprites = await loadSprites();
const canvas = $('#office');
const stage = $('#stage');
const minimap = $('#minimap');
const office = new Office(canvas, sprites);
const sound = spaceAudio($('#sound-toggle'));
const openedAt = Date.now();
let agents = [];
let clockSkew = 0;
let firstSnapshot = true;

function fitCanvas() {
  const r = stage.getBoundingClientRect();
  office.resize(r.width, r.height, window.devicePixelRatio || 1);
  office.render();
  office.renderMinimap(minimap);
  $('#zoom-level').textContent = `${Math.round(office.cam.zoom * 100)}%`;
}
new ResizeObserver(fitCanvas).observe(stage);
fitCanvas();

// Render loop
let last = performance.now();
let tick = 0;
function frame(now) {
  office.step(Math.min(0.05, (now - last) / 1000));
  last = now;
  office.render();
  updateInteraction(now);
  if (tick++ % 3 === 0) office.renderMinimap(minimap);
  $('#zoom-level').textContent = `${Math.round(office.cam.zoom * 100)}%`;
  requestAnimationFrame(frame);
}

// Mission elapsed time in the header.
setInterval(() => {
  const s = Math.floor((Date.now() - openedAt) / 1000);
  const pad = (n) => String(n).padStart(2, '0');
  $('#mission-clock').textContent = `T+${pad(Math.floor(s / 3600))}:${pad(Math.floor(s / 60) % 60)}:${pad(s % 60)}`;
}, 1000);

let toastTimer;
function toast(text) {
  const el = $('#toast');
  el.textContent = text;
  el.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { el.hidden = true; }, 2600);
}

// Live state from the server. The local server streams server-sent events; the
// shared station on Cloudflare uses a WebSocket that needs the team key first.
const mode = await fetch('api/mode').then((r) => (r.ok ? r.json() : {})).then((m) => m.mode || 'local', () => 'local');
const cloud = mode === 'cloud';
office.showOwner = cloud;
document.body.classList.toggle('cloud', cloud);

function online(on, label) {
  $('#conn').classList.toggle('off', !on);
  $('#conn-label').textContent = label;
}

function apply(state) {
  const before = new Map(agents.map((a) => [a.id, a]));
  agents = state.agents;
  clockSkew = Date.now() - state.now;
  if (!firstSnapshot) {
    const arrived = agents.filter((a) => !before.has(a.id) && a.kind !== 'subagent');
    const calling = agents.filter((a) => a.activity === 'waiting' && before.get(a.id) && before.get(a.id).activity !== 'waiting');
    if (arrived.length) { toast(`🧑‍🚀 ${sailorTitle(arrived[0])} 탑승!${arrived.length > 1 ? ` 외 ${arrived.length - 1}명` : ''}`); sound.effect('arrive'); }
    else if (calling.length) { toast(`🚨 ${sailorTitle(calling[0])}: 관제 호출`); sound.effect('call'); }
  }
  firstSnapshot = false;
  office.update(agents);
  renderRoster();
  renderDetail();
  renderStats();
  if ($('#mission').open) renderMission();
  if ($('#control-log').open) renderLog();
  $('#empty').hidden = agents.length > 0;
}

function connectLocal() {
  const es = new EventSource('api/events');
  es.onopen = () => online(true, '실시간 교신 중');
  es.onerror = () => online(false, '재연결 중…');
  es.onmessage = (e) => apply(JSON.parse(e.data));
}

const KEY_ITEM = 'agent-station-key';
const storedKey = () => { try { return localStorage.getItem(KEY_ITEM) || ''; } catch { return ''; } };
const storeKey = (k) => { try { k ? localStorage.setItem(KEY_ITEM, k) : localStorage.removeItem(KEY_ITEM); } catch {} };

function askKey(wrong) {
  return new Promise((resolve) => {
    const d = $('#key-dialog');
    $('#key-note').textContent = wrong ? '키가 맞지 않아요. 팀에 확인해 주세요.' : '';
    $('#team-key').value = '';
    d.onclose = () => resolve($('#team-key').value.trim());
    d.showModal();
  });
}

async function connectCloud(wrong = false) {
  let key = wrong ? '' : storedKey();
  if (!key) {
    online(false, '팀 키 필요');
    key = await askKey(wrong);
    if (!key) return connectCloud();
  }
  const ws = new WebSocket(new URL('api/live', location.href.replace(/^http/, 'ws')));
  let ping;
  ws.onopen = () => {
    ws.send(JSON.stringify({ type: 'auth', key }));
    ping = setInterval(() => ws.send('ping'), 30_000);
  };
  ws.onmessage = (e) => {
    if (e.data === 'pong') return;
    storeKey(key);
    online(true, '실시간 교신 중');
    apply(JSON.parse(e.data));
  };
  ws.onclose = (e) => {
    clearInterval(ping);
    if (e.code === 4001) { storeKey(''); return connectCloud(true); }
    online(false, '재연결 중…');
    setTimeout(() => connectCloud(), 2000);
  };
}

if (cloud) {
  $('#open-settings').hidden = true;
  $('#empty h2').textContent = '지금 공유 중인 사람이 없어요';
  $('#empty p').innerHTML = '내 컴퓨터에서 <code>npm run client</code>를 실행하고 이름, 정거장 주소, 팀 키를 설정하면 우주비행사가 들어옵니다.';
  connectCloud();
} else {
  connectLocal();
}
setInterval(() => { renderRoster(); renderDetail(); }, 1000);

// ---- Moving around the station -----------------------------------------------

function local(e) {
  const r = canvas.getBoundingClientRect();
  return { x: e.clientX - r.left, y: e.clientY - r.top };
}

let drag = null;
const pointers = new Map(); // for pinch zoom on touch screens
canvas.addEventListener('pointerdown', (e) => {
  canvas.setPointerCapture(e.pointerId);
  pointers.set(e.pointerId, local(e));
  drag = { ...local(e), moved: false };
});
canvas.addEventListener('pointermove', (e) => {
  const p = local(e);
  if (pointers.size === 2 && pointers.has(e.pointerId)) {
    const [a, b] = [...pointers.values()];
    const before = Math.hypot(a.x - b.x, a.y - b.y);
    pointers.set(e.pointerId, p);
    const [c, d] = [...pointers.values()];
    const after = Math.hypot(c.x - d.x, c.y - d.y);
    if (before > 0) office.zoomAt(after / before, (c.x + d.x) / 2, (c.y + d.y) / 2);
    if (drag) drag.moved = true;
    return;
  }
  if (drag && (drag.moved || Math.hypot(p.x - drag.x, p.y - drag.y) > 4)) {
    office.panBy(drag.x - p.x, drag.y - p.y);
    drag = { ...p, moved: true };
    canvas.classList.add('dragging');
    $('#tooltip').hidden = true;
    return;
  }
  if (pointers.has(e.pointerId)) pointers.set(e.pointerId, p);
  hover(e, p);
});
const endPointer = (e) => {
  pointers.delete(e.pointerId);
  if (drag && !drag.moved && e.type === 'pointerup') {
    const w = office.toWorld(...Object.values(local(e)));
    const c = office.hit(w.x, w.y);
    select(c?.id || null);
    // A click on a deck sends the commander there; on furniture, they use it.
    if (!c) { stopSteering(); office.captainTo(w.x, w.y); }
  }
  if (!pointers.size) drag = null;
  canvas.classList.remove('dragging');
};
canvas.addEventListener('pointerup', endPointer);
canvas.addEventListener('pointercancel', endPointer);
canvas.addEventListener('pointerleave', () => { office.hover = null; $('#tooltip').hidden = true; });

canvas.addEventListener('wheel', (e) => {
  e.preventDefault();
  const p = local(e);
  const scale = e.deltaMode === 1 ? 16 : 1; // lines -> pixels
  if (e.ctrlKey || e.metaKey) office.zoomAt(Math.exp(-e.deltaY * scale * 0.01), p.x, p.y);
  else office.panBy(e.deltaX * scale, e.deltaY * scale);
}, { passive: false });

const captainKeys = new Map(Object.entries({
  ArrowLeft: 'left', KeyA: 'left', ArrowRight: 'right', KeyD: 'right',
  ArrowUp: 'up', KeyW: 'up', ArrowDown: 'down', KeyS: 'down',
}));
const heldKeys = new Set();
function stopSteering() {
  heldKeys.clear();
  office.captainDirection = null;
}
window.addEventListener('blur', stopSteering);
document.addEventListener('visibilitychange', stopSteering);
document.addEventListener('focusin', (e) => {
  if (e.target.closest('dialog, input, textarea, [contenteditable="true"]')) stopSteering();
});
window.addEventListener('keyup', (e) => {
  heldKeys.delete(e.code);
  office.captainDirection = captainKeys.get([...heldKeys].at(-1));
});

// ---- Docking minigame ----------------------------------------------------------

const nearButton = $('#near-action');
const dockGame = $('#dock-game');
let dockStart = 0, docks = 0, attempts = 0;
const dockPosition = (now) => 50 - 50 * Math.cos((now - dockStart) / (320 - docks * 40));
function updateInteraction(now) {
  const target = office.nearbyAction();
  nearButton.hidden = !target;
  const text = target ? 'Space · ' + target.label : '';
  if (nearButton.textContent !== text) nearButton.textContent = text;
  if (dockGame.open && docks < 3) $('#dock-track i').style.left = dockPosition(now) + '%';
}
function startDocking() {
  docks = attempts = 0;
  dockStart = performance.now();
  $('#dock-track i').style.left = '0%';
  $('#dock-score').textContent = '도킹 0 / 3';
  $('#dock-now').textContent = '도킹!';
  dockGame.showModal();
  $('#dock-now').focus();
}
$('#dock-now').onclick = () => {
  if (docks === 3) return startDocking();
  const pos = parseFloat($('#dock-track i').style.left);
  const hit = pos >= 40 && pos <= 60;
  attempts++;
  if (hit) docks++;
  sound.effect(docks === 3 ? 'win' : hit ? 'ok' : 'miss');
  $('#dock-score').textContent = docks === 3 ? `🎉 도킹 완료! ${attempts}번 만에 세 번 정렬했어요.` :
    `${hit ? '✅ 정확히 맞물렸어요.' : '💫 살짝 빗나갔어요.'} 도킹 ${docks} / 3`;
  if (docks === 3) $('#dock-now').textContent = '한 번 더';
  dockStart = performance.now();
  $('#dock-track i').style.left = '0%';
};

// ---- Mission overview and control log -------------------------------------------

function renderStats() {
  const mains = agents;
  $('#stat-busy').textContent = mains.filter((a) => a.activity !== 'waiting' && a.activity !== 'idle').length;
  $('#stat-wait').textContent = mains.filter((a) => a.activity === 'waiting').length;
  $('#stat-rest').textContent = mains.filter((a) => a.activity === 'idle').length;
}

function renderMission() {
  const mains = agents.filter((a) => a.kind !== 'subagent');
  const claude = mains.filter((a) => a.source === 'claude-code').length;
  $('#mission-summary').textContent = agents.length
    ? `탑승 ${mains.length}명 (Claude Code ${claude} · Codex ${mains.length - claude}) · 보조 탐사선 ${agents.length - mains.length}기`
    : '아직 탑승한 우주비행사가 없어요.';
  $('#mission-grid').innerHTML = ZONES.map((z) => {
    const n = agents.filter((a) => z.activities.includes(a.activity)).length;
    return `<div><span><i style="display:inline-block;width:8px;height:8px;border-radius:50%;margin-right:7px;background:${ROOM_STYLE[z.id][1]}"></i>${esc(z.label)}</span><b>${n}</b></div>`;
  }).join('');
}

function renderLog() {
  const entries = agents.flatMap((a) => (a.history || []).map((h) => ({ ...h, who: sailorTitle(a) })))
    .sort((x, y) => y.t - x.t).slice(0, 80);
  $('#log-list').innerHTML = entries.map((h) => `<li><span class="t">${ago(h.t)}</span><span class="who">${esc(h.who)}</span><span>${esc(h.detail)}</span></li>`).join('')
    || '<li class="muted">아직 교신 기록이 없어요.</li>';
}

function openMission() { renderMission(); sound.effect('open'); $('#mission').showModal(); }
function openLog() { renderLog(); sound.effect('open'); $('#control-log').showModal(); }

function interact() {
  const target = office.nearbyAction();
  if (!target) return;
  stopSteering();
  switch (target.type) {
    case 'sailor':
      select(target.id, false);
      $('#detail .now')?.scrollIntoView({ block: 'nearest' });
      break;
    case 'wake': sound.effect('wake'); office.togglePod(target); break;
    case 'pod': sound.effect('pod'); office.togglePod(target); break;
    case 'alarm': sound.effect('alarm'); office.bellAt = office.t; break;
    case 'reactor': sound.effect('boost'); office.boostAt = office.t; toast('⚡ 리액터 출력 상승!'); break;
    case 'holo': openMission(); break;
    case 'console': openLog(); break;
    case 'dock': sound.effect('open'); startDocking(); break;
  }
}
function dismissActivity() {
  const modal = document.querySelector('dialog[open]');
  if (modal) modal.close();
  else if (office.selected) select(null);
  else if (office.captain.restSpot) office.togglePod();
}
nearButton.onclick = interact;
$('#quick-mission').onclick = openMission;
$('#quick-log').onclick = openLog;
$('#quick-dock').onclick = startDocking;
const quickKeys = { Digit1: $('#quick-mission'), Digit2: $('#quick-log'), Digit3: $('#quick-dock') };
for (const [code, button] of Object.entries(quickKeys)) quickKeys['Numpad' + code.slice(5)] = button;
office.onArrive = (errand) => { if (office.nearbyAction()?.type === errand) interact(); };
requestAnimationFrame(frame);
window.addEventListener('keydown', (e) => {
  if (e.metaKey || e.ctrlKey || e.altKey) return;
  if (e.key === 'Escape' && !e.repeat && !document.querySelector('dialog[open]')) { dismissActivity(); return; }
  if (e.target.closest('input, textarea, dialog, [contenteditable="true"]')) return;
  if (e.code === 'Space' && !e.target.closest('button, a, select') && office.nearbyAction()) {
    e.preventDefault();
    if (!e.repeat) interact();
    return;
  }
  const quick = quickKeys[e.code];
  if (quick) {
    e.preventDefault();
    if (!e.repeat && !quick.hidden) quick.click();
    return;
  }
  if (captainKeys.has(e.code)) {
    e.preventDefault();
    if (!e.repeat) {
      canvas.focus({ preventScroll: true });
      heldKeys.add(e.code);
      office.captainDirection = captainKeys.get(e.code);
      office.steerCaptain(office.captainDirection);
    }
  }
  else if (e.key === '+' || e.key === '=') office.zoomAt(1.2);
  else if (e.key === '-') office.zoomAt(1 / 1.2);
  else if (e.key === '0') office.fit();
});

$('#zoom-in').onclick = () => office.zoomAt(1.25);
$('#zoom-out').onclick = () => office.zoomAt(1 / 1.25);
$('#zoom-fit').onclick = () => office.fit();

// Click or drag on the minimap to jump there.
function jump(e) {
  const r = minimap.getBoundingClientRect();
  office.following = null;
  office.centerOn(((e.clientX - r.left) / r.width) * WORLD_W, ((e.clientY - r.top) / r.height) * WORLD_H, e.type === 'pointerdown');
}
minimap.addEventListener('pointerdown', (e) => { minimap.setPointerCapture(e.pointerId); jump(e); });
minimap.addEventListener('pointermove', (e) => { if (e.buttons) jump(e); });

function hover(e, p) {
  const w = office.toWorld(p.x, p.y);
  const c = office.hit(w.x, w.y);
  office.hover = c?.id || null;
  canvas.classList.toggle('hovering', !!c);
  const tip = $('#tooltip');
  if (!c) { tip.hidden = true; return; }
  const a = c.agent;
  tip.innerHTML = `<b>${esc(sailorTitle(a))}${a.project ? ' · ' + esc(a.project) : ''}</b><span class="act ${esc(a.activity)}">${esc(activityLabel(a.activity))}</span>${esc(a.detail)}`;
  tip.style.left = `${Math.min(p.x + 16, stage.clientWidth - 300)}px`;
  tip.style.top = `${p.y + 16}px`;
  tip.hidden = false;
}

function select(id, follow = true) {
  if (id && office.chars.get(id)?.agent.activity === 'waiting') sound.effect('call');
  office.selected = id;
  if (id && follow) office.follow(id);
  else if (!id) office.following = null;
  renderRoster();
  renderDetail();
}

// ---- Side panel ---------------------------------------------------------------

function esc(s) {
  return String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

function ago(t) {
  const s = Math.max(0, Math.round((Date.now() - clockSkew - t) / 1000));
  if (s < 60) return `${s}초`;
  if (s < 3600) return `${Math.floor(s / 60)}분`;
  return `${Math.floor(s / 3600)}시간`;
}

function sourceBadge(a) {
  return `<span class="badge ${a.source === 'codex' ? 'codex' : ''}">${a.source === 'codex' ? 'Codex' : 'Claude Code'}</span>`;
}

function avatar(a, cls = '') {
  const crew = office.chars.get(a.id);
  if (!crew) return '';
  const { frame, rows, list } = sprites.manifest.character;
  const file = encodeURI(SPRITES + list[crew.sprite].file);
  const row = rows.indexOf('idle_down');
  const costume = crew.costume.map(([x, y, w, h, color]) =>
    `<rect x="${x * 4}" y="${row * frame + y * 4}" width="${w * 4}" height="${h * 4}" fill="${color}"/>`).join('');
  return `<span class="avatar ${cls}" aria-hidden="true">
    <svg viewBox="16 ${row * frame} 96 96"><image href="${esc(file)}" width="${frame * 4}" height="${frame * rows.length}" style="image-rendering:pixelated"/>${costume}</svg>
  </span>`;
}

let rosterMarkup;
function renderRoster() {
  // Busy agents first, then the ones waiting on you, then idle; newest first within each.
  const rank = (a) => (a.activity === 'idle' ? 2 : a.activity === 'waiting' ? 1 : 0);
  const mains = agents.filter((a) => a.kind !== 'subagent').sort((a, b) => rank(a) - rank(b) || b.lastEventAt - a.lastEventAt);
  $('#count').textContent = mains.length ? mains.length : '';
  // In a shared station, each person's agents sit under that person's name.
  const people = new Map();
  for (const a of mains) {
    if (!people.has(a.userId)) people.set(a.userId, { name: a.userName, agents: [] });
    people.get(a.userId).agents.push(a);
  }
  const grouped = cloud || people.size > 1;
  const items = [];
  for (const p of [...people.values()].sort((x, y) => x.name.localeCompare(y.name))) {
    if (grouped) items.push(`<li class="person"><span>${esc(p.name)}</span><span class="n">${p.agents.length}</span></li>`);
    const addCrew = (a, depth) => {
      items.push(rosterItem(a, depth));
      for (const child of agents.filter((x) => x.parentId === a.id)) addCrew(child, depth + 1);
    };
    for (const a of p.agents) addCrew(a, 0);
  }
  const next = items.join('') || '<li class="empty">탑승한 우주비행사가 없어요.</li>';
  if (next === rosterMarkup) return;
  rosterMarkup = next;
  const focused = document.activeElement?.dataset.id;
  $('#roster').innerHTML = next;
  if (focused) $('#roster').querySelector(`button[data-id="${CSS.escape(focused)}"]`)?.focus({ preventScroll: true });
}

$('#roster').addEventListener('click', (event) => {
  const crew = event.target.closest('button[data-id]');
  if (crew) select(crew.dataset.id);
});

function rosterItem(a, sub) {
  const [name, action] = CREW_ACTIVITY[a.activity] || [a.activity, ''];
  const role = office.chars.get(a.id)?.role.name || '';
  return `<li class="${sub ? 'sub' : ''} ${office.selected === a.id ? 'sel' : ''}"><button type="button" title="${esc(sailorTitle(a))}" data-id="${esc(a.id)}" aria-label="${esc(sailorTitle(a))} · ${esc(a.project || '세션')} · ${esc(activityLabel(a.activity))}">
    ${avatar(a)}
    <span class="who"><span class="name">${'↳ '.repeat(sub)}${esc(sailorTitle(a))}</span>
      <span class="title">${esc(role)} · ${esc(a.project || a.detail)}</span></span>
    <span class="act ${esc(a.activity)}">${esc(name)}<small>${esc(action)}${a.activity === 'waiting' || a.activity === 'idle' ? ` · ${ago(a.since)}` : ''}</small></span></button></li>`;
}

function renderDetail() {
  const el = $('#detail');
  const a = agents.find((x) => x.id === office.selected);
  if (!a) { el.hidden = true; return; }
  el.hidden = false;
  const parent = a.parentId && agents.find((x) => x.id === a.parentId);
  const subs = agents.filter((x) => x.parentId === a.id);
  const scroll = el.dataset.session === a.id ? el.querySelector('ol')?.scrollTop : 0;
  el.dataset.session = a.id;
  el.innerHTML = `
    <div class="top">${avatar(a, 'big')}<div class="id"><h2>${esc(sailorTitle(a))}</h2><div>${sourceBadge(a)} <span class="muted small">${esc(office.chars.get(a.id)?.role.name || '')}</span> ${a.kind === 'subagent' ? `<span class="muted small">보조 탐사선${a.name && a.name !== sailorTitle(a) ? ' · ' + esc(a.name) : ''}</span>` : ''}</div></div>
      <button class="close" title="닫기 (Esc)">×</button></div>
    ${a.title && a.title !== sailorTitle(a) ? `<div class="task">${esc(a.title)}</div>` : ''}
    <div class="now"><div class="label">현재 활동 · ${ago(a.since)}째</div>
      <div class="what act ${esc(a.activity)}">${esc(activityLabel(a.activity))}</div>
      <div class="why">${esc(a.activity === 'waiting' ? ({
        'Done. Waiting for you': '작업을 마치고 다음 지시를 기다리고 있어요.',
        'Interrupted by you': '작업이 중단되어 다음 지시를 기다리고 있어요.',
        'Waiting for you to approve the plan': '계획 승인을 기다리고 있어요.',
        'Asking you a question': '질문에 대한 답을 기다리고 있어요.',
      }[a.detail] || a.detail) : a.detail)}</div>
      ${a.activity === 'waiting' && a.waitNote ? `<p class="call-note">${esc(a.waitNote)}</p>` : ''}</div>
    <dl>
      ${cloud ? `<dt>사람</dt><dd>${esc(a.userName)}</dd>` : ''}
      ${a.project ? `<dt>프로젝트</dt><dd>${esc(a.project)}</dd>` : ''}
      ${a.branch ? `<dt>브랜치</dt><dd>${esc(a.branch)}</dd>` : ''}
      ${a.model ? `<dt>모델</dt><dd>${esc(a.model)}</dd>` : ''}
      ${parent ? `<dt>모선</dt><dd>${esc(sailorTitle(parent))} · ${esc(parent.project)}</dd>` : ''}
      ${subs.length ? `<dt>보조 탐사선</dt><dd>${subs.map((s) => esc(s.name)).join(', ')}</dd>` : ''}
      ${a.cwd ? `<dt>폴더</dt><dd>${esc(a.cwd)}</dd>` : ''}
      <dt>세션</dt><dd>${esc(a.sessionId)}</dd>
      <dt>마지막 교신</dt><dd>${ago(a.lastEventAt)} 전</dd>
    </dl>
    <h3>최근 활동</h3>
    <ol>${(a.history || []).map((h) => `<li><span class="t">${ago(h.t)}</span><span>${esc(h.detail)}</span></li>`).join('')}</ol>`;
  if (scroll) el.querySelector('ol').scrollTop = scroll;
  el.querySelector('.close').onclick = () => select(null);
}

$('#legend').innerHTML = ZONES.filter((z) => z.activities.length)
  .map((z) => `<li><i style="background:${ROOM_STYLE[z.id][1]};box-shadow:0 0 8px ${ROOM_STYLE[z.id][1]}"></i><b>${esc(z.label)}</b><span>${z.activities.map((x) => esc(CREW_ACTIVITY[x]?.[1] || x)).join(', ')}</span></li>`).join('');

// ---- Settings: which agents to watch -------------------------------------------

const dialog = $('#settings');
$('#open-settings').onclick = async () => {
  const { config, types, demo, file } = await (await fetch('api/config')).json();
  $('#agent-list').innerHTML = config.agents.map((a, i) => `
    <div class="agent-row" data-i="${i}" data-type="${esc(a.type)}">
      <input type="checkbox" ${a.enabled ? 'checked' : ''} id="ag-${i}">
      <label for="ag-${i}"><b>${esc(types[a.type] || a.type)}</b></label>
      <input class="path" type="text" value="${esc(a.path)}" spellcheck="false">
    </div>`).join('');
  $('#user-name').value = config.user.name;
  $('#settings-note').textContent = demo ? '데모 모드입니다: 가상의 우주비행사가 보이지만 설정은 그대로 저장돼요.' : `저장 위치: ${file}`;
  dialog.showModal();
};
$('#save-settings').onclick = async (e) => {
  e.preventDefault();
  const rows = [...document.querySelectorAll('.agent-row')];
  const body = {
    agents: rows.map((r) => ({ type: r.dataset.type, enabled: r.querySelector('input[type=checkbox]').checked, path: r.querySelector('.path').value.trim() })),
    user: { name: $('#user-name').value.trim() || undefined },
  };
  const res = await fetch('api/config', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) });
  if (res.ok) dialog.close();
  else $('#settings-note').textContent = (await res.json()).error;
};
