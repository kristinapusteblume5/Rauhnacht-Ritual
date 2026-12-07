/* Mein Rauhnächte Ritual · App-Logik
   Speichert nur Auswahl im Check-in und Häkchen, lokal auf dem Gerät. */
(function () {
  'use strict';
  const C = window.C;
  const $ = (s) => document.querySelector(s);
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const MONTHS = ['Januar', 'Februar', 'März', 'April', 'Mai', 'Juni', 'Juli', 'August', 'September', 'Oktober', 'November', 'Dezember'];
  const MS = ['Jan', 'Feb', 'Mär', 'Apr', 'Mai', 'Jun', 'Jul', 'Aug', 'Sep', 'Okt', 'Nov', 'Dez'];
  const WD = ['Sonntag', 'Montag', 'Dienstag', 'Mittwoch', 'Donnerstag', 'Freitag', 'Samstag'];
  const RAUH_IMG = ['huette', 'winterwald', 'herz', 'tasse', 'kerzen', 'klangschale', 'schneeflocke', 'kraeuterschale', 'schreiben', 'spiegel', 'raeucherbuendel', 'wunschzettel'];

  /* ---------- Speicher ---------- */
  const KEY = 'rauhnaechte-v1';
  const blank = () => ({ checkin: null, done: {}, burned: {}, ready: false, tasks: {}, thanks: false, variant: {} });
  let S = blank();
  try { S = Object.assign(blank(), JSON.parse(localStorage.getItem(KEY) || '{}')); } catch (e) { /* privat-modus */ }
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { /* ignorieren */ } };

  /* ---------- Datum ---------- */
  function today() {
    const p = new URLSearchParams(location.search).get('datum');
    if (p) { try { sessionStorage.setItem('datum', p); } catch (e) {} }
    let d = p;
    if (!d) { try { d = sessionStorage.getItem('datum'); } catch (e) {} }
    if (d && /^\d{4}-\d{2}-\d{2}$/.test(d)) { const [y, m, dd] = d.split('-').map(Number); return new Date(y, m - 1, dd); }
    const n = new Date(); return new Date(n.getFullYear(), n.getMonth(), n.getDate());
  }
  const T = today();
  const Y = T.getMonth() >= 6 ? T.getFullYear() : T.getFullYear() - 1; // Jahr der Sperrnächte
  const D = (m, d, y) => new Date(y == null ? Y : y, m - 1, d);
  const dayDiff = (a, b) => Math.round((b - a) / 86400000);
  function phase() {
    const s1 = D(12, 9), sEnd = D(12, 21), r1 = D(12, 25), end = D(1, 6, Y + 1);
    if (T < s1) return { k: 'vor', days: dayDiff(T, s1), toRauh: dayDiff(T, r1) };
    if (T < sEnd) { const n = T.getDate() - 8; return { k: 'sperr', n, toRauh: dayDiff(T, r1) }; }
    if (T < r1) return { k: 'zwischen', toRauh: dayDiff(T, r1) };
    if (T < end) { const n = T.getMonth() === 11 ? T.getDate() - 24 : T.getDate() + 7; return { k: 'rauh', n }; }
    if (+T === +end) return { k: 'integration' };
    return { k: 'nach' };
  }
  const P = phase();
  const fmt = (d) => WD[d.getDay()] + ', ' + d.getDate() + '. ' + MONTHS[d.getMonth()];
  const fill = (t) => String(t).replace(/\{JAHR\}/g, Y);

  /* ---------- Personalisierung ---------- */
  const ci = () => S.checkin || { intents: [], mood: 'ruhig', start: 'sperr', focus: [] };
  const has = (i) => ci().intents.includes(i);
  const mood = () => ci().mood;
  const suggested = () => (mood() === 'leer' ? 'A' : mood() === 'froh' ? 'B' : null);
  const nightById = (id) => (id[0] === 's' ? C.sperr : C.rauh)[parseInt(id.slice(1), 10) - 1];
  function perspFor(night) {
    // „Wirkt in: 4. Sperrnacht, 4. und 5. Rauhnacht“ auswerten
    const out = [];
    const focus = ci().focus || [];
    C.perspektiven.forEach((p) => {
      if (!focus.includes(p.title)) return;
      const parts = p.wirkt.split(/,\s*/);
      let hit = false;
      parts.forEach((part) => {
        const kind = /Sperrnacht/.test(part) ? 'sperr' : /Rauhnacht/.test(part) ? 'rauh' : null;
        const nums = (part.match(/\d+/g) || []).map(Number);
        if (kind === night.kind && nums.includes(night.n)) hit = true;
      });
      if (hit) out.push(p);
    });
    return out;
  }

  /* ---------- Bausteine ---------- */
  const ico = {
    cal: '<svg aria-hidden="true" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.4"><rect x="4" y="5" width="16" height="15" rx="2"/><path d="M4 10h16M9 3v4M15 3v4"/></svg>',
    back: '<svg aria-hidden="true" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.4"><path d="M15 6l-6 6 6 6"/></svg>',
    chev: '<svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M6 9l6 6 6-6"/></svg>',
    right: '<svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#A4552F" stroke-width="1.5"><path d="M9 6l6 6-6 6"/></svg>',
    check: '<svg aria-hidden="true" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4"><path d="M5 12l5 5 9-10"/></svg>',
    gear: '<svg aria-hidden="true" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#A4552F" stroke-width="1.4" style="flex:none"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/></svg>',
    cam: '<svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><rect x="3" y="6" width="18" height="14" rx="2"/><circle cx="12" cy="13" r="3.5"/><path d="M8 6l1.5-2h5L16 6"/></svg>',
    clock: '<svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" style="flex:none"><circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/></svg>',
    moon: '<svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5z"/></svg>',
    flame: '<svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M12 3c1 3 5 5 5 10a5 5 0 0 1-10 0c0-3 2-4 2-7 1.5 1 2 2 2 3 0-2 0-4 1-6z"/></svg>'
  };
  const NAV = [
    ['#/', 'Heute', '<svg aria-hidden="true" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.4"><path d="M6 20V11a6 6 0 0 1 12 0v9z"/><path d="M3 20h18"/></svg>'],
    ['#/kalender', 'Kalender', ico.cal],
    ['#/buch', 'Buch', '<svg aria-hidden="true" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.4"><path d="M12 6c-2-1.5-5-2-8-2v14c3 0 6 .5 8 2 2-1.5 5-2 8-2V4c-3 0-6 .5-8 2z"/><path d="M12 6v14"/></svg>'],
    ['#/rituale', 'Rituale', ico.flame.replace('width="20" height="20"', 'width="22" height="22"').replace('stroke-width="1.5"', 'stroke-width="1.4"')],
    ['#/wissen', 'Wissen', '<svg aria-hidden="true" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.4"><circle cx="12" cy="12" r="8.5"/><path d="M12 11v6M12 7.5v.5"/></svg>']
  ];
  function nav(active) {
    return '<nav class="tabbar" aria-label="Hauptnavigation">' + NAV.map(([h, l, i]) => `<a href="${h}"${active === h ? ' aria-current="page"' : ''}>${i}<span>${l}</span></a>`).join('') + '</nav>';
  }
  const topbar = (dark) => `<div class="topbar"><a class="iconbtn" href="#/weg" aria-label="Meine Einstellungen ändern" style="color:inherit">${ico.gear.replace('stroke="#A4552F"', 'stroke="currentColor"')}</a><span class="it t">Mein Rauhnächte Ritual</span><a class="iconbtn" href="#/kalender" aria-label="Kalender" style="color:inherit">${ico.cal}</a></div>`;
  const backbar = (href, label, date) => `<div class="topbar"><a class="iconbtn" href="${href}" aria-label="${esc(label)}" style="color:inherit">${ico.back}</a><span class="small" style="opacity:.85">${esc(date || '')}</span><span class="spacer44"></span></div>`;
  const nightLabel = (n) => n.n + '. ' + (n.kind === 'sperr' ? 'Sperrnacht' : 'Rauhnacht');
  function linkFor(l) { const [t, id] = l.split('/'); return t === 'med' ? '#/med/' + id : '#/ritual/' + id; }
  const KEEP_RIT = ['raeuchern', 'wuensche', 'traeume'];
  function exBlock(it, cls) {
    if (it.link && it.link.startsWith('ritual/') && !KEEP_RIT.includes(it.link.split('/')[1])) {
      const r = C.rituale.find((x) => x.id === it.link.split('/')[1]);
      const steps = r && !/Zettel/.test(it.text) ? `<ol class="steps" style="margin-top:6px">${r.steps.map((x) => `<li><span>${esc(x)}</span></li>`).join('')}</ol>` : '';
      return `<div class="ex ${cls || ''}">${it.label ? `<span class="lab">${esc(it.label)}</span>` : ''}<p>${esc(fill(it.text))}</p>${steps}</div>`;
    }
    const more = it.link ? `<a class="more" href="${linkFor(it.link)}">${it.link.startsWith('med') ? 'Zur Meditation' : 'Zum Ritual'}</a>` : '';
    return `<div class="ex ${cls || ''}">${it.label ? `<span class="lab">${esc(it.label)}</span>` : ''}<p>${esc(fill(it.text))}</p>${more}</div>`;
  }
  function qList(items) {
    let k = 0;
    return '<ol class="qs">' + items.map((q) => `<li><span class="no" aria-hidden="true">${++k}</span><span class="tx">${esc(q)}</span></li>`).join('') + '</ol>';
  }
  function optLabel(l) {
    if (/^Ritual/.test(l)) return 'Wenn du magst, als kleines Ritual';
    if (/^Meditation/.test(l)) return 'Wenn du magst, mit einer Meditation';
    return 'Wenn du magst';
  }
  function itemsBlock(items, moreQs, lead) {
    const qs = items.filter((i) => !i.label).map((q) => q.text).concat(moreQs || []);
    const groups = [];
    items.filter((i) => i.label).forEach((e) => {
      const optional = /optional/i.test(e.label) && groups.length;
      if (optional) groups[groups.length - 1].opt.push(e); else groups.push({ main: e, opt: [] });
    });
    const cards = groups.map((g) => {
      const e = g.main;
      const more = e.link ? `<a class="more" href="${linkFor(e.link)}">${e.link.startsWith('med') ? 'Zur Meditation' : 'Zum Ritual'}</a>` : '';
      const opts = g.opt.map((o) => `<div class="opt"><span class="lab">${optLabel(o.label)}</span><p>${esc(fill(o.text))}</p>${o.link ? `<a class="more" href="${linkFor(o.link)}">${o.link.startsWith('med') ? 'Zur Meditation' : 'Zum Ritual'}</a>` : ''}</div>`).join('');
      if (e.link && e.link.startsWith('ritual/') && !KEEP_RIT.includes(e.link.split('/')[1])) return exBlock(e) + (opts ? `<div class="ex">${opts}</div>` : '');
      return `<div class="ex"><span class="lab">${esc(e.label)}</span><p>${esc(fill(e.text))}</p>${more}${opts}</div>`;
    }).join('');
    return (qs.length ? qList(qs) : '') + (lead || '') + cards;
  }

  /* ---------- Startseite ---------- */
  function nightTiles(kind, light) {
    const list = kind === 'sperr' ? C.sperr : C.rauh;
    const cur = P.k === kind ? P.n : 0;
    return `<div class="nights">` + list.map((n) => {
      const done = S.done[n.id], tod = n.n === cur;
      return `<a class="ntile${done ? ' done' : ''}${tod ? ' today' : ''}" href="#/nacht/${n.id}" aria-label="${nightLabel(n)}, ${n.month}${done ? ', erledigt' : ''}${tod ? ', heute' : ''}"><span class="n">${n.n}</span><span class="m">${MS[n.n - 1]}</span></a>`;
    }).join('') + `</div>`;
  }
  function moodLine() {
    if (mood() === 'leer') return '<p class="note">Heute genügt auch wenig.</p>';
    if (mood() === 'voll') return '<p class="note">Bevor du beginnst: drei lange Atemzüge, eine Hand auf dem Bauch.</p>';
    return '';
  }
  function abButtons(href, dark) {
    const s = suggested();
    const a = s === 'A' || (!s && false), b = s === 'B';
    const cA = dark ? 'btn-paper' : 'btn-terra', cB = dark ? 'btn-ghost-light' : 'btn-line';
    return `<div class="ab"><a class="btn ${cA}" href="${href}/A">${a ? '<span class="hint">Vorschlag</span>' : ''}<span>Kleiner Impuls</span><small>A · 5 bis 10 Min</small></a><a class="btn ${cB}" href="${href}/B">${b ? '<span class="hint">Vorschlag</span>' : ''}<span>Intensive Reise</span><small>B · 20 bis 40 Min</small></a></div>`;
  }
  function doneToday(n) {
    const list = n.kind === 'sperr' ? C.sperr : C.rauh;
    const next = list[n.n] || (n.kind === 'sperr' ? C.rauh[0] : null);
    const wish = n.kind === 'rauh' && !S.burned[n.id] ? `<a class="small" href="#/nacht/${n.id}" style="color:var(--peach-l);font-weight:500;padding:4px 0">Hast du deinen Wunschzettel schon verbrannt?</a>` : '';
    const nextTxt = next ? `<p class="note" style="opacity:.85">Morgen: ${nightLabel(next)} · ${esc(next.theme)}</p>` : '<p class="note" style="opacity:.85">Morgen: Integration und Danke</p>';
    return `<span class="donebadge">${ico.check}<span>Heute erledigt</span></span><p class="it q">Schön, dass du dir heute<br>Zeit für dich genommen hast.</p>${wish}${nextTxt}<div class="actions"><a class="btn btn-ghost-light" href="#/nacht/${n.id}">Noch einmal ansehen</a></div>`;
  }
  function home() {
    const c = ci();
    let hero = '', img = 'kerzen';
    const head = `<div class="in">${topbar(true)}<h1 class="it">Schön, dass du da bist.</h1>`;
    if (P.k === 'sperr' && c.start === 'sperr') {
      const n = C.sperr[P.n - 1];
      hero = `${head}<span class="date">${fmt(T)}</span><span class="it num">${String(n.n).padStart(2, '0')}</span><span class="kicker of">von 12 Sperrnächten · Monat ${n.month}</span><span class="it theme">${esc(n.theme)}</span><span class="rule"></span>${S.done[n.id] ? doneToday(n) : moodLine() + '<p class="it q">Wie viel Zeit möchte ich<br>heute investieren?</p>' + abButtons('#/nacht/' + n.id, true)}</div>`;
    } else if (P.k === 'rauh') {
      const n = C.rauh[P.n - 1];
      hero = `${head}<span class="date">${fmt(T)}</span><span class="it num">${String(n.n).padStart(2, '0')}</span><span class="kicker of">von 12 Rauhnächten · Monat ${n.month}</span><span class="it theme">${esc(n.theme)}</span><span class="rule"></span>${S.done[n.id] ? doneToday(n) : moodLine() + '<p class="it q">Wie viel Zeit möchte ich<br>heute investieren?</p>' + abButtons('#/nacht/' + n.id, true)}</div>`;
    } else if (P.k === 'integration') {
      hero = `${head}<span class="date">${fmt(T)}</span><span class="kicker k">Der Abschluss</span><span class="it theme">Integration</span><span class="rule"></span><p class="it q">${esc(C.integration.motto)}</p><div class="actions"><a class="btn btn-paper" href="#/integration">Zur Integration</a><a class="btn btn-ghost-light" href="#/danke">Danke</a></div></div>`;
    } else if (P.k === 'nach') {
      hero = `${head}<span class="kicker k" style="margin-top:6px">Die Reise ist abgeschlossen</span><span class="it theme">Dein Weg beginnt</span><span class="rule"></span><p class="note">Alle Nächte bleiben für dich offen. Schlag dein Buch am 1. März, am 1. Juli und am 1. Dezember wieder auf.</p><div class="actions"><a class="btn btn-paper" href="#/integration">Zur Integration</a><a class="btn btn-ghost-light" href="#/danke">Danke</a></div></div>`;
    } else {
      // vor dem Start, oder Sperrnächte mit anderem Startpunkt
      const toR = P.toRauh;
      const isSperrStart = c.start === 'sperr' && P.k === 'vor';
      const days = isSperrStart ? P.days : toR;
      const what = isSperrStart ? 'bis zur ersten Sperrnacht' : 'bis zur ersten Rauhnacht';
      const lead = c.start === 'tag' ? 'Nimm dir einen Tag für dein ganzes Jahr und bereite in Ruhe deine 13 Wünsche vor.' : c.start === 'rauh' ? 'Bis dahin bereitest du in Ruhe deine 13 Wünsche vor.' : (P.k === 'zwischen' && c.start === 'sperr' ? 'Deine zwölf Sperrnächte liegen hinter dir. Nimm dir diese Tage zum Durchatmen und bereite in Ruhe deine 13 Wünsche vor.' : 'Am 9. Dezember beginnt die erste Sperrnacht. Bis dahin richtest du dein Buch ein und bereitest deine 13 Wünsche vor.');
      const acts = [];
      if (!S.checkin) acts.push('<a class="btn btn-paper" href="#/weg">Wo stehst du gerade?</a>');
      if (c.start === 'tag') acts.push(`<a class="btn ${acts.length ? 'btn-ghost-light' : 'btn-paper'}" href="#/rueckblick">Zum Rückblick-Tag</a>`);
      acts.push(`<a class="btn ${acts.length ? 'btn-ghost-light' : 'btn-paper'}" href="#/wissen">Was sind die Rauhnächte?</a>`);
      acts.push('<a class="btn btn-ghost-light" href="#/wuensche">Die 13 Wünsche vorbereiten</a>');
      hero = `${head}<div class="count" role="text" aria-label="Noch ${days} ${days === 1 ? 'Tag' : 'Tage'} ${what}"><span class="kicker k">Noch</span><span class="cn"><span class="it num">${days}</span><span class="it unit">${days === 1 ? 'Tag' : 'Tage'}</span></span><span class="kicker k">${what}</span></div><span class="rule"></span><p class="note">${lead}</p><div class="actions">${acts.join('')}</div></div>`;
      img = 'huette';
    }
    const showKind = (P.k === 'vor' && c.start === 'sperr') || (P.k === 'sperr' && c.start === 'sperr') ? 'sperr' : 'rauh';
    const doneCount = (showKind === 'sperr' ? C.sperr : C.rauh).filter((n) => S.done[n.id]).length;
    const recos = [];
    if ((P.k === 'rauh' || P.k === 'integration') && has('wuerdigen')) recos.push(['bilder', 'Dein Jahresalbum', 'Mein Jahr in zwölf Bildern', 'bilder']);
    const recoHtml = recos.map(([h, k, t]) => `<a class="rowlink" href="#/${h}" style="background:var(--clay);border-color:var(--clay)"><span class="stack g4" style="flex:1"><span class="kicker" style="color:var(--terra);font-size:11px">${k}</span><span class="it" style="font-size:22px">${t}</span></span>${ico.right}</a>`).join('');
    return `<section class="hero"><img src="img/${img}.jpg" alt="">` + '<div class="veil"></div>' + hero + `</section>
      <div class="pad stack g22" style="padding-top:24px">
        ${recoHtml}
        <section class="band band-sage" style="margin:0 -24px">
          <h2 class="it" style="font-size:28px">Deine zwölf ${showKind === 'sperr' ? 'Sperrnächte' : 'Rauhnächte'}</h2>
          ${nightTiles(showKind)}
          <p class="small light" style="color:#E3E6DC">${doneCount} von 12 erledigt. Alle Nächte sind jederzeit offen, Ausgelassenes holst du einfach nach.</p>
          <a class="btn btn-paper" href="#/kalender" style="min-height:52px">${ico.cal}Zum Kalender</a>
        </section>
        <a class="photo-tile" href="#/rituale"><img src="img/kraeuterschale.jpg" alt=""><span class="shade"></span><span class="kicker">Begleitmaterial</span><span class="it t">Rituale und Meditationen</span></a>
        <a class="rowlink" href="#/weg">${ico.gear}<span class="stack g4" style="flex:1"><span class="tt">Meine Einstellungen ändern</span><span class="ss">Anpassung deines Zeitinvests und deiner Tiefe</span></span>${ico.right}</a>
      </div>`;
  }

  /* ---------- Nacht ---------- */
  function night(id, v) {
    const n = nightById(id);
    if (!n) return notFound();
    const sperr = n.kind === 'sperr';
    const variant = v || S.variant[id] || suggested() || 'B';
    const list = sperr ? C.sperr : C.rauh;
    const prev = list[n.n - 2], next = list[n.n];
    const extras = n.extras.filter((e) => e.label !== 'Abschlussgedanke');
    const closing = n.extras.find((e) => e.label === 'Abschlussgedanke');
    const persp = perspFor(n);
    const isToday = P.k === n.kind && P.n === n.n;
    let h = '';
    if (sperr) {
      h += `<header class="phead phead-sage">${backbar('#/kalender', 'Zurück zum Kalender', isToday ? 'Heute, ' + n.day : n.day)}<div class="ti"><span class="kicker">${nightLabel(n)} · Rückblick auf den ${n.month}</span><h1 class="it">${esc(n.theme)}</h1><p class="sub">${esc(n.question)}</p></div></header>`;
    } else {
      h += `<header class="phead phead-ink">${backbar('#/kalender', 'Zurück zum Kalender', isToday ? 'Heute, ' + n.day : n.day)}<img class="arch" src="img/${RAUH_IMG[n.n - 1]}.jpg" alt=""><div class="ti"><span class="kicker">${nightLabel(n)} · Monat ${n.month}</span><h1 class="it">${esc(n.theme)}</h1><p class="sub" style="color:#ECE3D6">${esc(n.question)}</p></div></header>`;
    }
    h += `<div class="pad stack g22" style="padding-top:26px">`;
    h += `<p class="timenote">${ico.clock}<span>Für die Übungen dieser ${sperr ? 'Sperrnacht' : 'Rauhnacht'} hast du den ganzen Tag Zeit, von 00:01 bis 23:59 Uhr.</span></p>`;
    if (mood() === 'leer') h += `<p class="pill-note">Heute genügt auch wenig.</p>`;
    if (mood() === 'voll') h += `<p class="pill-note">Zum Ankommen: drei lange Atemzüge, eine Hand auf dem Bauch.</p>`;
    h += `<p class="einstieg">${esc(n.einstieg)}</p>`;
    if (n.quote) h += `<blockquote class="quote">${esc(n.quote)}</blockquote>`;
    const s = suggested();
    h += `<div class="seg" role="group" aria-label="Wie viel Zeit möchtest du dir nehmen?"><button type="button" data-v="A" aria-pressed="${variant === 'A'}">${s === 'A' ? '<span class="rec">Vorschlag</span>' : ''}<span style="font-weight:500">A · Kleiner Impuls</span><small>5 bis 10 Minuten</small></button><button type="button" data-v="B" aria-pressed="${variant === 'B'}">${s === 'B' ? '<span class="rec">Vorschlag</span>' : ''}<span style="font-weight:500">B · Intensive Reise</span><small>20 bis 40 Minuten</small></button></div>`;
    const items = n[variant].slice();
    if (variant === 'B' && !sperr && has('manifest') && [1, 9, 11, 12].includes(n.n)) h += exBlock({ label: 'Für dich zuerst', text: 'Bevor du schreibst: die Visualisierung des Wunschlebens, zehn Minuten mit geschlossenen Augen.', link: 'med/wunschleben' }, 'sage');
    const moreQs = variant === 'B' ? persp.flatMap((p) => p.fragen) : [];
    const photoCard = sperr ? `<div class="ex photoex"><div class="row g12"><span class="badge">${ico.cam}</span><span class="lab">Mein Jahr in Bildern</span></div><p>Such dir 2 bis 3 Fotos aus dem ${n.month} heraus, ganz gleich, ob besonders oder alltäglich, schön oder schwer. Sammle sie in einem Album auf deinem Handy, oder druck sie aus und kleb sie in dein Buch.${n.n === 12 ? ' Heute wählst du zusätzlich dein Foto des Jahres.' : ''}</p><a class="more" href="#/bilder">Fragen zur Bildbetrachtung</a></div>` : '';
    h += `<section class="stack g16" aria-label="${variant === 'A' ? 'Kleiner Impuls' : 'Intensive Reise'}">${itemsBlock(items, moreQs, photoCard)}</section>`;
    extras.forEach((e) => { h += exBlock(e, 'dark'); });
    h += `</div>`;
    if (!sperr) {
      const burned = C.rauh.filter((r) => S.burned[r.id]).length;
      const bars = Array.from({ length: 13 }, (_, i) => `<span class="${i < burned ? 'b' : i === 12 ? 'last' : ''}"></span>`).join('');
      const label = n.n === 12 ? 'Zum Abschluss der Nacht: den letzten Zettel bewahren' : 'Zum Abschluss der Nacht: einen Wunschzettel verbrennen';
      const txt = n.n === 12 ? 'Verbrenne heute deinen zwölften Zettel. Der dreizehnte bleibt übrig: Am 6. Januar öffnest du ihn.' : 'Zieh einen deiner Zettel und verbrenne ihn ungelesen in der feuerfesten Schale. Halte kurz inne: Du gibst diesen Wunsch ab.';
      h += `<section class="band band-ink" style="margin-top:26px"><span class="kicker" style="color:var(--peach)">Hauptritual</span><h2 class="it" style="font-size:26px;line-height:1.2">${label}</h2><p class="light" style="font-size:15px;color:#E6D6C3">${txt}</p><div class="wishbar" aria-hidden="true">${bars}</div><p class="small" style="color:#E6D6C3">${burned} von 12 Zetteln verbrannt</p><button type="button" class="toggle terra" data-burn="${n.id}" aria-pressed="${!!S.burned[n.id]}">${S.burned[n.id] ? ico.check + ' Heute verbrannt' : 'Ich habe heute einen Zettel verbrannt'}</button><a href="#/wuensche" class="small" style="color:var(--peach-l);font-weight:500;padding:4px 0">Zur Anleitung der 13 Wünsche</a></section>`;
    }
    if (!sperr) h += `<div class="pad" style="padding-top:26px"><a class="rowlink" href="#/ritual/traeume" style="background:var(--card)"><span class="badge" style="background:var(--sage)">${ico.moon}</span><span class="stack g4" style="flex:1"><span class="kicker" style="color:var(--terra);font-size:11px">Am Morgen</span><span class="tt">Deine Träume aus der Nacht ${n.date}</span><span class="ss">Schreib sie gleich nach dem Aufwachen auf. Sie gehören zum ${n.month} des neuen Jahres.</span></span>${ico.right}</a></div>`;
    if (closing) h += `<section class="closing"><span class="kicker" style="color:var(--terra)">Zum Abschluss</span><p class="it t">${esc(closing.text)}</p></section>`;
    h += `<div class="pad stack g16"><button type="button" class="toggle" data-done="${n.id}" aria-pressed="${!!S.done[n.id]}">${S.done[n.id] ? ico.check + ' Erledigt, im Buch geschrieben' : 'Als erledigt markieren'}</button>`;
    h += `<div class="pager">${prev ? `<a href="#/nacht/${prev.id}"><span class="k">Zurück</span><span class="t">${nightLabel(prev)}</span></a>` : (sperr ? '<span></span>' : `<a href="#/nacht/s12"><span class="k">Zurück</span><span class="t">12. Sperrnacht</span></a>`)}${next ? `<a class="r" href="#/nacht/${next.id}"><span class="k">Weiter</span><span class="t">${nightLabel(next)}</span></a>` : (sperr ? `<a class="r" href="#/nacht/r1"><span class="k">Weiter</span><span class="t">1. Rauhnacht</span></a>` : `<a class="r" href="#/integration"><span class="k">Weiter</span><span class="t">Integration</span></a>`)}</div></div>`;
    return h;
  }

  /* ---------- Kalender ---------- */
  let calSel = null;
  function kindOf(d) {
    const m = d.getMonth() + 1, x = d.getDate();
    if (m === 12 && x >= 9 && x <= 20) return { k: 'sperr', n: x - 8 };
    if (m === 12 && x >= 21 && x <= 24) return { k: 'pause' };
    if (m === 12 && x >= 25) return { k: 'rauh', n: x - 24 };
    if (m === 1 && x <= 5) return { k: 'rauh', n: x + 7 };
    if (m === 1 && x === 6) return { k: 'end' };
    return { k: 'off' };
  }
  function calendar() {
    const start = D(12, 9); const first = new Date(start); first.setDate(first.getDate() - ((first.getDay() + 6) % 7));
    const last = D(1, 6, Y + 1); const end = new Date(last); end.setDate(end.getDate() + (6 - ((end.getDay() + 6) % 7)));
    const days = []; for (let d = new Date(first); d <= end; d.setDate(d.getDate() + 1)) days.push(new Date(d));
    if (!calSel) { const inRange = T >= first && T <= end && kindOf(T).k !== 'off'; calSel = inRange ? T.toDateString() : (ci().start === 'sperr' ? start : D(12, 25)).toDateString(); }
    const cells = days.map((d) => {
      const k = kindOf(d); const id = k.k === 'sperr' ? 's' + k.n : k.k === 'rauh' ? 'r' + k.n : null;
      const done = id && S.done[id]; const tod = +d === +T; const on = d.toDateString() === calSel;
      const tag = k.k === 'sperr' ? MS[k.n - 1] : k.k === 'rauh' ? k.n + '. RN' : k.k === 'end' ? 'Ende' : '';
      const lab = d.getDate() + '. ' + MONTHS[d.getMonth()] + (k.k === 'sperr' ? ', ' + k.n + '. Sperrnacht' : k.k === 'rauh' ? ', ' + k.n + '. Rauhnacht' : k.k === 'end' ? ', Abschluss' : '') + (done ? ', erledigt' : '') + (tod ? ', heute' : '');
      return `<button type="button" class="day ${k.k}${done ? ' done' : ''}${tod ? ' today' : ''}" data-day="${d.toDateString()}" aria-pressed="${on}" aria-label="${lab}" ${k.k === 'off' ? 'disabled' : ''}><span class="d">${d.getDate()}</span><span class="tg">${tag}</span></button>`;
    }).join('');
    const sd = new Date(calSel); const k = kindOf(sd);
    let panel = '';
    const dt = sd.getDate() + '. ' + MONTHS[sd.getMonth()];
    if (k.k === 'sperr') {
      const n = C.sperr[k.n - 1];
      panel = `<div class="card-clay"><span class="kicker" style="color:var(--terra)">${nightLabel(n)} · ${n.date} · Monat ${n.month}</span><h2 class="it" style="font-size:30px;line-height:1.1">${esc(n.theme)}</h2><p class="it" style="font-size:19px">${esc(n.question)}</p><p class="small muted">${S.done[n.id] ? 'Erledigt. Deine Seite dazu steht in deinem Buch.' : 'Zuerst 2 bis 3 Fotos aus dem ' + n.month + ' heraussuchen, dann kurz oder intensiv.'}</p><a class="btn btn-ink" href="#/nacht/${n.id}">${S.done[n.id] ? 'Wieder öffnen' : 'Rückblick beginnen'}</a></div>`;
    } else if (k.k === 'rauh') {
      const n = C.rauh[k.n - 1];
      panel = `<div class="card-dark"><span class="kicker" style="color:var(--peach)">${nightLabel(n)} · ${n.date} · Monat ${n.month}</span><h2 class="it" style="font-size:30px;line-height:1.1">${esc(n.theme)}</h2><p class="it" style="font-size:19px;color:#EFE3D3">${esc(n.question)}</p><p class="small" style="color:#E6D6C3">${S.done[n.id] ? 'Erledigt. Deine Seite dazu steht in deinem Buch.' : 'Am Ende der Nacht verbrennst du einen Wunschzettel.'}</p><a class="btn btn-paper" href="#/nacht/${n.id}">${S.done[n.id] ? 'Wieder öffnen' : 'Zur Nacht'}</a></div>`;
    } else if (k.k === 'pause') {
      panel = `<div class="card-clay"><span class="kicker" style="color:var(--terra)">${dt} · Zwischen den Nächten</span><h2 class="it" style="font-size:30px;line-height:1.1">Zeit zum Durchatmen</h2><p class="small muted">Die Sperrnächte liegen hinter dir, die Rauhnächte beginnen in der Nacht vom 24. auf den 25. Dezember. Nutze diese Tage, um deine 13 Wünsche vorzubereiten.</p><a class="btn btn-ink" href="#/wuensche">Die 13 Wünsche vorbereiten</a></div>`;
    } else if (k.k === 'end') {
      panel = `<div class="card-sage"><span class="kicker" style="color:#F6E3CF">6. Januar · Integration</span><h2 class="it" style="font-size:30px;line-height:1.1">Was du mitnimmst</h2><p class="small" style="color:#ECEEE5">Blättere durch dein Buch, sammle deine Sterne und öffne den letzten Wunschzettel. Danach wartet eine letzte Seite auf dich: Danke.</p><a class="btn btn-paper" href="#/integration">Zum Abschluss</a></div>`;
    }
    const st = ci().start;
    const extra = st === 'tag' ? `<a class="rowlink" href="#/rueckblick"><span class="stack g4" style="flex:1"><span class="tt">Dein Rückblick-Tag</span><span class="ss">Ein Tag deiner Wahl vor dem 25. Dezember</span></span>${ico.right}</a>` : '';
    return `<header class="phead phead-paper">${backbar('#/', 'Zur Startseite', '')}<div class="ti"><span class="kicker">9. Dezember bis 6. Januar</span><h1 class="it">Kalender der Nächte</h1></div></header>
      <div class="pad stack g18">
        <div class="legend"><span><i style="background:var(--sand)"></i>Sperrnächte</span><span><i style="background:var(--ink)"></i>Rauhnächte</span><span><i style="background:transparent;border:1px dashed var(--line2);box-sizing:border-box"></i>Pause</span><span><i style="background:var(--sage)"></i>Abschluss</span><span><span class="ok"></span>Erledigt</span></div>
        <div class="wk">${['MO', 'DI', 'MI', 'DO', 'FR', 'SA', 'SO'].map((w) => `<span class="wd">${w}</span>`).join('')}${cells}</div>
        <p class="small muted">${(() => { const d = [...C.sperr, ...C.rauh].filter((x) => S.done[x.id]).length; return d ? `${d} von 24 Nächten erledigt. ` : ''; })()}Tippe auf einen Tag. Alle Nächte sind jederzeit offen, auch zum Nachholen.</p>
        <div id="calpanel">${panel}</div>
        ${extra}
        <a class="rowlink" href="#/wuensche"><span class="stack g4" style="flex:1"><span class="tt">Die 13 Wünsche</span><span class="ss">Vorbereiten bis zum 24. Dezember</span></span>${ico.right}</a>
      </div>`;
  }

  /* ---------- Wünsche ---------- */
  const RULES = [
    { title: 'Positiv statt gegen etwas', text: 'Schreib, was du dir wünschst, nicht, was weg soll. So richtet sich der Blick auf das, was kommen darf.', before: 'Ich will nicht mehr so gestresst sein.', after: 'Ich habe Zeit für das, was mir wichtig ist.' },
    { title: 'Als wäre es schon da', text: 'Formuliere in der Gegenwart. Das macht den Wunsch zu einem Bild, das du dir vorstellen kannst.', before: 'Irgendwann möchte ich mal umziehen.', after: 'Ich lebe in einer Wohnung voller Licht und Ruhe.' },
    { title: 'Bei dir bleiben', text: 'Wünsche dir nichts, was nur ein anderer Mensch erfüllen kann. Wünsch dir, wie es sich für dich anfühlt.', before: 'Mein Partner soll mehr Zeit für mich haben.', after: 'Ich erlebe Nähe und Leichtigkeit in meiner Beziehung.' },
    { title: 'Das Gefühl dahinter', text: 'Frag dich, wofür du dir etwas wünschst. Oft ist das Gefühl der eigentliche Wunsch.', before: 'Ein neues Auto.', after: 'Ich bin unabhängig und sicher unterwegs.' },
    { title: 'Kurz und klar', text: 'Ein Satz pro Zettel. Wenn du ihn nicht in einem Atemzug sagen kannst, teile ihn in zwei Wünsche.', before: 'Ich wünsche mir, dass es beruflich besser läuft und ich mehr verdiene und auch Zeit für Sport habe.', after: 'Meine Arbeit erfüllt mich und lässt mir Raum für mich.' }
  ];
  const FLOW = [
    ['1', 'Bis 24. Dezember', 'Wünsche aufschreiben', 'Nimm dir einen ruhigen Abend dafür, oder sammle deine Wünsche nach und nach, bis alle dreizehn beisammen sind. Schreib auf jeden Zettel einen Wunsch, ohne zu sortieren, was wichtiger ist.', 'var(--terra)', 'var(--terra-l)'],
    ['2', 'Danach', 'Falten und mischen', 'Falte alle Zettel gleich, sodass du sie nicht mehr unterscheiden kannst. Misch sie und leg sie in deinen Behälter.', 'var(--terra)', 'var(--terra-l)'],
    ['3', 'In jeder Rauhnacht', 'Einen Zettel verbrennen', 'Zieh einen Zettel und verbrenne ihn, ohne ihn zu lesen. Halte kurz inne: Du gibst diesen Wunsch ab.', 'var(--sage)', 'var(--paper)'],
    ['4', '6. Januar', 'Den letzten öffnen', 'Nach zwölf Nächten bleibt ein Zettel übrig. Lies ihn: Um diesen Wunsch kümmerst du dich im neuen Jahr selbst.', 'var(--ink)', 'var(--paper)'],
    ['5', 'Danach', 'Zurückschauen', 'Schreib in dein Buch, wie es dir mit dem Ritual ging und was der letzte Wunsch dir sagen will.', 'var(--ink)', 'var(--paper)']
  ];
  let ruleI = 0;
  function wishes() {
    const r = RULES[ruleI];
    const burned = C.rauh.filter((x) => S.burned[x.id]).length;
    return `<header class="phead phead-paper">${backbar('#/rituale', 'Zurück zu den Ritualen', '')}
      <div class="row g16" style="align-items:flex-end;padding:0 4px"><div class="stack g6" style="flex:1"><span class="kicker">Hauptritual · Vorbereiten bis 24. Dezember</span><h1 class="it">Die 13<br>Wünsche</h1></div><img src="img/wunschzettel.jpg" alt="Gefaltete Wunschzettel in einer Tonschale, daneben Streichhölzer" style="flex:none;width:140px;height:186px;object-fit:cover;object-position:44% 60%;border-radius:70px 70px 18px 18px"></div>
      <p class="light muted" style="font-size:15px;padding:0 4px">Das Hauptritual der Rauhnächte, ein Brauch aus der Rauhnacht-Praxis: Du schreibst 13 Wünsche, verbrennst in jeder Rauhnacht einen davon ungelesen, und um den letzten kümmerst du dich selbst.</p></header>
      <div class="pad stack g22">
        <div class="card"><h2 class="it" style="font-size:24px">Das brauchst du</h2><ul style="margin:0;padding-left:18px;display:flex;flex-direction:column;gap:4px">${['13 gleiche Zettel', 'Einen Stift', 'Einen Behälter zum Sammeln der Wünsche', 'Eine feuerfeste Schale', 'Streichhölzer oder ein Feuerzeug'].map((t) => `<li>${t}</li>`).join('')}</ul></div>
        <section class="rules" aria-label="So formulierst du">
          <div class="row between"><h2 class="it" style="font-size:26px">So formulierst du</h2><span class="small" style="color:#DDE2D4">${ruleI + 1} von ${RULES.length}</span></div>
          ${has('manifest') ? '<p class="small" style="color:#ECEEE5">Weil du das neue Jahr visualisieren möchtest: Nimm dir für diese Tipps besonders Zeit.</p>' : ''}
          <h3 class="it" style="font-size:24px;line-height:1.15">${esc(r.title)}</h3><p style="font-size:15px">${esc(r.text)}</p>
          <div class="ba"><div class="st"><small>Statt</small>${esc(r.before)}</div><div class="li"><small>Lieber</small>${esc(r.after)}</div></div>
          <div class="row between"><button type="button" class="iconbtn" data-rule="-1" aria-label="Vorheriger Tipp" style="color:var(--paper)">${ico.back}</button><span class="dots" aria-hidden="true">${RULES.map((_, k) => `<span class="${k === ruleI ? 'on' : ''}"></span>`).join('')}</span><button type="button" class="iconbtn" data-rule="1" aria-label="Nächster Tipp" style="color:var(--paper);transform:scaleX(-1)">${ico.back}</button></div>
        </section>
        <h2 class="it" style="font-size:30px">Der Ablauf</h2>
        <div class="flow">${FLOW.map(([no, w, t, p, bg, fg]) => `<div class="f" style="background:${bg};color:${fg}"><span class="it no">${no}</span><div class="stack"><span class="w">${w}</span><span class="t">${t}</span><p>${p}</p></div></div>`).join('')}</div>
        <div class="ex"><span class="lab">In dein Buch</span><p>Deine dreizehn Wünsche trägst du auch in die Liste hinten in deinem Buch ein. So kannst du sie später noch einmal anschauen und sehen, was sich erfüllt hat. Dazu passt die Frage: Wie hat es sich angefühlt, sie zu formulieren? Welcher fiel dir leicht, welcher schwer?</p></div>
        <p class="small muted">Verbrenne die Zettel nur in einer feuerfesten Schale und nie unbeaufsichtigt. Ohne Feuer geht es auch: Zettel in einer Schale Wasser auflösen oder im Garten vergraben.</p>
        ${burned ? `<p class="small" style="font-weight:500">${burned} von 12 Zetteln verbrannt.</p>` : ''}
        <button type="button" class="toggle terra" data-ready aria-pressed="${!!S.ready}">${S.ready ? ico.check + ' Vorbereitet, bereit für die erste Rauhnacht' : 'Meine 13 Wünsche sind vorbereitet'}</button>
      </div>`;
  }

  /* ---------- Rituale & Meditationen ---------- */
  let ritTab = 'r', ritOpen = 'raeuchern', medOpen = null;
  function rituals() {
    const R = ['raeuchern', 'traeume'].map((id) => C.rituale.find((r) => r.id === id)).filter(Boolean);
    const rit = R.map((r) => {
      const open = ritOpen === r.id;
      return `<div class="acc" id="r-${r.id}"><button type="button" aria-expanded="${open}" data-acc="${r.id}"><span class="tt">${esc(r.title)}</span>${ico.chev}</button>${open ? `<div class="body"><p class="muted" style="font-size:15px">${esc(r.bedeutung)}</p><div class="stack g4"><span class="kicker" style="color:var(--terra);font-size:11px">Das brauchst du</span><p style="font-size:15px">${esc(r.material)}</p></div><div class="stack g8"><span class="kicker" style="color:var(--terra);font-size:11px">So geht es</span><ol class="steps">${r.steps.map((s) => `<li><span>${esc(s)}</span></li>`).join('')}</ol></div>${r.tipp ? `<div class="ex"><span class="lab">Wenn du dich an nichts erinnerst</span><p>${esc(r.tipp)}</p></div>` : ''}</div>` : ''}</div>`;
    }).join('');
    const colors = ['var(--clay)', 'var(--sage)', 'var(--ink)'];
    const med = C.meditationen.map((m, i) => {
      const bg = colors[i % 3], fg = i % 3 ? 'var(--paper)' : 'var(--ink)';
      return `<article class="stack g8" id="m-${m.id}" style="background:${bg};color:${fg};border-radius:22px;padding:20px${medOpen === m.id ? ';box-shadow:0 0 0 2px var(--terra)' : ''}"><div class="row between g12"><h3 class="it" style="font-size:24px;line-height:1.15">${esc(m.title)}</h3><span class="small" style="flex:none;border:1px solid currentColor;border-radius:14px;padding:3px 10px;opacity:.85">${m.min} Min</span></div><p style="font-size:15px;line-height:1.6">${esc(m.text)}</p></article>`;
    }).join('');
    return `<header class="phead phead-paper"><div class="topbar"><span class="spacer44"></span><span></span><a class="iconbtn" href="#/kalender" aria-label="Kalender">${ico.cal}</a></div><div class="ti"><span class="kicker">Begleitmaterial</span><h1 class="it">Rituale</h1><p class="light muted" style="font-size:15px">Sie geben einem inneren Schritt eine äußere Form. Die 13 Wünsche sind das Hauptritual der Rauhnächte, Räuchern und Traumritual sind freiwillig.</p></div></header>
      <div class="pad stack g22">
        <a class="photo-tile" href="#/wuensche" style="min-height:230px"><img src="img/wunschzettel.jpg" alt="" style="object-position:44% 60%"><span class="shade"></span><span class="kicker">Hauptritual der Rauhnächte</span><span class="it t" style="font-size:32px">Die 13 Wünsche</span><span class="small light" style="color:#EFE3D3">Anleitung, Formulierungstipps und Ablauf. Vorbereiten bis zum 24. Dezember.</span></a>
        <div class="tabs" role="group" aria-label="Bereich wählen"><button type="button" data-tab="r" aria-pressed="${ritTab === 'r'}">Rituale</button><button type="button" data-tab="m" aria-pressed="${ritTab === 'm'}">Meditationen</button></div>
        ${ritTab === 'r' ? `<div class="ex sage"><span class="lab">Feuer und Rauch</span><p>${esc(C.sicherheit)}</p></div><div>${rit}</div>` : `<p class="muted" style="font-size:15px">${esc(C.medIntro.replace(/^Die Anleitungen sind zum Selbstlesen oder später als Audio gedacht\. /, ''))}</p><div class="stack g12">${med}</div>`}
      </div>`;
  }

  /* ---------- Buch ---------- */
  function book() {
    const doneN = [...C.sperr, ...C.rauh].filter((n) => S.done[n.id]).length;
    const setup = [
      ['Die erste Seite', 'Die Jahreszahl und ein Satz: Was wünsche ich mir von dieser Zeit?'],
      ['Pro Nacht mindestens zwei Seiten', 'Für Traumerinnerungen, deine Gedanken, die Schreibübungen und für die 2 bis 3 Fotos oder ihre Beschreibung.'],
      ['Wenn du möchtest: hinten Platz für deine 13 Wünsche', 'So kannst du sie später noch einmal nachlesen.'],
      ['Die letzte Seite bleibt frei', 'Für deinen Brief an dich selbst am 6. Januar.']
    ];
    return `<header class="phead phead-paper" style="padding-bottom:0"><div class="topbar"><span class="spacer44"></span><span></span><a class="iconbtn" href="#/kalender" aria-label="Kalender">${ico.cal}</a></div><div class="ti"><span class="kicker">Geschrieben wird von Hand</span><h1 class="it">Dein Buch</h1><p class="light muted" style="font-size:15px">Die App sagt dir, was du schreiben kannst. Deine Gedanken gehören in dein eigenes Buch, nicht aufs Handy.</p></div></header>
      <div class="pad stack g22" style="padding-top:22px">
        <div class="photo-tile" style="min-height:170px"><img src="img/notizbuch.jpg" alt="Aufgeschlagenes Notizbuch mit Stift und Kaffee" style="object-position:50% 50%"><span class="shade"></span><span class="kicker">${doneN} von 24 Nächten erledigt</span><span class="it t">Ein Buch, das dich durch die Nächte trägt</span></div>
        <h2 class="it" style="font-size:28px">So richtest du es ein</h2>
        <ol class="steps">${setup.map(([t, p]) => `<li><span><strong style="font-weight:500">${t}.</strong> <span class="muted">${p}</span></span></li>`).join('')}</ol>
        <a class="rowlink" href="#/bilder"><span class="stack g4" style="flex:1"><span class="tt">Mein Jahr in Bildern</span><span class="ss">Die Fotoübung und Fragen zur Bildbetrachtung</span></span>${ico.right}</a>
        <a class="rowlink" href="#/rueckblick"><span class="stack g4" style="flex:1"><span class="tt">Der kompakte Jahresrückblick</span><span class="ss">Dein Jahr an einem einzigen Tag</span></span>${ico.right}</a>
      </div>
      <section class="band band-clay" style="margin-top:28px"><h2 class="it" style="font-size:28px">Kreative Übungen</h2><div class="stack g12">${C.kreativ.map((k) => `<div class="stack g4" style="background:var(--card);border-radius:18px;padding:16px"><span class="kicker" style="color:var(--terra);font-size:10.5px">${esc(k.passt)}</span><span class="it" style="font-size:21px">${esc(k.title)}</span><p style="font-size:14.5px;color:var(--muted2)">${esc(k.text)}</p></div>`).join('')}</div></section>
      <div class="pad stack g14" style="padding-top:28px"><h2 class="it" style="font-size:28px">Kleine Dinge für den Alltag</h2><p class="muted" style="font-size:15px">${esc(C.alltagIntro)}</p>
        ${C.alltag.map((t, i) => `<button type="button" class="check" data-task="${i}" aria-pressed="${!!S.tasks[i]}"><span class="box">${S.tasks[i] ? ico.check : ''}</span><span class="tt" style="font-weight:400">${esc(t)}</span></button>`).join('')}
      </div>`;
  }

  /* ---------- Mein Jahr in Bildern ---------- */
  function pictures() {
    const B = C.bilder;
    return `<header class="phead phead-sage">${backbar('javascript:history.back()', 'Zurück', '')}<div class="ti"><span class="kicker">Herzstück der Sperrnächte</span><h1 class="it">Mein Jahr in Bildern</h1></div></header>
      <div class="pad stack g22" style="padding-top:24px">${B.intro.map((p) => `<p style="font-size:16px;line-height:1.65">${esc(p)}</p>`).join('')}
        <h2 class="it" style="font-size:28px">Fragen zur Bildbetrachtung</h2><p class="small muted">Zwei oder drei reichen.</p>${qList(B.fragen)}</div>
      <section class="band band-clay" style="margin-top:28px"><h2 class="it" style="font-size:26px">${esc(B.abschlussTitle)}</h2>${B.abschlussIntro.map((p) => `<p style="font-size:15px">${esc(p)}</p>`).join('')}<ol class="steps">${B.abschluss.map((s) => `<li><span>${esc(s)}</span></li>`).join('')}</ol></section>`;
  }

  /* ---------- Kompakter Jahresrückblick ---------- */
  let rbV = null;
  function review() {
    const R = C.rueckblick; const v = rbV || (mood() === 'leer' ? 'A' : 'B');
    const keepA = [1, 3, 4, 7, 8, 10];
    let i = 0; const st = [];
    R.stationen.forEach((s) => {
      if (s.pause) { if (v === 'B') st.push(`<p class="pause">${esc(s.pause)}</p>`); return; }
      i++; if (v === 'A' && !keepA.includes(i)) return;
      st.push(`<div class="station"><span class="no">${i}</span><div><span class="t">${esc(s.title)}</span><p>${esc(s.text)}</p></div></div>`);
    });
    const tA = R.tiefen[0], tB = R.tiefen[1];
    return `<header class="phead phead-sage">${backbar('javascript:history.back()', 'Zurück', '')}<div class="ti"><span class="kicker">Ein Tag vor dem 25. Dezember</span><h1 class="it">Der kompakte Jahresrückblick</h1></div></header>
      <div class="pad stack g22" style="padding-top:24px"><p style="font-size:16px">${esc(R.intro[0])}</p>
        <div class="seg" role="group" aria-label="Wie viel Zeit möchtest du dir nehmen?"><button type="button" data-rb="A" aria-pressed="${v === 'A'}"><span style="font-weight:500">A · ${esc(tA.title.replace(/ \(.*\)/, ''))}</span><small>${esc((tA.title.match(/\((.*)\)/) || [, ''])[1])}</small></button><button type="button" data-rb="B" aria-pressed="${v === 'B'}"><span style="font-weight:500">B · ${esc(tB.title.replace(/ \(.*\)/, ''))}</span><small>${esc((tB.title.match(/\((.*)\)/) || [, ''])[1])}</small></button></div>
        <p class="small muted">${esc((v === 'A' ? tA.text : tB.text).replace(/^./, (c) => c.toUpperCase()))}</p>
        ${exBlock({ label: 'Vorbereitung', text: R.vorbereitung })}${exBlock({ label: 'Einstieg', text: R.einstieg }, 'line')}
        <h2 class="it" style="font-size:28px">${v === 'A' ? 'Sechs' : 'Die zehn'} Stationen</h2><div class="stack g18">${st.join('')}</div>
        <div class="ex dark"><span class="lab">Gesamtreflexion, freiwillig</span>${R.gesamt.map((p) => `<p>${esc(p)}</p>`).join('')}</div>
        <button type="button" class="toggle" data-done="rb" aria-pressed="${!!S.done.rb}">${S.done.rb ? ico.check + ' Mein Rückblick ist geschrieben' : 'Als erledigt markieren'}</button>
      </div>`;
  }

  /* ---------- Wissen ---------- */
  const TAGS = { ue: ['Überlieferung', '#E2D2B2', '#3B2E24'], re: ['Regionaler Brauch', '#DDE2D4', '#5F6B54'], mo: ['Moderne Deutung', '#EED8C8', '#7A3A1E'], app: ['In dieser App', '#3A2A20', '#F5F0E6'] };
  const WISSEN = [
    ['rauh', 'Was sind die Rauhnächte?', [
      ['ue', 'Als Rauhnächte bezeichnet man die Nächte „zwischen den Jahren“, rund um Weihnachten bis zum Dreikönigstag am 6. Januar. Je nach Gegend heißen sie auch Zwölfnächte, Unternächte oder Glöckelnächte. Schon der Name „zwischen den Jahren“ erzählt, wie diese Tage empfunden wurden: als Zeit, die weder ganz zum alten noch ganz zum neuen Jahr gehört.'],
      ['ue', 'Im Volksglauben galten diese Nächte als unruhig und ein wenig unheimlich. Man erzählte sich von der Wilden Jagd, die durch die Lüfte zieht, und von Frau Perchta oder Frau Holle, die nachsieht, ob im Haus alles in Ordnung ist. Deshalb sollten bestimmte Arbeiten ruhen: nicht spinnen, keine Wäsche aufhängen, nichts Großes beginnen. Was heute streng klingt, hatte auch eine freundliche Seite. In der dunkelsten Zeit des Jahres durfte man still werden.'],
      ['re', 'Vor allem im Alpenraum und in Süddeutschland leben viele Bräuche bis heute: Haus und Stall werden ausgeräuchert, in Salzburg, Tirol und Bayern ziehen Perchten mit Masken und Glocken durch die Dörfer, um den Winter und alles Ungute zu vertreiben.'],
      ['mo', 'Heute nutzen viele Menschen die Rauhnächte als Auszeit für sich selbst: zum Zurückschauen, Loslassen und Träumen. Diese App lädt dich genau dazu ein. Du musst an nichts glauben, um diese Zeit für dich wertvoll zu machen.']]],
    ['tag', 'Nacht oder ganzer Tag?', [
      ['app', 'Auch wenn von Rauhnächten und Sperrnächten die Rede ist: Du hast für die Übungen jeder Nacht den ganzen Tag Zeit, von 00:01 bis 23:59 Uhr. Du musst also nicht bis spät in die Nacht aufbleiben.'],
      ['app', 'Ein Beispiel: Die 3. Rauhnacht ist die Nacht vom 26. auf den 27. Dezember. Ihre Übungen machst du am 27. Dezember, und du kannst sie an diesem Tag machen, wann es für dich passt, morgens beim ersten Kaffee, in der Mittagspause oder abends bei Kerzenlicht.'],
      ['mo', 'Viele mögen die Abende besonders, weil es dann ruhig und dunkel ist. Das Verbrennen des Wunschzettels passt gut in den Abend. Die Träume aus der Nacht davor schreibst du am Morgen auf, gleich nach dem Aufwachen. Wichtig ist nur, dass du dir Zeit für dich nimmst, nicht die Uhrzeit.']]],
    ['name', 'Woher kommt der Name?', [
      ['ue', 'Ganz sicher geklärt ist das nicht, und gerade das macht ihn so lebendig. Zwei Erklärungen werden besonders oft genannt.'],
      ['ue', 'Die erste führt zum Rauch: In diesen Nächten wurden Haus, Hof und Stall ausgeräuchert, mit Weihrauch und heimischen Kräutern, oft begleitet von Gebeten und Weihwasser. Aus den „Rauchnächten“ wären dann die Rauhnächte geworden.'],
      ['ue', 'Die zweite führt zum mittelhochdeutschen Wort „rûch“, das haarig oder pelzig bedeutet. Es erinnert an die zotteligen Gestalten im Brauchtum, an Perchten in Fellen und an die Wesen, die man in diesen Nächten unterwegs glaubte.'],
      ['mo', 'Vielleicht stimmt beides ein wenig. Für deine Reise darfst du dir aussuchen, welches Bild dich mehr anspricht: den duftenden Rauch, der Räume klärt, oder die wilde, ungezähmte Zeit zwischen den Jahren.']]],
    ['zwoelf', 'Warum gerade zwölf Nächte?', [
      ['ue', 'Eine häufig genannte Erklärung kommt aus der Astronomie. Ein Mondjahr mit zwölf Mondmonaten hat rund 354 Tage, ein Sonnenjahr 365. Die elf Tage und zwölf Nächte, die dazwischen fehlen, galten als „Zeit außerhalb der Zeit“: Tage, die keinem Monat richtig gehören.'],
      ['ue', 'Ob diese Herleitung historisch stimmt, ist nicht eindeutig belegt. Sie zeigt aber schön, worum es in den Rauhnächten geht: um einen Raum, der nicht zum Alltag zählt und in dem anderes möglich ist.'],
      ['re', 'Nicht überall werden zwölf Nächte begangen. Manche Regionen kennen nur vier besonders wichtige: die Thomasnacht am 21. Dezember, die Christnacht, die Silvesternacht und die Nacht vor Dreikönig. In diesen vier Nächten wurde besonders gründlich geräuchert.']]],
    ['monate', 'Die Nächte und die Monate', [
      ['ue', 'Im bäuerlichen Volksglauben las man an den einzelnen Nächten ab, wie die Monate des neuen Jahres werden. Wie das Wetter in der ersten Nacht war, so sollte der Januar werden, die zweite Nacht stand für den Februar, und so ging es weiter bis zum Dezember. Diese Tage nannte man auch Lostage.'],
      ['ue', 'Auch Träumen wurde in dieser Zeit eine besondere Bedeutung zugeschrieben. Was man in einer Rauhnacht träumte, sollte etwas über den passenden Monat erzählen.'],
      ['mo', 'Heute nutzen viele die Nächte als Spiegel: Jede Nacht steht für einen Monat des kommenden Jahres und lädt dich ein, ihn innerlich vorzubereiten. Was möchte ich im März erleben? Wie soll sich der Sommer anfühlen? Das ist eine Einladung, keine Vorhersage. Du schreibst dein Jahr nicht fest, du gibst ihm eine Richtung.']]],
    ['sperr', 'Was sind die Sperrnächte?', [
      ['mo', 'Die Sperrnächte sind ein junger Begriff aus der heutigen spirituellen Praxis. In alten Quellen findet man ihn kaum. Gemeint sind zwölf Nächte vor den Rauhnächten. Oft werden sie vom 13. bis 24. Dezember gezählt, in dieser App beginnen sie schon mit der Nacht vom 8. auf den 9. Dezember.'],
      ['mo', 'Sie werden als Zeit des Rückblicks genutzt. Jede Nacht gehört einem Monat des vergangenen Jahres: die erste dem Januar, die zwölfte dem Dezember. Du schaust in Ruhe zurück, würdigst, was war, auch das Schwere, und lässt los, was du nicht mitnehmen möchtest.'],
      ['app', 'Der Gedanke dahinter ist einfach: Bevor Neues kommen kann, darf das Alte gesehen werden. Wer sein Jahr bewusst abschließt, geht oft leichter und klarer in die Rauhnächte. Wenn dir zwölf Abende zu viel sind, findest du im Buch den kompakten Jahresrückblick für einen einzigen Tag.']]],
    ['zaehl', 'Wie diese App zählt', [
      ['app', 'Die Sperrnächte beginnen mit der Nacht vom 8. auf den 9. Dezember und enden mit der Nacht vom 19. auf den 20. Dezember. Deinen Rückblick machst du jeweils am Tag danach, also vom 9. bis 20. Dezember. Die erste Nacht steht für den Januar, die zwölfte für den Dezember des vergangenen Jahres.'],
      ['app', 'Vom 21. bis 24. Dezember bleiben dir ein paar ruhige Tage zum Durchatmen, für die Feiertagsvorbereitung und für deine 13 Wünsche.'],
      ['app', 'Die Rauhnächte beginnen mit der Nacht vom 24. auf den 25. Dezember und enden mit der Nacht vom 4. auf den 5. Januar. Die Übungen machst du jeweils am Tag danach, also vom 25. Dezember bis zum 5. Januar. Die erste steht für den Januar, die zwölfte für den Dezember des neuen Jahres. Am 6. Januar folgt der Abschluss mit Integration und Danke.'],
      ['re', 'Andere Traditionen beginnen schon mit der Thomasnacht am 21. Dezember oder mit Heiligabend, und manche zählen nur die vier großen Nächte. Keine Zählweise ist „richtig“. Wähle die, die sich für dich stimmig anfühlt, und bleib dann einfach dabei.']]],
    ['ab', 'Kleiner Impuls oder intensive Reise', [
      ['app', 'Jede Nacht hat zwei Wege. Der kleine Impuls braucht 5 bis 10 Minuten: eine Frage, eine kleine Übung, fertig. Die intensive Reise nimmt dich 20 bis 40 Minuten mit, mit mehr Fragen, einer Schreibübung und manchmal einer Meditation.'],
      ['app', 'A ist keine Kurzfassung von B, sondern hat eine eigene kleine Übung. Du entscheidest jeden Abend neu, wie viel Raum du heute hast. Gerade zwischen den Feiertagen ist mal mehr und mal weniger Zeit, und beides ist gut.'],
      ['app', 'Alle Fragen sind Angebote. Du darfst jede überspringen, und ausgelassene Nächte kannst du jederzeit nachholen.']]],
    ['traum', 'Träume und Intuition', [
      ['ue', 'Im Volksglauben hatten die Träume der Rauhnächte eine besondere Kraft. Man glaubte, die Grenze zwischen den Welten sei in diesen Nächten dünner, und was man träume, gebe einen Blick auf das kommende Jahr frei. Jede Nacht gehörte dabei zu einem Monat.'],
      ['mo', 'Heute nutzen viele das Traumtagebuch als Einladung, genauer auf ihre inneren Bilder zu hören. Leg dein Buch ans Bett und schreib morgens auf, was hängen geblieben ist, bevor der Tag beginnt. Die Anleitung findest du bei den Ritualen.'],
      ['mo', 'Du musst nichts deuten. Lies deine Notizen am 6. Januar oder zu Beginn des jeweiligen Monats noch einmal und schau, was davon zu dir spricht. Ein Traum ist ein Anlass zum Nachdenken, keine Botschaft, die du entschlüsseln musst.']]],
    ['ritual', 'Rituale, Loslassen und Neubeginn', [
      ['re', 'Räuchern, Kerzen, das Aufräumen von Haus und Gedanken vor dem neuen Jahr: Viele Bräuche rund um die Rauhnächte sind alt, andere sind in den letzten Jahrzehnten dazugekommen. Gemeinsam ist ihnen, dass sie einen Übergang spürbar machen.'],
      ['mo', 'Rituale geben einem inneren Schritt eine äußere Form. Wenn du einen Zettel verbrennst, eine Kerze anzündest oder morgens deine Träume aufschreibst, wird ein Gedanke zu etwas, das du tust. Eine Wirkung im wissenschaftlichen Sinn wird dabei nicht behauptet, aber viele erleben diese kleinen Handlungen als stärkend.'],
      ['app', 'In dieser App ist nur das Hauptritual fest eingeplant: die 13 Wünsche. Das Räuchern und das Traumritual sind freiwillig. Du entscheidest, wie spirituell deine Reise wird.']]]
  ];
  let wOpen = 'rauh';
  function knowledge() {
    return `<header class="phead phead-paper" style="padding-bottom:0"><div class="topbar"><span class="spacer44"></span><span></span><a class="iconbtn" href="#/kalender" aria-label="Kalender">${ico.cal}</a></div><div class="ti"><span class="kicker">Hintergrund</span><h1 class="it">Wissen</h1><p class="light muted" style="font-size:15px">Was überliefert ist, was regional gewachsen ist und was eine moderne Deutung ist: Hier steht es auseinandergehalten.</p></div></header>
      <div class="pad stack g22" style="padding-top:22px">
        <div class="photo-tile" style="min-height:150px"><img src="img/raeucherschale.jpg" alt="Räucherschale mit glimmenden Kräutern" style="object-position:50% 45%"><span class="shade"></span><span class="it t">Zeit zwischen den Jahren</span></div>
        <div>${WISSEN.map(([id, t, parts]) => { const open = wOpen === id; return `<div class="acc"><button type="button" aria-expanded="${open}" data-w="${id}"><span class="tt">${t}</span>${ico.chev}</button>${open ? `<div class="body">${parts.map(([k, x]) => `<span class="tag" style="background:${TAGS[k][1]};color:${TAGS[k][2]}">${TAGS[k][0]}</span><p style="font-size:15.5px;margin-top:-6px">${esc(x)}</p>`).join('')}</div>` : ''}</div>`; }).join('')}</div>
        <a class="rowlink" href="#/bilder"><span class="stack g4" style="flex:1"><span class="tt">Mein Jahr in Bildern</span><span class="ss">Die Fotoübung der Sperrnächte</span></span>${ico.right}</a>
        <a class="rowlink" href="#/rueckblick"><span class="stack g4" style="flex:1"><span class="tt">Der kompakte Jahresrückblick</span><span class="ss">Für alle, die an einem Tag zurückschauen</span></span>${ico.right}</a>
        <a class="rowlink" href="#/wuensche"><span class="stack g4" style="flex:1"><span class="tt">Die 13 Wünsche</span><span class="ss">Das Hauptritual der Rauhnächte</span></span>${ico.right}</a>
      </div>`;
  }

  /* ---------- Check-in: Meine Einstellungen ---------- */
  let draft = null;
  const INTENTS = [
    ['wuerdigen', 'Mein Jahr reflektieren und würdigen', 'Zurückschauen, Erfolge sehen, dankbar sein.'],
    ['loslassen', 'Loslassen, um Platz zu schaffen', 'Abschließen, was dich nicht mehr trägt.'],
    ['manifest', 'Das neue Jahr visualisieren und manifestieren', 'Bilder, Wünsche und eine klare Ausrichtung finden.']
  ];
  const MOODS = [['leer', 'Erschöpft', 'Ich brauche vor allem Ruhe.'], ['voll', 'Aufgewühlt', 'Es ist viel passiert.'], ['ruhig', 'Ausgeglichen', 'Ich bin bereit hinzuschauen.'], ['froh', 'Voller Vorfreude', 'Ich spüre Lust auf Neues.']];
  const STARTS = [
    ['sperr', 'Ab 9. Dezember', 'Mit den Sperrnächten', 'Zwölf Abende, zwölf Monate: Du reflektierst dein Jahr intensiv, bevor die Rauhnächte beginnen.'],
    ['tag', 'Ein Tag deiner Wahl', 'Mit einem Rückblick-Tag', 'Du nimmst dir einmal bewusst Zeit für dein ganzes Jahr, irgendwann vor dem 25. Dezember.'],
    ['rauh', 'Ab 25. Dezember', 'Direkt mit den Rauhnächten', 'Vorher bereitest du in Ruhe deine 13 Wünsche vor, wie alle anderen auch.']
  ];
  function checkin() {
    if (!draft) draft = JSON.parse(JSON.stringify(ci()));
    const d = draft; const first = !S.checkin;
    const parts = [];
    parts.push({ sperr: 'Dein Kalender beginnt am 9. Dezember mit der ersten Sperrnacht.', tag: 'Du legst dir einen Rückblick-Tag vor dem 25. Dezember. Danach folgen die Rauhnächte.', rauh: 'Bis zum 24. Dezember bereitest du deine 13 Wünsche vor. Am 25. Dezember beginnt die erste Rauhnacht.' }[d.start]);
    if (d.intents.includes('wuerdigen')) parts.push('In den Sperrnächten liegt der Blick besonders auf dem, was gut war.');
    if (d.intents.includes('loslassen')) parts.push('Die 10. Sperrnacht gehört ganz dem Loslassen.');
    if (d.intents.includes('manifest')) parts.push('In den Rauhnächten 1, 9, 11 und 12 kommt die Visualisierung des Wunschlebens dazu.');
    parts.push({ leer: 'Weil du erschöpft bist, schlägt dir die App meist den kleinen Impuls (A) vor.', voll: 'Weil viel passiert ist, beginnt jede Nacht mit einem kurzen Moment zum Ankommen.', ruhig: 'Du bekommst A und B gleichwertig angeboten.', froh: 'Die App schlägt dir öfter die intensive Reise (B) vor.' }[d.mood]);
    return `<header class="cihero"><img src="img/spiegel.jpg" alt=""><div class="veil"></div><div class="in">${first ? `<div class="topbar"><a class="iconbtn" href="#/" aria-label="Zurück" style="color:inherit">${ico.back}</a><span class="it t">Mein Rauhnächte Ritual</span><span class="spacer44"></span></div>` : backbar('#/', 'Zur Startseite', '')}
      <div class="stack g8"><span class="kicker">${first ? 'Ersteinstellung' : 'Meine Einstellungen'}</span><h1 class="it">Wo stehst du gerade?</h1><p class="light" style="font-size:15px;color:#EFE3D3">Drei kurze Fragen, damit die Reise zu dir passt. Du kannst alles jederzeit wieder ändern.</p></div></div></header>
      <div class="pad stack g28" style="padding-top:26px">
        <section class="stack g12"><h2 class="it" style="font-size:26px">Was ist dir in dieser Zeit wichtig?</h2><p class="small muted">Mehrere Antworten sind möglich.</p>${INTENTS.map(([id, t, s]) => { const on = d.intents.includes(id); return `<button type="button" class="check" data-intent="${id}" aria-pressed="${on}"><span class="box">${on ? ico.check : ''}</span><span><span class="tt">${t}</span><span class="ss">${s}</span></span></button>`; }).join('')}</section>
        <section class="stack g12"><h2 class="it" style="font-size:26px">Wie geht es dir gerade?</h2><div class="moods">${MOODS.map(([id, t, s]) => `<button type="button" class="mood" data-mood="${id}" aria-pressed="${d.mood === id}"><span class="tt">${t}</span><span class="ss">${s}</span></button>`).join('')}</div></section>
        <section class="stack g12"><h2 class="it" style="font-size:26px">Wann möchtest du starten?</h2>${STARTS.map(([id, k, t, s]) => `<button type="button" class="check" data-start="${id}" aria-pressed="${d.start === id}"><span class="dot"></span><span><span class="kk">${k}</span><span class="tt">${t}</span><span class="ss">${s}</span></span></button>`).join('')}</section>
        <section class="stack g12"><h2 class="it" style="font-size:26px">Magst du noch mehr erzählen?</h2><p class="small muted">Freiwillig. Passend dazu bekommst du in einzelnen Nächten ein paar Zusatzfragen.</p><div class="chips">${C.perspektiven.map((p) => `<button type="button" class="chip" data-focus="${esc(p.title)}" aria-pressed="${(d.focus || []).includes(p.title)}">${esc(p.title)}</button>`).join('')}</div></section>
        <div class="card-clay"><span class="kicker" style="color:var(--terra)">So begleitet dich die App</span><p style="font-size:15px">${parts.join(' ')}</p></div>
        <button type="button" class="btn btn-terra" data-save style="width:100%">${first ? 'Los geht’s' : 'Speichern'}</button>
        ${first ? '' : `<button type="button" class="btn" data-reset style="width:100%;color:var(--muted);font-weight:400;font-size:14px">Alle Häkchen zurücksetzen</button>`}
      </div>`;
  }

  /* ---------- Integration & Danke ---------- */
  function integration() {
    const I = C.integration;
    const lastWish = `<div class="ex dark"><span class="lab">Hauptritual</span><p>Öffne heute den letzten deiner 13 Wunschzettel und lies ihn. Um diesen Wunsch kümmerst du dich im neuen Jahr selbst.</p><a class="more" href="#/wuensche">Zur Anleitung</a></div>`;
    return `<header class="phead phead-ink">${backbar('#/', 'Zur Startseite', '6. Januar')}<img class="arch" src="img/tasse.jpg" alt=""><div class="ti"><span class="kicker">Der Abschluss</span><h1 class="it">Integration</h1><p class="sub" style="color:#ECE3D6">${esc(I.motto)}</p></div></header>
      <div class="pad stack g22" style="padding-top:26px"><p class="einstieg">${esc(I.einstieg)}</p>${lastWish}
        <h2 class="it" style="font-size:28px">${esc(I.fragenTitle)}</h2>${qList(I.fragen)}
        ${I.extras.filter((e) => e.label !== 'Abschlussgedanke').map((e, i) => exBlock(e, i ? 'line' : '')).join('')}
        ${has('wuerdigen') ? `<a class="rowlink" href="#/bilder"><span class="stack g4" style="flex:1"><span class="tt">Mein Jahr in zwölf Bildern</span><span class="ss">Dein Jahresalbum noch einmal ansehen</span></span>${ico.right}</a>` : ''}
      </div>
      ${(() => { const c = I.extras.find((e) => e.label === 'Abschlussgedanke'); return c ? `<section class="closing"><span class="kicker" style="color:var(--terra)">Zum Abschluss</span><p class="it t">${esc(c.text)}</p></section>` : ''; })()}
      <div class="pad stack g16"><button type="button" class="toggle" data-done="int" aria-pressed="${!!S.done.int}">${S.done.int ? ico.check + ' Erledigt' : 'Als erledigt markieren'}</button><a class="btn btn-terra" href="#/danke">Weiter zur letzten Seite: Danke</a></div>`;
  }
  function thanks() {
    const Dk = C.danke;
    const sig = Dk.mir[Dk.mir.length - 1];
    return `<header class="phead phead-paper center" style="align-items:stretch">${backbar('#/', 'Zur Startseite', '')}<div class="stack g16 center"><img src="img/danke.jpg" alt="Eine Hand hält eine handgeschriebene Dankeskarte" style="width:200px;height:260px;object-fit:cover;object-position:50% 40%;border-radius:100px 100px 22px 22px"><h1 class="it" style="font-size:54px">Danke</h1></div></header>
      <section class="band band-clay" style="padding-top:30px;padding-bottom:30px"><span class="kicker" style="color:var(--terra)">Von mir an dich</span><h2 class="it" style="font-size:30px;line-height:1.15">${esc(Dk.mir[0])}</h2>${Dk.mir.slice(1, -1).map((p) => `<p style="font-size:16px;line-height:1.7">${esc(p)}</p>`).join('')}<p class="it" style="font-size:24px;margin-top:6px">${esc(sig)}</p></section>
      <div class="pad stack g22" style="padding-top:28px"><span class="kicker" style="color:var(--terra)">Von dir an dich</span><p class="it" style="font-size:24px;line-height:1.25">${esc(Dk.dir[0])}</p>
        <div class="card-sage"><p style="font-size:15px">${esc(Dk.dir[1].replace(/^Im Buch: /, ''))}</p>${qList(Dk.fragen).replace(/class="no"/g, 'class="no" style="border-color:#F6E3CF;color:#F6E3CF"')}</div>
        ${Dk.dir[2] ? exBlock({ label: 'Zum Abschluss, wenn du magst', text: Dk.dir[2].replace(/^Zum Abschluss \(optional\): /, '') }) : ''}
        <button type="button" class="toggle terra" data-thanks aria-pressed="${!!S.thanks}">${S.thanks ? ico.check + ' Mein Buch ist geschlossen. Danke.' : 'Meinen Dankesbrief habe ich geschrieben'}</button>
      </div>`;
  }
  function medOrRitual(kind, id) {
    if (kind === 'med') { ritTab = 'm'; medOpen = id; } else { ritTab = 'r'; ritOpen = KEEP_RIT.includes(id) ? id : 'raeuchern'; if (id === 'wuensche') { location.hash = '#/wuensche'; return ''; } }
    return rituals();
  }
  function notFound() { return `<div class="pad stack g16" style="padding-top:80px"><h1 class="it" style="font-size:36px">Diese Seite gibt es nicht.</h1><a class="btn btn-ink" href="#/">Zur Startseite</a></div>`; }

  /* ---------- Router ---------- */
  function render() {
    const h = location.hash.replace(/^#/, '') || '/';
    const p = h.split('/').filter(Boolean);
    if (!S.checkin && !p[0]) { showSplash(true); return; }
    let html = '', active = '';
    switch (p[0]) {
      case undefined: html = home(); active = '#/'; break;
      case 'nacht': html = night(p[1], p[2]); active = '#/kalender'; break;
      case 'kalender': html = calendar(); active = '#/kalender'; break;
      case 'wuensche': html = wishes(); active = '#/rituale'; break;
      case 'rituale': html = rituals(); active = '#/rituale'; break;
      case 'ritual': html = medOrRitual('r', p[1]); active = '#/rituale'; break;
      case 'med': html = medOrRitual('med', p[1]); active = '#/rituale'; break;
      case 'buch': html = book(); active = '#/buch'; break;
      case 'bilder': html = pictures(); active = '#/buch'; break;
      case 'rueckblick': html = review(); active = '#/buch'; break;
      case 'wissen': html = knowledge(); active = '#/wissen'; break;
      case 'weg': html = checkin(); active = ''; break;
      case 'integration': html = integration(); active = '#/kalender'; break;
      case 'danke': html = thanks(); active = ''; break;
      default: html = notFound();
    }
    if (!html) return;
    const main = $('#main');
    main.innerHTML = `<div class="fade stack" style="flex:1">${html}</div>`;
    $('#nav').innerHTML = (p[0] === 'weg' && !S.checkin) ? '' : nav(active);
    document.title = (main.querySelector('h1') ? main.querySelector('h1').textContent.replace(/\s+/g, ' ') + ' · ' : '') + 'Mein Rauhnächte Ritual';
    if (p[0] === 'ritual' || p[0] === 'med') { const el = document.getElementById((p[0] === 'med' ? 'm-' : 'r-') + p[1]); if (el) setTimeout(() => el.scrollIntoView({ block: 'start' }), 30); }
    else if (!keepScroll) window.scrollTo(0, 0);
    keepScroll = false;
  }
  let keepScroll = false;
  const rerender = () => { keepScroll = true; const y = window.scrollY; render(); window.scrollTo(0, y); };
  function toast(t) { const el = $('#toast'); el.textContent = t; el.classList.add('on'); clearTimeout(toast.t); toast.t = setTimeout(() => el.classList.remove('on'), 1800); }

  document.addEventListener('click', (e) => {
    const b = e.target.closest('button');
    if (!b) return;
    const ds = b.dataset;
    const hash = location.hash;
    if (ds.v) { const id = hash.split('/')[2]; S.variant[id] = ds.v; save(); location.replace('#/nacht/' + id + '/' + ds.v); return; }
    if (ds.done) { S.done[ds.done] = !S.done[ds.done]; save(); rerender(); if (S.done[ds.done]) toast('Schön, dass du dir Zeit genommen hast.'); return; }
    if (ds.burn) { S.burned[ds.burn] = !S.burned[ds.burn]; save(); rerender(); return; }
    if ('ready' in ds) { S.ready = !S.ready; save(); rerender(); return; }
    if ('thanks' in ds) { S.thanks = !S.thanks; save(); rerender(); return; }
    if (ds.task) { S.tasks[ds.task] = !S.tasks[ds.task]; save(); rerender(); return; }
    if (ds.rule) { ruleI = (ruleI + Number(ds.rule) + RULES.length) % RULES.length; rerender(); return; }
    if (ds.tab) { ritTab = ds.tab; rerender(); return; }
    if (ds.acc) { ritOpen = ritOpen === ds.acc ? null : ds.acc; rerender(); return; }
    if (ds.w) { wOpen = wOpen === ds.w ? null : ds.w; rerender(); return; }
    if (ds.rb) { rbV = ds.rb; rerender(); return; }
    if (ds.day) { calSel = ds.day; rerender(); const pn = $('#calpanel'); if (pn) pn.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); return; }
    if (ds.intent) { const a = draft.intents; const i = a.indexOf(ds.intent); if (i >= 0) a.splice(i, 1); else a.push(ds.intent); rerender(); return; }
    if (ds.mood) { draft.mood = ds.mood; rerender(); return; }
    if (ds.start) { draft.start = ds.start; rerender(); return; }
    if (ds.focus) { draft.focus = draft.focus || []; const a = draft.focus; const i = a.indexOf(ds.focus); if (i >= 0) a.splice(i, 1); else a.push(ds.focus); rerender(); return; }
    if ('save' in ds) { const first = !S.checkin; S.checkin = draft; draft = null; save(); location.hash = first && S.checkin.start === 'rauh' && P.k === 'vor' ? '#/wuensche' : '#/'; if (!first) toast('Gespeichert'); return; }
    if ('reset' in ds) { if (confirm('Alle Häkchen zurücksetzen? Deine Antworten im Check-in bleiben.')) { S.done = {}; S.burned = {}; S.tasks = {}; S.ready = false; S.thanks = false; save(); toast('Zurückgesetzt'); } return; }
  });
  window.addEventListener('hashchange', () => { if (!location.hash.startsWith('#/weg')) draft = null; render(); });
  /* ---------- Startbildschirm ---------- */
  function splashHtml(first) {
    return `<div class="splash${first ? ' first' : ''}" id="splash"><img class="ph" src="img/raeucherbuendel.jpg" alt=""><div class="sv"></div>
      <svg class="smoke" viewBox="0 0 390 844" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><defs><filter id="wisp" x="-60%" y="-30%" width="220%" height="160%"><feTurbulence type="fractalNoise" baseFrequency="0.013 0.045" numOctaves="2" seed="7"></feTurbulence><feDisplacementMap in="SourceGraphic" scale="12"/><feGaussianBlur stdDeviation="2.6"/></filter><radialGradient id="emb"><stop offset="0" stop-color="#FFD9A0" stop-opacity=".9"/><stop offset=".5" stop-color="#F09A4E" stop-opacity=".35"/><stop offset="1" stop-color="#A4552F" stop-opacity="0"/></radialGradient></defs>
      <circle class="glow" cx="168" cy="398" r="30" fill="url(#emb)"/><g filter="url(#wisp)"><path class="sm" stroke-width="3.2" d="M168 396 C156 356 186 330 170 290 C156 256 186 232 172 196 C162 168 180 140 174 110"/><path class="sm s2" stroke-width="4" d="M168 396 C180 360 150 340 166 304 C180 272 152 250 164 214 C174 186 156 160 162 130"/><path class="sm s3" stroke-width="3.4" d="M168 396 C154 366 182 346 170 316 C160 288 184 268 172 236 C162 210 180 186 172 156"/><path class="sm s4" stroke-width="2.4" d="M168 396 C176 374 162 358 172 338 C182 318 164 302 174 282"/></g></svg>
      <div class="sc">${first ? '<div class="logo t1"><span class="it">R</span></div>' : ''}<span class="kicker t1">Mein</span><span class="it t1 nm">Rauhnächte</span><span class="kicker t1">Ritual</span>
      ${first ? `<span class="ln t2"></span><p class="t3 intro">Zwölf Abende Rückblick, zwölf Nächte Ausblick und dein eigenes Buch.</p><p class="it t3 hi">Wie möchtest du beginnen?</p><div class="acts t3"><a class="btn btn-paper" href="#/weg"><span class="stack" style="align-items:center"><span>Ersteinstellung machen</span><small style="font-weight:300;font-size:12px">Wo stehst du gerade? Drei kurze Fragen</small></span></a><a class="btn btn-ghost-light" href="#/wissen"><span class="stack" style="align-items:center"><span>Erst einmal belesen</span><small style="font-weight:300;font-size:12px">Was sind die Rauhnächte?</small></span></a><a class="small" href="#/kalender" style="color:#E6D6C3;padding:8px 0">Kalender der Nächte ansehen</a></div>` : ''}</div></div>`;
  }
  function showSplash(first) {
    if (first) {
      $('#main').innerHTML = splashHtml(true); $('#nav').innerHTML = ''; document.title = 'Mein Rauhnächte Ritual'; window.scrollTo(0, 0); return;
    }
    const wrap = document.createElement('div'); wrap.innerHTML = splashHtml(false); const el = wrap.firstElementChild;
    document.body.appendChild(el);
    let closed = false;
    const close = () => { if (closed) return; closed = true; requestAnimationFrame(() => el.classList.add('out')); setTimeout(() => el.remove(), 1100); };
    el.addEventListener('click', close); setTimeout(close, 2600);
  }
  render();
  showSplash(false);

  if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost')) navigator.serviceWorker.register('sw.js').catch(() => {});
})();
