import { buildJourney, DEFAULT_OPTIONS, type Journey, type Options, type Phase, type Step } from './net/journey';
import { defaultTopology, type NetNode, type NodeKind } from './net/topology';
import { applyStatic, detectLang, fmtNum, getLang, setLang, t, type I18nKey } from './i18n';

setLang(detectLang(), false);
applyStatic();

const $ = <T extends HTMLElement = HTMLElement>(sel: string): T => {
  const el = document.querySelector<T>(sel);
  if (!el) throw new Error(`missing ${sel}`);
  return el;
};
const esc = (s: string): string =>
  s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);
const store = {
  get: (k: string): string | null => {
    try {
      return localStorage.getItem(k);
    } catch {
      return null;
    }
  },
  set: (k: string, v: string): void => {
    try {
      localStorage.setItem(k, v);
    } catch {
      /* not persisted */
    }
  },
};
const NS = 'http://www.w3.org/2000/svg';

const topo = defaultTopology();
const LABELS_FR: Record<string, string> = {
  laptop: 'Ton ordinateur',
  wifi: 'Wi-Fi maison',
  home: 'Box (NAT)',
  proxy: 'Proxy d’entreprise',
  isp: 'Routeur du FAI',
  resolver: 'Résolveur DNS du FAI',
  root: 'Serveur racine',
  tld: 'Serveur TLD .com',
  auth: 'Serveur de noms example.com',
  ix1: 'Routeur backbone A',
  ix2: 'Routeur backbone B',
  edge: 'Bordure du datacenter',
  fw: 'Pare-feu',
  lb: 'Répartiteur de charge',
  web1: 'Serveur web 1',
  web2: 'Serveur web 2',
};
const label = (n: NetNode): string => (getLang() === 'fr' ? (LABELS_FR[n.id] ?? n.label) : n.label);
const nodeById = new Map(topo.nodes.map((n) => [n.id, n]));

let opts: Options = { ...DEFAULT_OPTIONS };
let journey: Journey | null = null;
let index = -1;
let playing = false;
let speed = 1;
let visits = 0;
let anim = 0;
let advanceTimer = 0;
let scenarioId: string | null = 'cold';

// ---------- map ----------
const ICONS: Record<NodeKind, string> = {
  client: '<rect x="-9" y="-6" width="18" height="11" rx="1.5"/><path d="M-11 7h22"/>',
  router: '<circle r="7"/><path d="M-4 0h8M0 -4v8M2 -2l2 2-2 2M-2 -2l-2 2 2 2"/>',
  switch: '<path d="M-8 2a11 11 0 0 1 16 0M-5 5a6 6 0 0 1 10 0"/><circle cy="8" r="1"/>',
  dns: '<rect x="-8" y="-7" width="16" height="14" rx="2"/><path d="M-4 -2h8M-4 2h5"/>',
  firewall: '<rect x="-9" y="-7" width="18" height="14"/><path d="M-9 0h18M-3 -7v7M3 0v7"/>',
  proxy: '<path d="M-8 -5h12l4 5-4 5h-12z"/>',
  lb: '<circle cx="-6" r="2.5"/><circle cx="6" cy="-6" r="2.5"/><circle cx="6" cy="6" r="2.5"/><path d="M-3.5 0l7 -5M-3.5 0l7 5"/>',
  server: '<rect x="-7" y="-8" width="14" height="7" rx="1"/><rect x="-7" y="1" width="14" height="7" rx="1"/>',
};

const svg = $('#map') as unknown as SVGSVGElement;
const el = <K extends keyof SVGElementTagNameMap>(
  tag: K,
  attrs: Record<string, string | number> = {},
): SVGElementTagNameMap[K] => {
  const e = document.createElementNS(NS, tag);
  for (const [k, v] of Object.entries(attrs)) e.setAttribute(k, String(v));
  return e;
};

