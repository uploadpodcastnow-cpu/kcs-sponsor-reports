(async () => {
const res = await fetch('data.json', { cache: 'no-cache' });
const D = await res.json();
document.title = `${D.sponsor} Sponsor Report`;
document.getElementById('title').textContent = `${D.sponsor} × ${D.show}`;
const lg = document.getElementById('logo'); lg.alt = D.sponsor; lg.hidden = false;
const M = D.months;
// Optional per-sponsor settings in data.json (defaults keep the original wording and sections)
const SOCWHERE = D.socialPage || 'Kirk’s personal page';
const HASNL = D.newsletter !== false;
const esc = s => String(s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
// 'an' before a short name read with a vowel sound (ADF, AiG, NRA), 'a' otherwise (CHM, BCE)
const AN = n => (/^[A-Z]{2,}$/.test(n) ? /^[AEFHILMNORSX]/.test(n) : /^[aeiou]/i.test(n)) ? 'an' : 'a';
const SN = `${AN(D.shortName)} ${esc(D.shortName)}`;
const f = v => (v === null || v === undefined) ? '—' : Math.round(v).toLocaleString('en-US');
const MON = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
const MONL = ['January','February','March','April','May','June','July','August','September','October','November','December'];
const ymd = s => s.split('-').map(Number);
const dt = s => { const [y,m,d] = ymd(s); return `${MON[m-1]} ${d}, ${y}`; };
const mLong = k => { const [y,m] = ymd(k); return `${MONL[m-1]} ${y}`; };
const mShort = k => { const [y,m] = ymd(k); return `${MON[m-1]} ’${String(y).slice(2)}`; };
const sum = (a, g) => a.reduce((t, x) => t + (g(x) || 0), 0);

function stats(ms) {
  const eps = ms.flatMap(m => m.episodes), soc = ms.flatMap(m => m.social), nl = ms.flatMap(m => m.newsletter);
  const yt = sum(eps, e => e.yt), fb = sum(eps, e => e.fb), au = sum(eps, e => e.audio);
  const sv = sum(soc, p => p.views), sc = sum(soc, p => p.clicks), nc = sum(nl, n => n.clicks);
  return { eps, soc, nl, yt, fb, au, ep: yt + fb + au, sv, total: yt + fb + au + sv, sc, nc, clicks: sc + nc,
    front: sum(eps, e => e.front), mid: sum(eps, e => e.mid) };
}
const chg = (cur, prev, label) => {
  if (prev === null) return '';
  if (!prev) return `<p class="chg">No ${label} the previous month</p>`;
  const p = (cur - prev) / prev * 100, up = p >= 0;
  return `<p class="chg ${up ? 'up' : 'down'}"><b>${up ? '▲' : '▼'} ${up ? '+' : ''}${p.toFixed(1)}%</b> vs ${PREV}</p>`;
};
let PREV = '';

function view(keys, opts) {
  const ms = M.filter(m => keys.includes(m.key));
  const s = stats(ms);
  const single = keys.length === 1;
  const idx = single ? M.findIndex(m => m.key === keys[0]) : -1;
  const ps = single && idx > 0 ? stats([M[idx - 1]]) : null;
  PREV = ps ? mLong(M[idx - 1].key) : '';
  const name = single ? mLong(keys[0]) : opts.label;
  const span = single ? '' : ` (${mLong(keys[0]).replace(' 2026','')}–${mLong(keys[keys.length-1])})`;
  let lede = `${single ? 'In' : 'Across'} ${esc(name)}${span}, ${esc(D.sponsor)}${/s$/i.test(D.sponsor) ? '’' : '’s'} placements earned <b>${f(s.total)}</b> views and downloads`;
  if (ps && ps.total) { const p = (s.total - ps.total) / ps.total * 100; lede += `, <b>${p >= 0 ? 'up' : 'down'} ${Math.abs(p).toFixed(1)}%</b> from ${esc(PREV)}`; }
  lede += '.';
  const nR = s.soc.filter(p => p.kind === 'Reel').length, nS = s.soc.length - nR;
  const socNote = s.soc.length ? [nR ? `${nR} Reel${nR === 1 ? '' : 's'}` : '', nS ? `${nS} Stor${nS === 1 ? 'y' : 'ies'}` : ''].filter(Boolean).join(', ') : `Reels and Stories on ${esc(D.socialPage || 'Kirk’s page')}`;
  const c = (lbl, v, note, cv, pv, what, noneMsg) => `<div class="card"><p class="lbl">${lbl}</p><p class="big">${f(v)}</p><p class="note">${note}</p>${ps ? (noneMsg && !cv ? `<p class="chg">${noneMsg}</p>` : chg(cv, pv, what)) : ''}</div>`;

  const epRows = s.eps.map(e => {
    const ao = e.read === 'Audio-only spot';
    const slot = ao ? 'Mid-roll (audio only)' : ['Early roll', 'Mid-roll'].filter((x, i) => e.read.includes(i ? 'Mid' : 'Front')).join(' + ');
    return `<tr><td class="d">${dt(e.date)}</td><td class="ttl">${esc(e.title)}<span class="sm">${e.ep && e.ep !== '0' ? `Ep. ${esc(e.ep)} · ` : ''}${slot}</span></td><td class="num">${f(e.yt)}</td><td class="num">${f(e.fb)}</td><td class="num">${f(e.audio)}</td><td class="num b">${f(e.total)}</td><td class="num">${f(e.front)}</td><td class="num">${f(e.mid)}</td></tr>`;
  });
  const epBody = single ? epRows.join('') : ms.map(m => `<tr class="mh"><td colspan="8">${mLong(m.key)}</td></tr>` + m.episodes.map(e => epRows[s.eps.indexOf(e)]).join('')).join('');

  const socRows = s.soc.map(p => `<tr><td class="d">${dt(p.date)}</td><td><span class="k">${p.kind}</span> ${esc(p.title)}</td><td>${esc(p.platform)}</td><td class="num">${f(p.views)}</td><td class="num">${f(p.interactions)}</td><td class="num">${f(p.clicks)}</td></tr>`).join('');
  const nlRows = s.nl.map(n => `<tr><td class="d">${dt(n.date)}</td><td>${esc(n.title)}</td><td class="num">${f(n.delivered)}</td><td class="num">${f(n.opens)}</td><td class="num">${(n.openRate * 100).toFixed(1)}%</td><td class="num">${f(n.clicks)}</td><td class="num">${f(n.uniqueClicks)}</td></tr>`).join('');
  const nd = sum(s.nl, n => n.delivered), no = sum(s.nl, n => n.opens);

  const platE = [['YouTube', s.yt], ['Facebook', s.fb], ['Podcast apps (audio)', s.au]];
  const pl = {}; s.soc.forEach(p => pl[p.platform] = (pl[p.platform] || 0) + p.views);
  const platS = ['Facebook', 'Instagram', 'Facebook + Instagram (crossposted)'].filter(k => k in pl).map(k => [k, pl[k]]);
  const bars = (arr, tot) => arr.sort((a, b) => b[1] - a[1]).map(([k, v]) => `<div class="bar"><span>${k}</span><span class="track"><span class="fill" style="width:${tot ? v / tot * 100 : 0}%;display:block"></span></span><span class="num">${f(v)}</span><span class="pct">${tot ? (v / tot * 100).toFixed(1) : '0.0'}%</span></div>`).join('');

  return `<div class="view">
  <p class="vtitle">${esc(name)}</p>
  <p class="lede">${lede}</p>
  <section class="keep"><h2>Overview</h2><p class="sub">${single ? `Everything from the month’s sponsored placements.${ps ? ` The percent shows how much each number went up or down compared with ${esc(PREV)}.` : ''}` : 'Totals for every month in this range.'}</p>
  <div class="stats">
    ${c('Total views + downloads', s.total, 'Episodes and sponsored social posts', s.total, ps && ps.total, 'views')}
    ${c('Episode views + downloads', s.ep, `${s.eps.length} sponsored episode${s.eps.length === 1 ? '' : 's'}`, s.ep, ps && ps.ep, 'episode views')}
    ${c('Sponsored social views', s.sv, socNote, s.sv, ps && ps.sv, 'sponsored social posts', 'No sponsored posts this month')}
    ${c(`Link clicks to ${esc(D.shortName)}`, s.clicks, HASNL ? `${f(s.sc)} from social, ${f(s.nc)} from newsletter` : 'From sponsored social posts', s.clicks, ps && ps.clicks, 'link clicks')}
  </div></section>

  ${single ? `<section class="keep noprint-trend"><div class="box"><h2>Views over time</h2><p class="sub">Every month of 2026 so far. Click a month to open it.</p>
    <div class="togs" role="group" aria-label="Series"><button class="tog" type="button" data-s="total" aria-pressed="true">Total</button><button class="tog" type="button" data-s="ep" aria-pressed="false">Episodes</button><button class="tog" type="button" data-s="sv" aria-pressed="false">Social</button></div>
    <div class="fig"><svg role="img" aria-label="Views by month"></svg></div></div></section>` : ''}

  <section class="keep"><h2>Views by platform</h2><p class="sub">Where the audience saw ${esc(D.shortName)}${/s$/i.test(D.shortName) ? '’' : '’s'} placements${single ? ` in ${esc(name)}` : ''}, and each platform’s share.</p>
  <div class="plat">
    <div class="pbox"><h3>Episodes</h3><p class="tot"><b>${f(s.ep)}</b> views and downloads</p>${s.ep ? bars(platE, s.ep) : '<p class="empty">No sponsored episodes.</p>'}</div>
    <div class="pbox"><h3>Sponsored social</h3><p class="tot"><b>${f(s.sv)}</b> views</p>${s.sv ? bars(platS, s.sv) : '<p class="empty">No sponsored social posts this month.</p>'}</div>
  </div></section>

  <section><h2>Sponsored episodes</h2><p class="sub">Every episode carrying ${SN} read${single ? ` in ${esc(name)}` : ''}, by platform, with estimated viewers at each read.</p>
  <div class="tw"><table><thead><tr><th>Date</th><th>Episode</th><th class="num">YouTube</th><th class="num">Facebook</th><th class="num">Audio</th><th class="num">Total</th><th class="num">Est. viewers, early roll</th><th class="num">Est. viewers, mid-roll</th></tr></thead>
  <tbody>${epBody}</tbody>
  <tfoot><tr class="tot"><td colspan="2">${s.eps.length} episode${s.eps.length === 1 ? '' : 's'}</td><td class="num">${f(s.yt)}</td><td class="num">${f(s.fb)}</td><td class="num">${f(s.au)}</td><td class="num">${f(s.ep)}</td><td class="num">${f(s.front)}</td><td class="num">${f(s.mid)}</td></tr></tfoot></table></div>
  <p class="note">— means the read did not run on that platform or in that slot (audio-only spots run in the podcast feed only).</p></section>

  <section><h2>Sponsored social</h2><p class="sub">Each sponsored Reel and Story on ${esc(SOCWHERE)}.</p>
  ${s.soc.length ? `<div class="tw"><table><thead><tr><th>Date</th><th>Post</th><th>Platform</th><th class="num">Views</th><th class="num">Interactions</th><th class="num">Link clicks</th></tr></thead><tbody>${socRows}</tbody>
  <tfoot><tr class="tot"><td colspan="3">${s.soc.length} post${s.soc.length === 1 ? '' : 's'}</td><td class="num">${f(s.sv)}</td><td class="num">${f(sum(s.soc, p => p.interactions))}</td><td class="num">${f(s.sc)}</td></tr></tfoot></table></div>
  <p class="note">— means the platform does not report that metric for the post (Instagram does not report link clicks on Reels).</p>` : '<p class="empty">No sponsored social posts this month.</p>'}</section>

  ${HASNL ? `<section><h2>Newsletter</h2><p class="sub">Kirk Cameron Newsletter sends with ${SN} placement.</p>
  ${s.nl.length ? `<div class="tw"><table><thead><tr><th>Date</th><th>Newsletter</th><th class="num">Delivered</th><th class="num">Unique opens</th><th class="num">Open rate</th><th class="num">${esc(D.shortName)} link clicks</th><th class="num">Unique ${esc(D.shortName)} clicks</th></tr></thead><tbody>${nlRows}</tbody>
  ${s.nl.length > 1 ? `<tfoot><tr class="tot"><td colspan="2">${s.nl.length} sends</td><td class="num">${f(nd)}</td><td class="num">${f(no)}</td><td class="num">${(no / nd * 100).toFixed(1)}%</td><td class="num">${f(s.nc)}</td><td class="num">${f(sum(s.nl, n => n.uniqueClicks))}</td></tr></tfoot>` : ''}</table></div>` : '<p class="empty">No newsletter was sent this month.</p>'}</section>` : ''}
  </div>`;
}

const keysAll = M.map(m => m.key);
const RANGES = [['last3', 'the last 3 months', 'Last 3 months', keysAll.slice(-3)], ['last6', 'the last 6 months', 'Last 6 months', keysAll.slice(-6)], ['all2026', 'all of 2026', 'All of 2026', keysAll]];
const mc = document.getElementById('monthChips'), rc = document.getElementById('rangeChips'), V = document.getElementById('views');
mc.innerHTML = keysAll.map(k => `<button class="chip" type="button" data-k="${k}" aria-pressed="false">${MON[ymd(k)[1] - 1]}</button>`).join('');
rc.innerHTML = RANGES.map(r => `<button class="chip" type="button" data-r="${r[0]}" aria-pressed="false">${r[2]}</button>`).join('');
const [fy, fm] = ymd(keysAll[0]);
document.getElementById('range').textContent = `${MONL[fm - 1]} 1, ${fy} – ${dt(D.dataThrough).replace(/^(\w+)/, m => MONL[MON.indexOf(m)])}`;
document.getElementById('fdate').textContent = `Report date: ${dt(D.reportDate)}`;

let series = 'total', ro = null;
function drawChart(cur) {
  const svg = V.querySelector('.fig svg'); if (!svg) return;
  const pts = M.map(m => { const s = stats([m]); return { k: m.key, v: s[series] }; });
  const draw = () => {
    const W = svg.clientWidth, H = svg.clientHeight; if (W < 50 || H < 100) return; const L = W < 520 ? 44 : 58, R = 18, T = 26, B = 34;
    const max = Math.max(...pts.map(p => p.v)) || 1, step = Math.pow(10, Math.floor(Math.log10(max))), top = Math.ceil(max / step) * step;
    const x = i => L + (W - L - R) * (pts.length === 1 ? 0.5 : i / (pts.length - 1)), y = v => T + (H - T - B) * (1 - v / top);
    const ticks = [0, .25, .5, .75, 1].map(t => top * t);
    const fmt = v => v >= 1e6 ? (v / 1e6) + 'M' : v >= 1e3 ? (v / 1e3) + 'k' : v;
    let g = ticks.map(t => `<line x1="${L}" x2="${W - R}" y1="${y(t)}" y2="${y(t)}" stroke="#E7E4DC"/><text x="${L - 8}" y="${y(t) + 4}" text-anchor="end" font-size="11" fill="#6B6B66">${fmt(t)}</text>`).join('');
    const line = pts.map((p, i) => `${i ? 'L' : 'M'}${x(i)},${y(p.v)}`).join('');
    g += `<path d="${line}L${x(pts.length - 1)},${y(0)}L${x(0)},${y(0)}Z" fill="#7D8261" fill-opacity=".08"/><path d="${line}" fill="none" stroke="#7D8261" stroke-width="2.5"/>`;
    g += pts.map((p, i) => { const on = p.k === cur; return `<g class="pt" data-k="${p.k}" tabindex="0" role="button" aria-label="${mLong(p.k)}: ${f(p.v)}"><rect x="${x(i) - 18}" y="${T}" width="36" height="${H - T - B + 20}" fill="transparent"/><circle cx="${x(i)}" cy="${y(p.v)}" r="${on ? 7 : 4.5}" fill="${on ? '#7D8261' : '#fff'}" stroke="#7D8261" stroke-width="2"/>${(W >= 520 || on || i % 2 === 0) ? `<text x="${x(i)}" y="${H - 10}" text-anchor="${i === pts.length - 1 ? 'end' : i === 0 ? 'start' : 'middle'}" font-size="11" fill="${on ? '#1C1C1A' : '#6B6B66'}" font-weight="${on ? 700 : 400}">${mShort(p.k)}</text>` : ''}${on ? `<text x="${x(i)}" y="${y(p.v) - 13}" text-anchor="${i === pts.length - 1 ? 'end' : i === 0 ? 'start' : 'middle'}" font-size="12" font-weight="700" fill="#1C1C1A">${f(p.v)}</text>` : ''}</g>`; }).join('');
    svg.innerHTML = g;
  };
  if (ro) ro.disconnect(); ro = new ResizeObserver(draw); ro.observe(svg); draw();
}

function show(id) {
  const r = RANGES.find(x => x[0] === id);
  const k = r ? null : (keysAll.includes(id) ? id : keysAll[keysAll.length - 1]);
  V.innerHTML = r ? view(r[3], { label: r[1] }) : view([k], {});
  mc.querySelectorAll('.chip').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.k === k)));
  rc.querySelectorAll('.chip').forEach(b => b.setAttribute('aria-pressed', String(r && b.dataset.r === r[0])));
  if (k) {
    drawChart(k);
    V.querySelectorAll('.tog').forEach(t => { t.setAttribute('aria-pressed', String(t.dataset.s === series)); t.onclick = () => { series = t.dataset.s; V.querySelectorAll('.tog').forEach(u => u.setAttribute('aria-pressed', String(u === t))); drawChart(k); }; });
  }
  const h = '#' + (k || r[0]); if (location.hash !== h) history.replaceState(null, '', h);
}
V.addEventListener('click', e => { const p = e.target.closest('.pt'); if (p) show(p.dataset.k); });
V.addEventListener('keydown', e => { const p = e.target.closest('.pt'); if (p && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); show(p.dataset.k); } });
mc.addEventListener('click', e => { const b = e.target.closest('.chip'); if (b) show(b.dataset.k); });
rc.addEventListener('click', e => { const b = e.target.closest('.chip'); if (b) show(b.dataset.r); });
window.addEventListener('hashchange', () => show(location.hash.slice(1)));

const hint = document.getElementById('hint');
const doPrint = () => { hint.hidden = false; try { window.print(); } catch (e) {} };
document.getElementById('printOne').addEventListener('click', doPrint);
document.getElementById('printAll').addEventListener('click', () => {
  const cur = location.hash.slice(1);
  V.innerHTML = keysAll.map(k => view([k], {})).join('');
  document.body.classList.add('printing-all');
  const done = () => { document.body.classList.remove('printing-all'); show(cur); window.removeEventListener('afterprint', done); };
  window.addEventListener('afterprint', done);
  doPrint();
});
show(location.hash.slice(1));
})().catch(e => { document.getElementById('views').innerHTML = '<p class="lede">This report could not load. Please refresh the page.</p>'; console.error(e); });