function drawMap(): void {
  svg.textContent = '';
  const links = el('g');
  for (const lk of topo.links) {
    const a = nodeById.get(lk.a)!;
    const b = nodeById.get(lk.b)!;
    const g = el('g', { 'data-link': lk.id });
    const cut = opts.cut.includes(lk.id);
    g.append(el('line', { x1: a.x, y1: a.y, x2: b.x, y2: b.y, class: `lk${cut ? ' cut' : ''}` }));
    const hit = el('line', {
      x1: a.x,
      y1: a.y,
      x2: b.x,
      y2: b.y,
      class: 'lk-hit',
      tabindex: 0,
      role: 'button',
      'aria-label': `${label(a)} – ${label(b)}${cut ? `, ${t('link.cut')}` : ''}`,
    });
    g.append(hit);
    // Label at 40% of the link, nudged perpendicular to it, to stay clear of node labels.
    const len = Math.hypot(b.x - a.x, b.y - a.y) || 1;
    const nx = -(b.y - a.y) / len;
    const ny = (b.x - a.x) / len;
    const ms = el('text', {
      x: a.x + (b.x - a.x) * 0.42 + nx * 9,
      y: a.y + (b.y - a.y) * 0.42 + ny * 9 + 3,
      class: 'lk-ms',
      'text-anchor': 'middle',
    });
    ms.textContent = `${fmtNum(lk.ms * opts.latencyScale, lk.ms * opts.latencyScale < 1 ? 1 : 0)} ms`;
    g.append(ms);
    links.append(g);
  }
  const nodes = el('g');
  for (const n of topo.nodes) {
    const g = el('g', {
      class: `nd${n.id === 'proxy' && !opts.proxy ? ' off' : ''}`,
      'data-node': n.id,
      transform: `translate(${n.x},${n.y})`,
    });
    g.append(el('circle', { r: 20, class: 'body' }));
    const ico = el('g', { class: 'ico' });
    ico.innerHTML = ICONS[n.kind];
    g.append(ico);
    const tl = el('text', { y: 36, 'text-anchor': 'middle' });
    tl.textContent = label(n);
    const ip = el('text', { y: 48, 'text-anchor': 'middle', class: 'ip' });
    ip.textContent = n.ip;
    const title = el('title');
    title.textContent = `${label(n)} · ${t(`node.${n.kind}` as I18nKey)} · ${n.ip}`;
    g.append(tl, ip, title);
    nodes.append(g);
  }
  svg.append(links, nodes, el('g', { id: 'overlay' }));
}

function highlight(step: Step | null): void {
  svg.querySelectorAll('.lk.on').forEach((x) => x.setAttribute('class', x.getAttribute('class')!.replace(/ on( \w+)?/, '')));
  svg.querySelectorAll('.nd.active').forEach((x) => x.classList.remove('active'));
  if (!step) return;
  for (let i = 1; i < step.path.length; i++) {
    const id = topo.links.find(
      (l) => (l.a === step.path[i - 1] && l.b === step.path[i]) || (l.b === step.path[i - 1] && l.a === step.path[i]),
    )?.id;
    const line = id && svg.querySelector(`[data-link="${id}"] .lk`);
    if (line) line.setAttribute('class', `${line.getAttribute('class')} on ${step.phase}`);
  }
  for (const id of [step.from, step.to]) svg.querySelector(`[data-node="${id}"]`)?.classList.add('active');
}

/** Animates the packet along its hops; calls done when it arrives (or is lost/blocked). */
function animate(step: Step, done: () => void): void {
  cancelAnimationFrame(anim);
  const overlay = svg.querySelector('#overlay')!;
  overlay.textContent = '';
  const pts = step.path.map((id) => nodeById.get(id)!);
  if (pts.length < 2) {
    advanceTimer = window.setTimeout(done, 500 / speed);
    return;
  }
  const seg = pts.slice(1).map((p, i) => Math.hypot(p.x - pts[i]!.x, p.y - pts[i]!.y));
  const total = seg.reduce((a, b) => a + b, 0);
  const dot = el('circle', { r: 8, class: `pk ${step.phase}` });
  overlay.append(dot);
  const ms = Math.min(2600, Math.max(700, 300 + step.dur * 18)) / speed;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const t0 = performance.now();
  const frame = (now: number): void => {
    const f = reduced ? 1 : Math.min(1, (now - t0) / ms);
    let d = f * total;
    let i = 0;
    while (i < seg.length - 1 && d > seg[i]!) d -= seg[i++]!;
    const a = pts[i]!;
    const b = pts[i + 1]!;
    const k = seg[i] ? d / seg[i]! : 1;
    dot.setAttribute('cx', String(a.x + (b.x - a.x) * k));
    dot.setAttribute('cy', String(a.y + (b.y - a.y) * k));
    if (f < 1) anim = requestAnimationFrame(frame);
    else {
      if (step.lostAt !== null || step.blockedAt) {
        const end = pts[pts.length - 1]!;
        const x = el('g', { transform: `translate(${end.x + (step.blockedAt ? -26 : 0)},${end.y - 26})` });
        x.innerHTML = '<path class="xmark" d="M-7 -7L7 7M7 -7L-7 7"/>';
        overlay.append(x);
      }
      done();
    }
  };
  anim = requestAnimationFrame(frame);
}

// ---------- step UI ----------
function stepText(s: Step): string {
  return t(`k.${s.kind}` as I18nKey, s.vars);
}

function showStep(i: number, animateIt = true): void {
  if (!journey) return;
  clearTimeout(advanceTimer);
  index = Math.max(-1, Math.min(journey.steps.length - 1, i));
  const step = index >= 0 ? journey.steps[index]! : null;
  highlight(step);
  $('#counter').textContent = step ? t('step.of', { n: index + 1, total: journey.steps.length }) : '';
  const box = $('#explain');
  if (!step) {
    box.innerHTML = `<p>${esc(t('step.none'))}</p>`;
    svg.querySelector('#overlay')!.textContent = '';
  } else {
    const route = step.path.map((id) => label(nodeById.get(id)!)).join(' → ');
    const warn = step.lostAt !== null ? t('step.lost') : step.blockedAt ? t('step.blocked') : '';
    const attempt = Number(step.vars.attempt) > 1 ? ` · ${t('step.attempt', { n: Number(step.vars.attempt) })}` : '';
    box.innerHTML = `<span class="phase ${step.phase}">${esc(t(`phase.${step.phase}` as I18nKey))}</span><span class="route">${esc(route)}${esc(attempt)}</span>
      <p>${esc(stepText(step))}</p>${warn ? `<p class="warn">${esc(warn)}</p>` : ''}${index === journey.steps.length - 1 ? `<p class="${journey.ok ? '' : 'warn'}">${esc(resultText())}</p>` : ''}`;
  }
  renderInspector(step);
  renderWaterfall();
  $<HTMLButtonElement>('#btn-prev').disabled = index <= 0;
  $<HTMLButtonElement>('#btn-next').disabled = index >= journey.steps.length - 1;
  if (step && animateIt)
    animate(step, () => {
      if (playing)
        advanceTimer = window.setTimeout(
          () => (index < journey!.steps.length - 1 ? showStep(index + 1) : setPlaying(false)),
          350 / speed,
        );
    });
  else if (step) {
    svg.querySelector('#overlay')!.textContent = '';
  }
}

function resultText(): string {
  if (!journey) return '';
  if (journey.error === 'blocked') return t('res.blocked');
  if (journey.error === 'unreachable') return t('res.unreachable');
  return journey.server ? t('res.ok', { server: label(nodeById.get(journey.server)!) }) : '';
}

function renderInspector(step: Step | null): void {
  const box = $('#inspector');
  if (!step) {
    box.innerHTML = `<p class="empty">${esc(t('step.none'))}</p>`;
    return;
  }
  const rows = step.layers
    .map(
      (l) =>
        `<tr><th colspan="2">${esc(l.name)}</th></tr>${l.fields.map(([k, v]) => `<tr><td>${esc(k)}</td><td>${esc(v)}</td></tr>`).join('')}`,
    )
    .join('');
  box.innerHTML = `<table>${rows}<tr><th colspan="2">${esc(t('insp.path'))}</th></tr><tr><td colspan="2">${esc(step.path.map((id) => nodeById.get(id)!.ip.split(' / ')[0]).join(' → '))}</td></tr></table>
    <p class="hint">${esc(t('insp.time', { t: fmtNum(step.t0, 1), d: fmtNum(step.dur, 1) }))}</p>`;
}

function renderWaterfall(): void {
  const box = $('#waterfall');
  if (!journey) {
    box.innerHTML = `<p class="empty">${esc(t('step.none'))}</p>`;
    return;
  }
  const total = Math.max(1, journey.total);
  const now = index >= 0 ? journey.steps[index]!.t0 + journey.steps[index]!.dur : 0;
  const order: Phase[] = ['dns', 'proxy', 'tcp', 'tls', 'http'];
  const rows = order
    .filter((p) => journey!.phases[p])
    .map((p) => {
      const [a, b] = journey!.phases[p]!;
      const shown = Math.max(0, Math.min(b, now) - a);
      return `<div class="wf-row"><span>${esc(t(`wf.${p}` as I18nKey))}</span><span class="wf-track"><span class="wf-bar" style="left:${(a / total) * 100}%;width:${Math.max(0.6, (shown / total) * 100)}%;background:var(--${p})"></span></span><span>${fmtNum(b - a, 0)} ms</span></div>`;
    })
    .join('');
  const done = index === journey.steps.length - 1;
  box.innerHTML =
    rows +
    (done
      ? `<p class="wf-total ${journey.ok ? '' : 'bad'}">${esc(t(journey.ok ? 'wf.total' : 'wf.failed', { t: fmtNum(journey.total, 0) }))}</p>`
      : '');
}

// ---------- journey lifecycle ----------
function parseUrl(): void {
  const raw = $<HTMLInputElement>('#url').value.trim();
  try {
    const u = new URL(/^\w+:\/\//.test(raw) ? raw : `https://${raw}`);
    opts.https = u.protocol === 'https:';
    opts.host = u.hostname.slice(0, 60) || DEFAULT_OPTIONS.host;
    opts.path = (u.pathname + u.search).slice(0, 80) || '/';
  } catch {
    opts.host = DEFAULT_OPTIONS.host;
  }
  $<HTMLInputElement>('#o-https').checked = opts.https;
  syncLock();
}

function syncLock(): void {
  $('#lock').textContent = opts.https ? '🔒' : '⚠️';
}

function load(autoplay = true): void {
  journey = buildJourney(topo, { ...opts, visit: visits });
  visits++;
  drawMap();
  showStep(autoplay ? 0 : -1, autoplay);
  if (autoplay) setPlaying(true);
}

function setPlaying(on: boolean): void {
  playing = on;
  $('#btn-play').setAttribute('aria-pressed', String(on));
  $('#play-label').textContent = t(on ? 'ctl.pause' : 'ctl.play');
  if (on && journey && index >= journey.steps.length - 1) showStep(0);
  else if (on && journey && index >= 0) showStep(index + 1);
  else if (on && journey) showStep(0);
  else clearTimeout(advanceTimer);
}

// ---------- scenarios & options ----------
const SCENARIOS: { id: string; key: I18nKey; set: Partial<Options>; url?: string }[] = [
  {
    id: 'cold',
    key: 'sc.cold',
    set: { dnsCached: false, loss: 0, latencyScale: 1, proxy: false, cut: [], firewallBlocksHttp: true },
    url: 'https://shop.example.com/cart',
  },
  {
    id: 'warm',
    key: 'sc.warm',
    set: { dnsCached: true, loss: 0, latencyScale: 1, proxy: false, cut: [] },
    url: 'https://shop.example.com/cart',
  },
  {
    id: 'http',
    key: 'sc.http',
    set: { dnsCached: true, loss: 0, latencyScale: 1, proxy: false, cut: [], firewallBlocksHttp: true },
    url: 'http://shop.example.com/cart',
  },
  {
    id: 'wifi',
    key: 'sc.wifi',
    set: { dnsCached: false, loss: 0.25, latencyScale: 1, proxy: false, cut: [], seed: 5 },
    url: 'https://shop.example.com/cart',
  },
  {
    id: 'cut',
    key: 'sc.cut',
    set: { dnsCached: true, loss: 0, latencyScale: 1, proxy: false, cut: ['ix1-edge'] },
    url: 'https://shop.example.com/cart',
  },
  {
    id: 'far',
    key: 'sc.far',
    set: { dnsCached: false, loss: 0, latencyScale: 6, proxy: false, cut: [] },
    url: 'https://shop.example.com/cart',
  },
  {
    id: 'proxy',
    key: 'sc.proxy',
    set: { dnsCached: true, loss: 0, latencyScale: 1, proxy: true, cut: [] },
    url: 'https://shop.example.com/cart',
  },
];

function renderScenarios(): void {
  $('#scenarios').innerHTML = SCENARIOS.map(
    (s) => `<button data-sc="${s.id}" aria-pressed="${s.id === scenarioId}">${esc(t(s.key))}</button>`,
  ).join('');
}

function syncOptions(): void {
  $<HTMLInputElement>('#o-https').checked = opts.https;
  $<HTMLInputElement>('#o-dns').checked = opts.dnsCached;
  $<HTMLInputElement>('#o-proxy').checked = opts.proxy;
  $<HTMLInputElement>('#o-fw').checked = opts.firewallBlocksHttp;
  $<HTMLInputElement>('#o-loss').value = String(Math.round(opts.loss * 100));
  $('#o-loss-out').textContent = `${Math.round(opts.loss * 100)}%`;
  $<HTMLInputElement>('#o-dist').value = String(opts.latencyScale);
  $('#o-dist-out').textContent = `×${opts.latencyScale}`;
  $<HTMLSelectElement>('#o-lb').value = opts.lb;
  syncLock();
}

$('#scenarios').addEventListener('click', (e) => {
  const b = (e.target as HTMLElement).closest<HTMLElement>('[data-sc]');
  const sc = SCENARIOS.find((s) => s.id === b?.dataset.sc);
  if (!sc) return;
  scenarioId = sc.id;
  if (sc.url) $<HTMLInputElement>('#url').value = sc.url;
  parseUrl();
  opts = { ...opts, ...sc.set };
  syncOptions();
  renderScenarios();
  load();
});

const optionChanged = (): void => {
  scenarioId = null;
  renderScenarios();
  syncOptions();
  load(false);
};
$('#o-https').addEventListener('change', (e) => {
  opts.https = (e.target as HTMLInputElement).checked;
  const u = $<HTMLInputElement>('#url');
  u.value = u.value.replace(/^https?:\/\//, opts.https ? 'https://' : 'http://');
  optionChanged();
});
$('#o-dns').addEventListener('change', (e) => {
  opts.dnsCached = (e.target as HTMLInputElement).checked;
  optionChanged();
});
$('#o-proxy').addEventListener('change', (e) => {
  opts.proxy = (e.target as HTMLInputElement).checked;
  optionChanged();
});
$('#o-fw').addEventListener('change', (e) => {
  opts.firewallBlocksHttp = (e.target as HTMLInputElement).checked;
  optionChanged();
});
$('#o-loss').addEventListener('input', (e) => {
  opts.loss = Number((e.target as HTMLInputElement).value) / 100;
  optionChanged();
});
$('#o-dist').addEventListener('input', (e) => {
  opts.latencyScale = Number((e.target as HTMLInputElement).value);
  optionChanged();
});
$('#o-lb').addEventListener('change', (e) => {
  opts.lb = (e.target as HTMLSelectElement).value === 'least-conn' ? 'least-conn' : 'round-robin';
  optionChanged();
});

// Cut or restore links by clicking (or Enter on) them.
function toggleLink(id: string): void {
  const lk = topo.links.find((l) => l.id === id);
  if (!lk) return;
  const name = `${label(nodeById.get(lk.a)!)} – ${label(nodeById.get(lk.b)!)}`;
  if (opts.cut.includes(id)) {
    opts.cut = opts.cut.filter((x) => x !== id);
    toast(t('toast.restored', { link: name }));
  } else {
    opts.cut = [...opts.cut, id];
    toast(t('toast.cut', { link: name }));
  }
  optionChanged();
}
svg.addEventListener('click', (e) => {
  const g = (e.target as Element).closest<SVGGElement>('[data-link]');
  if (g) toggleLink(g.dataset.link!);
});
svg.addEventListener('keydown', (e) => {
  const g = (e.target as Element).closest<SVGGElement>('[data-link]');
  if (g && (e.key === 'Enter' || e.key === ' ')) {
    e.preventDefault();
    toggleLink(g.dataset.link!);
  }
});

// ---------- controls ----------
$('#url-form').addEventListener('submit', (e) => {
  e.preventDefault();
  parseUrl();
  scenarioId = null;
  renderScenarios();
  load();
});
$('#btn-play').addEventListener('click', () => {
  if (!journey) load();
  else setPlaying(!playing);
});
$('#btn-next').addEventListener('click', () => {
  setPlaying(false);
  showStep(index + 1);
});
$('#btn-prev').addEventListener('click', () => {
  setPlaying(false);
  showStep(index - 1);
});
$('#btn-restart').addEventListener('click', () => {
  setPlaying(false);
  showStep(0);
});
document.querySelectorAll<HTMLButtonElement>('.speed [data-speed]').forEach((b) =>
  b.addEventListener('click', () => {
    speed = Number(b.dataset.speed);
    document.querySelectorAll('.speed [data-speed]').forEach((x) => x.setAttribute('aria-checked', String(x === b)));
  }),
);
document.addEventListener('keydown', (e) => {
  if (['INPUT', 'SELECT', 'TEXTAREA'].includes((e.target as HTMLElement).tagName)) return;
  if (e.key === 'ArrowRight') $('#btn-next').click();
  else if (e.key === 'ArrowLeft') $('#btn-prev').click();
  else if (e.key === ' ' && !(e.target as Element).closest('button,[role=button]')) {
    e.preventDefault();
    $('#btn-play').click();
  }
});

function applyTheme(theme: string): void {
  document.documentElement.dataset.theme = theme;
  store.set('netvision:theme', theme);
}
$('#btn-theme').addEventListener('click', () => applyTheme(document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark'));
function updateLangButton(): void {
  $('#btn-lang').textContent = getLang() === 'fr' ? 'EN' : 'FR';
}
$('#btn-lang').addEventListener('click', () => {
  setLang(getLang() === 'fr' ? 'en' : 'fr');
  applyStatic();
  updateLangButton();
  renderScenarios();
  drawMap();
  showStep(index, false);
  $('#play-label').textContent = t(playing ? 'ctl.pause' : 'ctl.play');
  const u = new URL(location.href);
  if (getLang() === 'fr') u.searchParams.set('lang', 'fr');
  else u.searchParams.delete('lang');
  history.replaceState(null, '', u.toString());
});

let toastTimer = 0;
function toast(msg: string): void {
  const e = $('#toast');
  e.textContent = msg;
  e.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = window.setTimeout(() => e.classList.remove('show'), 2600);
}

// ---------- start ----------
applyTheme(store.get('netvision:theme') ?? (matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'));
updateLangButton();
renderScenarios();
syncOptions();
parseUrl();
load(false);
if (!store.get('netvision:onboarded')) {
  $('#onboard').hidden = false;
  $('#onboard-ok').addEventListener('click', () => {
    $('#onboard').hidden = true;
    $('#onboard-ok').blur();
    store.set('netvision:onboarded', '1');
    load();
  });
}
(window as unknown as { __netvision: unknown }).__netvision = {
  get journey() {
    return journey;
  },
  get index() {
    return index;
  },
};
