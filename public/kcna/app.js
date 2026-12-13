'use strict';
/* KCNA study site: pure ES6, no deps. Pure helpers are exported for test.js (node). */
const W = (typeof window !== 'undefined') ? window : {};
const BANK = W.BANK || [], GEN = W.GEN || [], DAYS = W.DAYS || [], VIEX = W.VIEX || {}, MEO = W.MEO || {};
const VIFULL = W.VIFULL || {}, DIAGRAMS = W.DIAGRAMS || {}, MOCKS = W.MOCKS || [];
const ALLQ = BANK.concat(GEN);
const QBY = {};
ALLQ.forEach(q => { QBY[q.id] = q; });
const DOMS = ['Fundamentals', 'Orchestration', 'Delivery', 'Architecture'];
const WEIGHTS = { Fundamentals: 26, Orchestration: 17, Delivery: 10, Architecture: 7 };
const DOM_LABEL = { Fundamentals: 'Kubernetes Fundamentals (44%)', Orchestration: 'Container Orchestration (28%)', Delivery: 'Cloud Native App Delivery (16%)', Architecture: 'Cloud Native Architecture (12%)' };
const EXAM_DATE = '2026-12-20';
const KEY = 'kcna.v1';

/* ---------- pure helpers ---------- */
function esc(s) {
  return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
}
function escBr(s) { return esc(s).replace(/\r?\n/g, '<br>'); }
function pad2(n) { return String(n).padStart(2, '0'); }

function normDom(d) {
  d = String(d || '');
  if (/fundamental/i.test(d)) return 'Fundamentals';
  if (/orchestration/i.test(d)) return 'Orchestration';
  if (/delivery/i.test(d)) return 'Delivery';
  if (/architecture/i.test(d)) return 'Architecture';
  return d;
}

/* ans formats: "B", "C. text", "A, C, D", "B;D" -> ["B"] / ["A","C","D"] */
function parseAns(q) {
  const s = String(q.ans || '').trim();
  if (/^[A-J](\s*[,;]\s*[A-J])*$/.test(s)) return s.split(/\s*[,;]\s*/);
  const m = /^([A-J])\s*[.)]/.exec(s);
  return m ? [m[1]] : [];
}
/* Sailor-scraped questions (25) leak answer text into opts: show options up to the first one matching "Your Answer(s) :", strip from the match onward, drop the rest. */
// shortcut: display-only fix, data untouched; remove once bank.js is cleaned.
function visibleOpts(q) {
  const out = [], re = /\s*Your Answers? :/;
  for (let i = 0; i < q.opts.length; i++) {
    const t = String(q.opts[i]), m = re.exec(t);
    if (m) { out.push(t.slice(0, m.index)); break; }
    out.push(t);
  }
  return out;
}
const LETTERS = 'ABCDEFGHIJ';
function sameSet(a, b) { return a.length === b.length && a.every(x => b.includes(x)); }
function gradeQ(q, picked) { const c = parseAns(q); return c.length > 0 && sameSet(c, picked); }
function pickStr(arr) { return arr.slice().sort().join(','); }

function explOf(q) {
  const vx = VIEX[q.id] || {}, vf = VIFULL[q.id] || {};
  const vi = vx.vi || (q.id[0] === 'G' ? q.vi : null) || q.vi || vf.vi;
  const note = vx.note || q.note || vf.note || '';
  if (vi) return { text: vi, vi: true, note };
  return { text: q.expl || '', vi: false, note };
}

/* ---------- markdown (tiny, escape first) ---------- */
function mdInline(s) {
  const codes = [];
  s = s.replace(/`([^`]+)`/g, (_, c) => { codes.push(c); return '\u0000' + (codes.length - 1) + '\u0000'; });
  s = s.replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>').replace(/\*(?!\s)([^*]+?)\*/g, '<em>$1</em>');
  s = s.replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, (m, t, u) => {
    if (/^https?:\/\//i.test(u) || !/^[a-z][a-z0-9+.-]*:/i.test(u)) return '<a href="' + u + '" target="_blank" rel="noopener">' + t + '</a>';
    return m;
  });
  return s.replace(/\u0000(\d+)\u0000/g, (_, i) => '<code>' + codes[+i] + '</code>');
}
function mdCells(l) { return l.trim().replace(/^\|/, '').replace(/\|$/, '').split('|').map(c => c.trim()); }
// shortcut: no nested lists / escaped pipes in tables; upgrade if lessons need them.
function slugify(t) {
  return 's-' + String(t).normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[đĐ]/g, 'd').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
}
// titleHtml and url must already be escaped
function vidCard(id, titleHtml, url) {
  return '<div class="card vid lvid"><button class="th" data-act="play" data-id="' + id + '" aria-label="Phát video"><img loading="lazy" alt="" src="https://i.ytimg.com/vi/' + id +
    '/hqdefault.jpg"><i>&#9654;</i></button><div><b>' + titleHtml + '</b><div class="small"><a href="' + url + '" target="_blank" rel="noopener">Mở trên YouTube</a></div></div></div>';
}
function renderMd(src) {
  const RAW = String(src).split(/\r?\n/), L = esc(src).split(/\r?\n/);
  const out = [];
  let i = 0;
  while (i < L.length) {
    const ln = L[i];
    let m;
    if (/^\s*$/.test(ln)) { i++; continue; }
    if (/^```/.test(ln)) {
      const buf = []; i++;
      while (i < L.length && !/^```/.test(L[i])) buf.push(L[i++]);
      i++;
      out.push('<pre><code>' + buf.join('\n') + '</code></pre>');
    } else if ((m = /^\s*\[\[fig:([\w-]+)\]\]\s*$/.exec(ln))) {
      const d = DIAGRAMS[m[1]];
      out.push(d && d.svg ? '<figure class="fig">' + d.svg + '<figcaption>' + esc(d.t || '') + '</figcaption></figure>'
        : '<figure class="fig missing">Hình "' + m[1] + '": diagram đang cập nhật</figure>');
      i++;
    } else if ((m = /^\s*VIDEO\s+(.+?):\s+(https?:\/\/[^\s<>]+)\s*$/.exec(ln)) && ytParse(m[2]) && ytParse(m[2]).kind === 'video') {
      // lesson explainer clip: "VIDEO <title>: <youtube url>" -> same playable card as the day Video section
      const v = ytParse(m[2]);
      out.push(vidCard(v.id, mdInline(m[1]), m[2]));
      i++;
    } else if ((m = /^(#{1,3})\s+(.*)$/.exec(ln))) {
      const hl = m[1].length + 1; // anchor id from the raw heading text (same slug as lessonOutline)
      out.push('<h' + hl + (hl > 2 ? ' id="' + slugify(RAW[i].replace(/^#+\s+/, '')) + '"' : '') + '>' + mdInline(m[2]) + '</h' + hl + '>'); i++;
    } else if (/^\s*\|/.test(ln) && i + 1 < L.length && /^\s*\|?\s*:?-{3,}/.test(L[i + 1])) {
      const head = mdCells(ln); i += 2;
      const rows = [];
      while (i < L.length && /^\s*\|/.test(L[i])) rows.push(mdCells(L[i++]));
      out.push('<div class="tw"><table><thead><tr>' + head.map(c => '<th>' + mdInline(c) + '</th>').join('') + '</tr></thead><tbody>' +
        rows.map(r => '<tr>' + r.map(c => '<td>' + mdInline(c) + '</td>').join('') + '</tr>').join('') + '</tbody></table></div>');
    } else if (/^\s*([-*]|\d+\.)\s+/.test(ln)) {
      const ord = /^\s*\d+\./.test(ln), items = [];
      while (i < L.length && (m = /^\s*(?:[-*]|\d+\.)\s+(.*)$/.exec(L[i]))) { items.push(m[1]); i++; }
      out.push((ord ? '<ol>' : '<ul>') + items.map(t => '<li>' + mdInline(t) + '</li>').join('') + (ord ? '</ol>' : '</ul>'));
    } else if (/^&gt;\s?/.test(ln)) {
      const buf = [];
      while (i < L.length && /^&gt;\s?/.test(L[i])) buf.push(L[i++].replace(/^&gt;\s?/, ''));
      out.push('<blockquote>' + mdInline(buf.join(' ')) + '</blockquote>');
    } else {
      const buf = [];
      while (i < L.length && !/^\s*$/.test(L[i]) && !/^(```|#{1,3}\s|\s*\|)/.test(L[i]) && !/^\s*([-*]|\d+\.)\s+/.test(L[i]) && !/^\s*\[\[fig:/.test(L[i]) && !/^\s*VIDEO\s+.+:\s+https?:\/\//.test(L[i])) buf.push(L[i++]);
      if (!buf.length) { buf.push(L[i++]); }
      out.push('<p>' + mdInline(buf.join(' ')) + '</p>');
    }
  }
  return out.join('\n');
}

/* ---------- state ---------- */
function emptyState() {
  return { start: '', answers: {}, days: {}, exams: [], seenLesson: {}, exam: null, manualDone: {}, dayRuns: [] };
}
let mem = null;
function loadState() {
  let s = null;
  try { const raw = (typeof localStorage !== 'undefined') ? localStorage.getItem(KEY) : mem; s = raw ? JSON.parse(raw) : null; } catch (e) { s = null; }
  s = Object.assign(emptyState(), s && typeof s === 'object' ? s : {});
  if (!Array.isArray(s.dayRuns)) s.dayRuns = [];
  migrateDayRuns(s);
  if (!s.start) { const d = new Date(); s.start = d.getFullYear() + '-' + pad2(d.getMonth() + 1) + '-' + pad2(d.getDate()); }
  return s;
}
/* Rebuild day runs from old ST.answers (examId day-N, same time = one submit), only for days with no dayRuns. Idempotent; never touches answers. */
function migrateDayRuns(s) {
  const have = {}, groups = {};
  s.dayRuns.forEach(r => { have[r.n] = true; });
  ALLQ.forEach(q => (s.answers[q.id] || []).forEach(a => {
    const m = a && /^day-(\d+)$/.exec(a.examId || '');
    if (!m || have[+m[1]] || !a.time) return;
    const g = groups[a.examId + '|' + a.time] = groups[a.examId + '|' + a.time] || { n: +m[1], time: a.time, ids: [], picks: {}, flags: {} };
    g.ids.push(q.id); g.picks[q.id] = String(a.picked || '').split(',').filter(Boolean);
    if (a.flag) g.flags[q.id] = true;
  }));
  Object.keys(groups).map(k => groups[k]).sort((a, b) => a.time < b.time ? -1 : a.time > b.time ? 1 : 0)
    .forEach(g => { g.full = g.ids.length === dayQs(g.n).length; pushDayRun(s, g); });
}
function pushDayRun(s, run) {
  s.dayRuns.push(run);
  while (s.dayRuns.filter(r => r.n === run.n).length > 30) s.dayRuns.splice(s.dayRuns.findIndex(r => r.n === run.n), 1);
}
function runScore(r) { return r.ids.filter(id => QBY[id] && gradeQ(QBY[id], (r.picks || {})[id] || [])).length; }
let ST = loadState();
function saveState() {
  const raw = JSON.stringify(ST);
  try { if (typeof localStorage !== 'undefined') localStorage.setItem(KEY, raw); else mem = raw; } catch (e) { mem = raw; }
}
function addAttempt(id, picked, correct, examId, time, flag) {
  const a = { picked: pickStr(picked), correct: !!correct, time: time || new Date().toISOString(), examId };
  if (flag) a.flag = true;
  (ST.answers[id] = ST.answers[id] || []).push(a);
}
function latest(id) { const a = ST.answers[id]; return a && a.length ? a[a.length - 1] : null; }
function qStatus(id) { const a = latest(id); return !a ? 'new' : a.correct ? 'right' : 'wrong'; }
function dayQs(n) { return ALLQ.filter(q => q.day === n); }

/* ---------- ids / shuffle / exam builders ---------- */
function shuffle(a, rng) {
  a = a.slice(); rng = rng || Math.random;
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); const t = a[i]; a[i] = a[j]; a[j] = t; }
  return a;
}
function buildExam(pool, rng) {
  pool = pool || ALLQ;
  const ids = [];
  DOMS.forEach(d => { shuffle(pool.filter(q => normDom(q.dom4) === d), rng).slice(0, WEIGHTS[d]).forEach(q => ids.push(q.id)); });
  return shuffle(ids, rng);
}
function buildDomainSet(dom, n, pool, rng) {
  return shuffle((pool || ALLQ).filter(q => normDom(q.dom4) === dom), rng).slice(0, n || 30).map(q => q.id);
}
function wrongIds() { return Object.keys(ST.answers).filter(id => QBY[id] && qStatus(id) === 'wrong'); }
function flaggedIds(s) { return Object.keys(s.answers).filter(id => QBY[id] && (latestOf(s, id) || {}).flag); }
/* review source: latest attempt wrong OR latest attempt flagged unsure (even if right) */
function reviewIds(s) { s = s || ST; return Object.keys(s.answers).filter(id => QBY[id] && ((latestOf(s, id) || {}).flag || !(latestOf(s, id) || {}).correct)); }

/* ---------- day status ---------- */
function dayStatus(n) {
  const d = ST.days[n], qs = dayQs(n);
  const bp = d && d.total ? Math.round(100 * d.best / d.total) : null;
  if (bp != null && bp >= 70) return { k: 'xong', label: 'Xong', cls: 'ok', best: bp };
  if (ST.manualDone[n]) return { k: 'xong', label: 'Xong', cls: 'ok', best: null };
  if (ST.seenLesson[n] || qs.some(q => latest(q.id))) return { k: 'dang', label: 'Đang học', cls: 'warn', best: bp };
  return { k: 'chua', label: 'Chưa học', cls: '', best: null };
}
function dayChip(n) {
  const s = dayStatus(n);
  return '<span class="chip ' + s.cls + '">' + s.label + (s.best != null ? ' ' + s.best + '%' : '') + '</span>';
}

/* ---------- views ---------- */
const VIEWS = {};
const ACT = {};
let TIMER = null;

VIEWS.days = function () {
  return '<h1>Học 30 ngày</h1><p class="muted small">Mỗi ngày: bài giảng, hình, vocab, video, quiz. Xong = quiz đạt từ 70% trở lên hoặc đánh dấu thủ công (ngày không có quiz).</p><div class="grid">' +
    DAYS.map(d => '<a class="card day" href="#day/' + d.n + '"><div><span class="n">' + d.n + '</span>' + esc(d.title || 'Ngày ' + d.n) + '</div><div class="row small" style="margin-top:6px">' +
      dayChip(d.n) + '<span class="muted">' + dayQs(d.n).length + ' câu</span></div></a>').join('') + '</div>';
};
/* ---------- vocab / links parsing ---------- */
function parseVocab(s) {
  const rows = [];
  String(s || '').split(/\r?\n/).forEach(l => {
    l = l.trim();
    if (l.charAt(0) !== '•') return;
    l = l.slice(1).trim();
    const k = l.indexOf(':');
    rows.push(k < 0 ? [l, ''] : [l.slice(0, k).trim(), l.slice(k + 1).trim()]);
  });
  return rows;
}
function ytParse(u) {
  let m;
  if ((m = /youtube\.com\/watch\?(?:[^\s#]*&)?v=([\w-]{6,})/.exec(u))) return { kind: 'video', id: m[1] };
  if ((m = /youtu\.be\/([\w-]{6,})/.exec(u))) return { kind: 'video', id: m[1] };
  if ((m = /youtube\.com\/playlist\?(?:[^\s#]*&)?list=([\w-]+)/.exec(u))) return { kind: 'playlist', id: m[1] };
  return null;
}
function extractLinks(tasks) {
  const videos = [], links = [], seen = {};
  String(tasks || '').split(/\r?\n/).forEach(line => {
    const re = /https?:\/\/[^\s<>]+/g;
    let m;
    while ((m = re.exec(line))) {
      const url = m[0].replace(/[.,;:)]+$/, '');
      if (seen[url]) continue;
      seen[url] = 1;
      let after = line.slice(m.index + m[0].length).replace(/^[\s\]\-–—:,]+/, '').trim();
      if (after.charAt(0) === '(') after = after.replace(/^\(/, '').replace(/\)\s*$/, '');
      let title = after.trim();
      if (!title) title = line.slice(0, m.index).replace(/^\s*(\d+\.|[•*-])\s*/, '').replace(/^(VIDEO|LAB)\s+/, '').replace(/[:\s\-–—]+$/, '');
      if (title.length > 90) title = title.slice(0, 87) + '...';
      const yt = ytParse(url);
      if (yt) videos.push({ kind: yt.kind, id: yt.id, url, title: title || 'Video' });
      else links.push({ url, host: url.replace(/^https?:\/\/(www\.)?/, '').split('/')[0], desc: title });
    }
  });
  return { videos, links };
}

/* ---------- question components ---------- */
let QS = null;            // current day-quiz session {n, ids, picks, flags, done, full}
const BANKP = {};         // bank card picks
function picksStore(kind) { return kind === 'day' ? QS.picks : kind === 'exam' ? ST.exam.picks : BANKP; }
function flagsStore(kind) { return kind === 'day' ? QS.flags : kind === 'exam' ? (ST.exam.flags = ST.exam.flags || {}) : null; }
function flagChip(id, on) {
  return '<button type="button" class="flagbtn' + (on ? ' on' : '') + '" data-act="flag" aria-pressed="' + !!on + '">? Không chắc</button>';
}
function qBadges(q, i) {
  const multi = parseAns(q).length;
  return '<div class="qh"><b>' + (i != null ? 'Câu ' + (i + 1) : '') + '</b><span class="chip info">' + esc(normDom(q.dom4)) + '</span><span class="chip">' + esc(q.id) + '</span>' +
    (multi > 1 ? '<span class="chip warn">Chọn ' + multi + ' đáp án</span>' : '') + '</div>';
}
function flagMark(flag) { return flag ? '<span class="chip warn">? Không chắc</span>' : ''; }
function qForm(q, i, kind) {
  const type = parseAns(q).length > 1 ? 'checkbox' : 'radio', cur = picksStore(kind)[q.id] || [];
  const fl = kind === 'day' ? !!QS.flags[q.id] : kind === 'exam' ? !!(ST.exam.flags || {})[q.id] : null;
  return '<div class="q" data-id="' + esc(q.id) + '" data-kind="' + kind + '">' + qBadges(q, i) + (fl == null ? '' : '<div class="qh">' + flagChip(q.id, fl) + '</div>') + '<div class="qt">' + escBr(q.q) + '</div>' +
    visibleOpts(q).map((t, k) => '<label class="opt"><input type="' + type + '" name="' + kind + '-' + esc(q.id) + '" value="' + LETTERS[k] + '"' + (cur.includes(LETTERS[k]) ? ' checked' : '') +
      ' data-chg="pick"><span class="ol">' + LETTERS[k] + '</span><span>' + esc(t) + '</span></label>').join('') + '</div>';
}
function explHtml(q) {
  const e = explOf(q);
  return '<div class="expl"><span class="lb">' + (e.vi ? 'Giải thích' : 'Giải thích (EN) - chưa có bản VI chi tiết') + '</span>' + (e.text ? escBr(e.text) : 'Chưa có giải thích cho câu này.') + '</div>' +
    (e.note ? '<div class="expl note"><span class="lb">Bài học / Bẫy</span>' + escBr(e.note) + '</div>' : '');
}
/* result view: only called AFTER submit, so VI translation (reveals meaning) is safe to show */
function qResult(q, i, picked, reveal, flag) {
  const cor = parseAns(q), ok = gradeQ(q, picked), vx = VIEX[q.id] || {};
  const opts = visibleOpts(q);
  return '<div class="q ' + (reveal ? '' : ok ? 'right' : 'wrong') + '" data-id="' + esc(q.id) + '">' + qBadges(q, i) +
    (reveal ? '' : '<div class="qh"><span class="chip ' + (ok ? 'ok' : 'bad') + '">' + (ok ? 'Đúng' : 'Sai') + '</span>' + flagMark(flag) + '</div>') + '<div class="qt">' + escBr(q.q) + '</div>' +
    opts.map((t, k) => {
      const L = LETTERS[k], isC = cor.includes(L), isP = picked.includes(L);
      return '<div class="opt static ' + (isC ? 'ok' : isP ? 'bad' : '') + '"><span class="ol">' + L + '</span><span>' + esc(t) + (isP ? ' <b>(bạn chọn)</b>' : '') + (isC ? ' <b>(đáp án đúng)</b>' : '') + '</span></div>';
    }).join('') +
    '<div class="small muted">Bạn chọn: <b>' + (picked.length ? pickStr(picked) : '(bỏ trống)') + '</b> | Đáp án: <b>' + cor.join(',') + '</b></div>' +
    (vx.qvi ? '<div class="tr"><b>Dịch VI:</b> ' + esc(vx.qvi) + (Array.isArray(vx.qopts_vi) ? '<br>' + vx.qopts_vi.slice(0, opts.length).map((o, k) => LETTERS[k] + '. ' + esc(o)).join('<br>') : '') + '</div>' : '') +
    explHtml(q) + (reveal || (ok && !flag) ? '' : xrefHtml(q)) + '</div>';
}
ACT.pick = el => {
  const box = el.closest('.q'), kind = box.dataset.kind, id = box.dataset.id;
  picksStore(kind)[id] = Array.from(box.querySelectorAll('input:checked')).map(i => i.value);
  if (kind === 'exam') saveState();
};
ACT.flag = el => {
  const box = el.closest('.q'), st = flagsStore(box.dataset.kind), id = box.dataset.id;
  if (!st) return;
  if (st[id]) delete st[id]; else st[id] = true;
  el.classList.toggle('on', !!st[id]); el.setAttribute('aria-pressed', String(!!st[id]));
  if (box.dataset.kind === 'exam') saveState();
};

/* ---------- fixed mocks (M1..M4, days 26-29) ---------- */
function mockBest(s, id) {
  const r = s.exams.filter(e => e.examId === id);
  return r.length ? { attempts: r.length, best: Math.max.apply(null, r.map(e => e.score)), total: r[0].total } : null;
}
function mockCard(m) {
  const b = mockBest(ST, m.id);
  return '<div class="card"><h3>' + esc(m.title) + ' <span class="chip">' + esc(m.id) + '</span></h3><p>' + esc(m.note) + '</p><p class="small muted">' + m.ids.length + ' câu, ' + m.minutes + ' phút, đạt khi &ge; 75%.</p>' +
    (b ? '<p>Điểm tốt nhất: <b>' + b.best + '/' + b.total + ' (' + Math.round(100 * b.best / b.total) + '%)</b> - ' + b.attempts + ' lần làm</p>' : '<p class="muted">Chưa làm.</p>') +
    '<div class="row"><button class="btn pri" data-act="mockStart" data-id="' + esc(m.id) + '">Bắt đầu đề</button>' + (m.day ? '<a class="btn" href="#day/' + m.day + '">Ngày ' + m.day + '</a>' : '') + '</div></div>';
}
ACT.mockStart = el => {
  const m = MOCKS.find(x => x.id === el.dataset.id);
  if (!m || (ST.exam && !confirm('Đang có bài thi dở. Bỏ bài đó và bắt đầu ' + m.title + '?'))) return;
  startExam('mock:' + m.id, m.ids.filter(id => QBY[id]), m.id, m.minutes);
  location.hash = '#exam';
};
const EXAM_DAY_HTML = '<h2>Checklist ngày thi</h2><div class="card"><ul>' +
  '<li>Giấy tờ tùy thân có ảnh, còn hạn, tên khớp với tên đăng ký thi.</li>' +
  '<li>Kiểm tra webcam, micro, mạng và chạy PSI system check trước giờ thi; tắt app nền, VPN.</li>' +
  '<li>Phòng trống, bàn sạch, một màn hình, không ai vào phòng, không điện thoại trong tầm tay.</li>' +
  '<li>Đề: 60 câu, 90 phút, đạt khi &ge; 75% (45/60). Câu khó: đánh dấu, làm tiếp, quay lại sau.</li>' +
  '<li>Trước khi thi: mở tab <a href="#meo">Mẹo học lỏ</a>, đọc 10 cặp hay nhầm và bảng keyword.</li>' +
  '</ul></div>';

/* ---------- day view ---------- */
function newQS(n, ids, full) { return { n, ids, picks: {}, flags: {}, done: false, full, res: {} }; }
function quizHtml() {
  const qs = QS.ids.map(id => QBY[id]);
  if (!QS.done) {
    return qs.map((q, i) => qForm(q, i, 'day')).join('') + '<button class="btn pri" data-act="dayGo">Nộp bài</button>';
  }
  const right = qs.filter(q => QS.res[q.id].correct).length, pct = Math.round(100 * right / qs.length), bad = qs.length - right;
  return '<div class="card"><div class="big ' + (pct >= 75 ? 'pass' : 'fail') + '">' + right + ' / ' + qs.length + ' (' + pct + '%)</div>' +
    '<div class="row" style="margin-top:8px">' + (bad ? '<button class="btn pri" data-act="dayRetry">Làm lại các câu sai (' + bad + ')</button>' : '') +
    '<button class="btn" data-act="dayAgain">Làm lại cả bài</button></div></div>' +
    suggBox(QS.ids, id => !QS.res[id].correct, QS.flags) +
    qs.map((q, i) => qResult(q, i, QS.res[q.id].picked, false, QS.flags[q.id])).join('');
}
ACT.dayGo = () => {
  const time = new Date().toISOString(), examId = 'day-' + QS.n;
  let right = 0;
  QS.ids.forEach(id => {
    const picked = QS.picks[id] || [], ok = gradeQ(QBY[id], picked);
    QS.res[id] = { picked, correct: ok };
    if (ok) right++;
    addAttempt(id, picked, ok, examId, time, QS.flags[id]);
  });
  const picks = {}, flags = {};
  QS.ids.forEach(id => { picks[id] = QS.res[id].picked; if (QS.flags[id]) flags[id] = true; });
  HIST = null;
  pushDayRun(ST, { n: QS.n, time, ids: QS.ids.slice(), picks, flags, full: QS.full });
  QS.done = true;
  if (QS.full) {
    const prev = ST.days[QS.n], total = QS.ids.length;
    ST.days[QS.n] = { score: right, total, best: prev && prev.total === total ? Math.max(prev.best, right) : right, time };
  }
  saveState();
  rerender();
};
ACT.dayRetry = () => { QS = newQS(QS.n, QS.ids.filter(id => !QS.res[id].correct), false); rerender(); };
ACT.dayAgain = () => { QS = newQS(QS.n, dayQs(QS.n).map(q => q.id), true); rerender(); };
/* day run history */
let HIST = null; // {i: index in ST.dayRuns, f: 'all'|'wrong'|'flag'}
ACT.runOpen = el => { const i = +el.dataset.i; HIST = HIST && HIST.i === i ? null : { i, f: 'all' }; rerender(); };
ACT.runFilter = el => { if (HIST) { HIST.f = el.dataset.f; rerender(); } };
function runListHtml(n) {
  const rows = ST.dayRuns.map((r, i) => [r, i]).filter(x => x[0].n === n).reverse();
  if (!rows.length) return '';
  return '<h2>Các lần làm trước</h2><div class="row">' + rows.map(([r, i]) => {
    const sc = runScore(r), nf = Object.keys(r.flags || {}).length;
    return '<button class="btn' + (HIST && HIST.i === i ? ' pri' : '') + '" data-act="runOpen" data-i="' + i + '">' + esc(String(r.time).slice(0, 16).replace('T', ' ')) + ' UTC: ' + sc + '/' + r.ids.length +
      ' (' + Math.round(100 * sc / (r.ids.length || 1)) + '%)' + (r.full ? '' : ' làm lại') + (nf ? ' ? ' + nf : '') + '</button>';
  }).join('') + '</div>' + (HIST && ST.dayRuns[HIST.i] && ST.dayRuns[HIST.i].n === n ? runDetailHtml(ST.dayRuns[HIST.i]) : '');
}
function runDetailHtml(r) {
  const fl = r.flags || {}, pk = id => (r.picks || {})[id] || [], F = HIST.f;
  const ids = r.ids.filter(id => QBY[id] && (F === 'wrong' ? !gradeQ(QBY[id], pk(id)) : F === 'flag' ? fl[id] : true));
  const btn = (f, t) => '<button class="btn' + (F === f ? ' pri' : '') + '" data-act="runFilter" data-f="' + f + '">' + t + '</button>';
  return suggBox(r.ids.filter(id => QBY[id]), id => !gradeQ(QBY[id], pk(id)), fl) + '<div class="row" style="margin-top:8px">' + btn('all', 'Tất cả') + btn('wrong', 'Chỉ câu sai') + btn('flag', 'Chỉ câu đã đánh dấu') + '</div>' +
    (ids.length ? ids.map(id => qResult(QBY[id], r.ids.indexOf(id), pk(id), false, fl[id])).join('') : '<p class="muted">Không có câu nào.</p>');
}
ACT.markDone = el => { ST.manualDone[el.dataset.n] = !ST.manualDone[el.dataset.n]; saveState(); rerender(); };
ACT.play = el => {
  const box = el.closest('.vid');
  box.classList.add('open');
  box.innerHTML = '<iframe src="https://www.youtube-nocookie.com/embed/' + encodeURIComponent(el.dataset.id) + '?autoplay=1" title="video" allow="accelerometer; autoplay; encrypted-media; picture-in-picture; fullscreen" allowfullscreen loading="lazy"></iframe>';
};

VIEWS.day = (n, sec) => {
  n = +n;
  const d = DAYS.find(x => x.n === n);
  if (!d) return '<p>Không có ngày này. <a href="#days">Danh sách</a></p>';
  if (!ST.seenLesson[n]) { ST.seenLesson[n] = true; saveState(); }
  if (!QS || QS.n !== n) QS = newQS(n, dayQs(n).map(q => q.id), true);
  const lk = extractLinks(d.tasks), vocab = parseVocab(d.vocab), hasQ = dayQs(n).length > 0, mock = MOCKS.find(m => m.day === n);
  const vids = lk.videos.map(v => v.kind === 'playlist'
    ? '<div class="card row" style="justify-content:space-between"><div><b>' + esc(v.title) + '</b><br><span class="chip">Playlist</span></div><a class="btn" href="' + esc(v.url) + '" target="_blank" rel="noopener">Mở playlist</a></div>'
    : '<div class="card vid"><button class="th" data-act="play" data-id="' + esc(v.id) + '" aria-label="Phát video"><img loading="lazy" alt="" src="https://i.ytimg.com/vi/' + esc(v.id) + '/hqdefault.jpg"><i>&#9654;</i></button><div><b>' + esc(v.title) +
      '</b><div class="small"><a href="' + esc(v.url) + '" target="_blank" rel="noopener">Mở trên YouTube</a></div></div></div>').join('');
  if (!mock && n !== 30) AFTER.fn = () => loadLesson(n, d, sec);
  return '<div class="row" style="justify-content:space-between"><a href="#days">&larr; Danh sách</a><span class="row">' +
    (n > 1 ? '<a class="btn" href="#day/' + (n - 1) + '">&larr; Ngày ' + (n - 1) + '</a>' : '') + (n < DAYS.length ? '<a class="btn" href="#day/' + (n + 1) + '">Ngày ' + (n + 1) + ' &rarr;</a>' : '') + '</span></div>' +
    '<h1>Ngày ' + n + ': ' + esc(d.title) + '</h1><div class="row">' + dayChip(n) + (hasQ ? '' : '<button class="btn" data-act="markDone" data-n="' + n + '">' + (ST.manualDone[n] ? 'Bỏ đánh dấu xong' : 'Đánh dấu đã xong') + '</button>') + '</div>' +
    (mock ? '<h2>Đề thi thử</h2>' + mockCard(mock) : n === 30 ? EXAM_DAY_HTML : '<h2>Bài giảng</h2><div id="lesson" class="card md lesson"><span class="muted">Đang tải bài giảng...</span></div>') +
    (vocab.length ? '<h2>Vocab</h2><div class="tw"><table><thead><tr><th>Từ</th><th>Nghĩa</th></tr></thead><tbody>' + vocab.map(r => '<tr><td>' + esc(r[0]) + '</td><td>' + esc(r[1]) + '</td></tr>').join('') + '</tbody></table></div>' : '') +
    (vids ? '<h2>Video</h2>' + vids : '') +
    (lk.links.length ? '<h2>Liên kết</h2><div class="row">' + lk.links.map(l => '<a class="btn" href="' + esc(l.url) + '" target="_blank" rel="noopener" title="' + esc(l.desc) + '">' + esc(l.host) + '</a>').join('') + '</div>' : '') +
    (hasQ ? '<h2>Quiz ngày ' + n + '</h2><div id="quiz">' + quizHtml() + '</div>' + runListHtml(n) : mock || n === 30 ? '' : '<p class="muted">Ngày này không có câu quiz.</p>');
};
const LESSON_MD = {};
// cached promise of the lesson markdown; rejects on failure (network errors are forgotten so a retry can succeed)
function lessonMd(n) {
  if (!LESSON_MD[n]) {
    // relative path on purpose: site is deployed under /kcna/
    LESSON_MD[n] = fetch('content/lessons/D' + pad2(n) + '.md').then(r => {
      if (!r.ok) throw new Error('HTTP ' + r.status);
      return r.text();
    }).catch(e => { if (!/^HTTP/.test(e.message)) delete LESSON_MD[n]; throw e; }); // keep 404s cached (day 25 has no lesson)
  }
  return LESSON_MD[n];
}
function loadLesson(n, d, sec) {
  const box = document.getElementById('lesson');
  const fallback = why => {
    if (!box || !document.body.contains(box)) return;
    box.innerHTML = '<p class="chip warn">Chưa tải được bài giảng chi tiết (' + esc(why) + '). Đang hiện phần lý thuyết rút gọn.</p>' + (d.theory ? '<pre class="theory">' + esc(d.theory) + '</pre>' : '<p class="muted">Chưa có nội dung.</p>');
  };
  if (typeof fetch === 'undefined') return fallback('không hỗ trợ fetch');
  lessonMd(n).then(t => {
    if (!box || !document.body.contains(box)) return;
    if (!t.trim()) throw new Error('file rỗng');
    box.innerHTML = renderMd(t.replace(new RegExp('^\\s*# Ngày ' + n + '\\b[^\\n]*\\n'), '')); // drop H1 "Ngày N..." duplicating the page title
    const el = sec && document.getElementById(sec);
    if (el) el.scrollIntoView();
  }).catch(e => fallback(e && e.message ? e.message : 'lỗi mạng'));
}

/* ---------- review suggestions (lesson section + videos) ---------- */
const EXTRA_TXT = 'Kiến thức bổ sung — đọc giải thích';
// question -> {extra:true} | {day, hint}; hint = free text after "Xem: Ngày N –" in the VI explanation
function reviewRef(q) {
  const vi = (VIEX[q.id] || {}).vi || '';
  if (vi.includes('Bài học chưa có phần này')) return { extra: true };
  const m = /^\s*Xem:\s*Ngày\s+(\d+)\s*[–—-]\s*(.*)$/m.exec(vi);
  return m ? { day: +m[1], hint: m[2].trim() } : { day: q.day, hint: '' };
}
function refDay(q) { const r = reviewRef(q); return !r.extra && DAYS.some(d => d.n === r.day) ? r.day : 0; }
// "## " sections of a lesson with their "###" subs and the VIDEO lines under them
function lessonOutline(md) {
  const out = []; let cur = null, fence = false, m;
  String(md).split(/\r?\n/).forEach(ln => {
    if (/^```/.test(ln)) { fence = !fence; return; }
    if (fence) return;
    if ((m = /^##\s+(.*?)\s*$/.exec(ln))) { cur = { title: m[1].replace(/[`*]/g, ''), slug: slugify(m[1]), subs: [], videos: [], pos: out.length }; out.push(cur); }
    else if (cur && (m = /^###\s+(.*?)\s*$/.exec(ln))) cur.subs.push(m[1].replace(/[`*]/g, ''));
    else if (cur && (m = /^\s*VIDEO\s+(.+?):\s+(https?:\/\/[^\s<>]+)\s*$/.exec(ln))) {
      const v = ytParse(m[2]);
      if (v && v.kind === 'video') cur.videos.push({ title: m[1], id: v.id, url: m[2] });
    }
  });
  return out;
}
function normT(s) {
  return String(s).normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[đĐ]/g, 'd').toLowerCase()
    .replace(/^\s*(muc\s+)?\d+[.)]?\s+/, '').replace(/[^a-z0-9]+/g, ' ').trim();
}
// index of the "##" section the hint points at, or -1
function matchSection(outline, hint) {
  const h = normT(hint);
  if (!outline || !h) return -1;
  const hp = ' ' + h + ' ', hw = new Set(h.split(' ').filter(w => w.length >= 3));
  let best = -1, bl = 0, bo = 1; // longest contained title wins; else best word overlap (>= 2 shared words)
  outline.forEach((s, i) => {
    [s.title].concat(s.subs).forEach(t => {
      [normT(t), normT(t.split(/\s*[:—–]\s*|\s-\s/)[0])].forEach(c => {
        if (c.length >= 4 && hp.includes(' ' + c + ' ') && c.length > bl) { bl = c.length; best = i; }
      });
      if (!bl) {
        const ov = new Set(normT(t).split(' ').filter(w => w.length >= 3 && hw.has(w))).size;
        if (ov > bo) { bo = ov; best = i; }
      }
    });
  });
  const mn = best < 0 && /^\s*m[uụ]c\s+(\d+)/i.exec(hint); // bare "mục N (...)" -> section titled "N. ..."
  return mn ? outline.findIndex(s => new RegExp('^' + mn[1] + '[.)]\\s').test(s.title)) : best;
}
// videos of the section nearest to sec (sec < 0: first section with videos); tie -> earlier
function nearestVideos(outline, sec) {
  let best = null, bd = 1e9;
  outline.forEach(s => { if (s.videos.length) { const d = sec < 0 ? s.pos : Math.abs(s.pos - sec); if (d < bd) { bd = d; best = s; } } });
  return best ? best.videos : [];
}
// items [{id, wrong, flag}], outlines {day: outline|null} -> top review groups
function rankSuggest(items, outlines) {
  const map = {}, extra = [];
  items.forEach(it => {
    const q = QBY[it.id], day = q ? refDay(q) : 0;
    if (!day) { extra.push(it.id); return; }
    const ol = outlines[day] || null, sec = ol ? matchSection(ol, reviewRef(q).hint) : -1, k = day + ':' + sec;
    const g = map[k] || (map[k] = { day, sec, ids: [], nWrong: 0, nFlag: 0 });
    g.ids.push(it.id); if (it.wrong) g.nWrong++; if (it.flag) g.nFlag++;
  });
  const all = Object.keys(map).map(k => {
    const g = map[k], ol = outlines[g.day] || null, dn = DAYS.find(d => d.n === g.day);
    g.title = 'Ngày ' + g.day + ' – ' + (g.sec >= 0 ? ol[g.sec].title : dn.title + ' (cả bài)');
    g.slug = g.sec >= 0 ? ol[g.sec].slug : '';
    g.videos = g.sec >= 0 ? ol[g.sec].videos : []; g.videoIsLesson = false;
    if (!g.videos.length) {
      g.videos = ol ? nearestVideos(ol, g.sec) : [];
      if (!g.videos.length) g.videos = extractLinks(dn.tasks).videos.filter(v => v.kind !== 'playlist').slice(0, 1).map(v => ({ title: v.title, id: v.id, url: v.url }));
      g.videoIsLesson = g.videos.length > 0;
    }
    return g;
  }).sort((a, b) => b.nWrong - a.nWrong || b.ids.length - a.ids.length || a.day - b.day || a.sec - b.sec);
  return { groups: all.slice(0, 6), extra, more: Math.max(0, all.length - 6) };
}
function suggBox(ids, isWrong, flags) {
  const it = ids.map(id => ({ id, wrong: isWrong(id), flag: !!flags[id] })).filter(x => x.wrong || x.flag);
  return it.length ? '<div class="card sugg" data-q="' + esc(it.map(x => x.id + ':' + (x.wrong ? 'w' : '') + (x.flag ? 'f' : '')).join(',')) + '">Đang tải gợi ý xem lại...</div>' : '';
}
function xrefHtml(q) {
  const day = refDay(q);
  return '<div class="small xref" data-id="' + esc(q.id) + '">Xem lại: ' + (day ? '<a href="#day/' + day + '">Ngày ' + day + '</a>' : EXTRA_TXT + ' ở trên') + '</div>';
}
function suggHtml(rk) {
  const link = g => '<a href="#day/' + g.day + (g.slug ? '/' + g.slug : '') + '">' + esc(g.title) + '</a>';
  return '<h3>Nên xem lại</h3>' + rk.groups.map(g => '<div class="sg"><b>' + link(g) + '</b><div class="small muted">' + g.ids.length + ' câu (' + g.nWrong + ' sai, ' + g.nFlag + ' không chắc)</div>' +
    g.videos.map(v => vidCard(esc(v.id), (g.videoIsLesson ? '<span class="chip">video của bài</span> ' : '') + esc(v.title), esc(v.url))).join('') + '</div>').join('') +
    (rk.extra.length ? '<div class="sg"><b>' + EXTRA_TXT + '</b><div class="small muted">' + rk.extra.map(esc).join(', ') + '</div></div>' : '') +
    (rk.more ? '<div class="small muted">và ' + rk.more + ' mục khác</div>' : '');
}
// after a result screen is in the DOM: load the lessons it needs, then fill the suggestion boxes and upgrade per-question links
function fillReview() {
  const app = document.getElementById('app'), sg = Array.from(app.querySelectorAll('.sugg')), xr = Array.from(app.querySelectorAll('.xref'));
  if (!sg.length && !xr.length || typeof fetch === 'undefined') return;
  const days = new Set(), dayOf = id => (QBY[id] ? refDay(QBY[id]) : 0);
  const items = b => b.dataset.q.split(',').map(p => { const [id, f] = p.split(':'); return { id, wrong: f.includes('w'), flag: f.includes('f') }; });
  sg.forEach(b => items(b).forEach(it => { if (dayOf(it.id)) days.add(dayOf(it.id)); }));
  xr.forEach(x => { if (dayOf(x.dataset.id)) days.add(dayOf(x.dataset.id)); });
  const outlines = {};
  Promise.all(Array.from(days).map(n => lessonMd(n).then(md => { outlines[n] = lessonOutline(md); }, () => { outlines[n] = null; }))).then(() => {
    sg.forEach(b => { if (document.body.contains(b)) b.innerHTML = suggHtml(rankSuggest(items(b), outlines)); });
    xr.forEach(x => {
      const day = dayOf(x.dataset.id), ol = day && outlines[day], si = ol ? matchSection(ol, reviewRef(QBY[x.dataset.id]).hint) : -1;
      if (si >= 0 && document.body.contains(x)) x.innerHTML = 'Xem lại: <a href="#day/' + day + '/' + ol[si].slug + '">' + esc('Ngày ' + day + ' – ' + ol[si].title) + '</a>';
    });
  }).catch(e => { if (typeof console !== 'undefined') console.error(e); });
}

/* ---------- bank ---------- */
const BF = { dom: '', day: '', text: '', limit: 50 };
function bankBadge(id) {
  const s = qStatus(id);
  return s === 'new' ? '' : '<span class="chip ' + (s === 'right' ? 'ok' : 'bad') + '">' + (s === 'right' ? 'đã đúng' : 'đã sai') + '</span>';
}
function bankFiltered() {
  const t = BF.text.trim().toLowerCase();
  return ALLQ.filter(q => (!BF.dom || normDom(q.dom4) === BF.dom) && (!BF.day || q.day === +BF.day) &&
    (!t || (q.id + ' ' + q.q + ' ' + q.opts.join(' ')).toLowerCase().includes(t)));
}
function bankList() {
  const f = bankFiltered(), shown = f.slice(0, BF.limit);
  return '<p class="muted small">' + f.length + ' câu' + (f.length > shown.length ? ' (hiện ' + shown.length + ')' : '') + '</p>' +
    shown.map(q => '<details class="bq" data-id="' + esc(q.id) + '"><summary><span class="chip">' + esc(q.id) + '</span> <span class="chip info">' + esc(normDom(q.dom4)) + '</span> <span class="bd">' + bankBadge(q.id) + '</span><br>' +
      esc(q.q.length > 160 ? q.q.slice(0, 157) + '...' : q.q) + '</summary><div class="bbody">' + qForm(q, null, 'bank') +
      '<div class="row"><button class="btn pri" data-act="bankCheck">Kiểm tra</button><button class="btn" data-act="bankShow">Xem đáp án</button></div></div></details>').join('') +
    (f.length > shown.length ? '<button class="btn" data-act="bankMore">Hiện thêm 50</button>' : '');
}
function bankRefresh() { document.getElementById('blist').innerHTML = bankList(); }
function bankFinish(el, record) {
  const det = el.closest('details'), id = det.dataset.id, q = QBY[id], picked = BANKP[id] || [];
  if (record) { addAttempt(id, picked, gradeQ(q, picked), 'bank'); saveState(); }
  det.querySelector('.bbody').innerHTML = qResult(q, null, picked, !record);
  det.querySelector('.bd').innerHTML = bankBadge(id);
}
ACT.bankCheck = el => bankFinish(el, true);
ACT.bankShow = el => bankFinish(el, false);
ACT.bankMore = () => { BF.limit += 50; bankRefresh(); };
ACT.bankDom = el => { BF.dom = el.value; BF.limit = 50; bankRefresh(); };
ACT.bankDay = el => { BF.day = el.value; BF.limit = 50; bankRefresh(); };
ACT.bankText = el => { BF.text = el.value; BF.limit = 50; bankRefresh(); };
VIEWS.bank = () => {
  const days = [...new Set(ALLQ.map(q => q.day))].sort((a, b) => a - b);
  return '<h1>Ngân hàng đề</h1><div class="row"><select data-chg="bankDom" aria-label="Domain"><option value="">Mọi domain</option>' +
    DOMS.map(d => '<option value="' + d + '"' + (BF.dom === d ? ' selected' : '') + '>' + d + '</option>').join('') + '</select>' +
    '<select data-chg="bankDay" aria-label="Ngày"><option value="">Mọi ngày</option>' + days.map(d => '<option value="' + d + '"' + (+BF.day === d ? ' selected' : '') + '>Ngày ' + d + '</option>').join('') + '</select>' +
    '<input type="search" placeholder="Tìm kiếm..." value="' + esc(BF.text) + '" data-inp="bankText" aria-label="Tìm kiếm"></div><div id="blist">' + bankList() + '</div>';
};

/* ---------- exam ---------- */
let EXAMVIEW = null, REVIEW_WRONG = false, REVIEW_FLAG = false;
function examBreakdown(entry) {
  const r = {};
  DOMS.forEach(d => { r[d] = { right: 0, total: 0 }; });
  entry.ids.forEach(id => {
    const q = QBY[id], d = normDom(q.dom4);
    r[d].total++;
    if (gradeQ(q, (entry.picks || {})[id] || [])) r[d].right++;
  });
  return r;
}
function startExam(mode, ids, examId, durMin) {
  if (!ids.length) return;
  ST.exam = { examId: examId || 'exam-' + Date.now(), mode, start: Date.now(), ids, picks: {}, flags: {}, durMin: durMin || (mode === 'full' ? 90 : Math.ceil(ids.length * 1.5)) };
  saveState(); rerender();
}
ACT.examFull = () => startExam('full', buildExam());
ACT.examDom = () => { const d = document.getElementById('domSel').value; startExam('domain:' + d, buildDomainSet(d, 30)); };
ACT.examWrong = () => startExam('wrong', shuffle(reviewIds()));
function examGo() {
  const e = ST.exam;
  if (!e) return;
  const time = new Date().toISOString();
  let right = 0;
  e.ids.forEach(id => {
    const picked = e.picks[id] || [], ok = gradeQ(QBY[id], picked);
    if (ok) right++;
    addAttempt(id, picked, ok, e.examId, time, (e.flags || {})[id]);
  });
  const entry = { examId: e.examId, mode: e.mode, start: new Date(e.start).toISOString(), end: time, score: right, total: e.ids.length, ids: e.ids, picks: e.picks, flags: e.flags || {} };
  ST.exams.push(entry);
  const mock = MOCKS.find(m => 'mock:' + m.id === e.mode);
  if (mock) ST.manualDone[mock.day] = true;
  ST.exam = null;
  EXAMVIEW = entry; REVIEW_WRONG = false; REVIEW_FLAG = false;
  saveState(); rerender();
}
ACT.examSubmit = () => {
  const e = ST.exam, left = e.ids.filter(id => !(e.picks[id] || []).length).length;
  if (left && !confirm('Còn ' + left + ' câu chưa trả lời. Vẫn nộp bài?')) return;
  examGo();
};
ACT.examBack = () => { EXAMVIEW = null; rerender(); };
ACT.examReview = el => { EXAMVIEW = ST.exams[+el.dataset.i] || null; REVIEW_WRONG = false; REVIEW_FLAG = false; rerender(); }; // index: mock examIds (M1..M4) repeat
ACT.examRetryWrong = () => { const en = EXAMVIEW; EXAMVIEW = null; startExam('wrong', en.ids.filter(id => !gradeQ(QBY[id], en.picks[id] || []))); };
ACT.examToggle = () => { REVIEW_WRONG = !REVIEW_WRONG; REVIEW_FLAG = false; rerender(); };
ACT.examToggleFlag = () => { REVIEW_FLAG = !REVIEW_FLAG; REVIEW_WRONG = false; rerender(); };
ACT.examAbort = () => { if (confirm('Hủy bài thi đang làm? Sẽ không lưu kết quả.')) { ST.exam = null; saveState(); rerender(); } };
function fmtTime(ms) { const s = Math.max(0, Math.ceil(ms / 1000)); return pad2(Math.floor(s / 60)) + ':' + pad2(s % 60); }
function modeLabel(m) {
  const mk = MOCKS.find(x => 'mock:' + x.id === m);
  if (mk) return mk.title + ' (' + mk.id + ')';
  return m === 'full' ? 'Đề 60 câu' : m === 'wrong' ? 'Đề sai của tôi' : 'Luyện ' + m.replace('domain:', '');
}
function examResultHtml(en) {
  const pct = Math.round(100 * en.score / en.total), pass = pct >= 75, bd = examBreakdown(en);
  const fl = en.flags || {}, nFlag = en.ids.filter(id => fl[id]).length;
  const ids = REVIEW_WRONG ? en.ids.filter(id => !gradeQ(QBY[id], en.picks[id] || [])) : REVIEW_FLAG ? en.ids.filter(id => fl[id]) : en.ids, nWrong = en.total - en.score;
  return '<button class="btn" data-act="examBack">&larr; Quay lại</button><h1>Kết quả: ' + esc(modeLabel(en.mode)) + '</h1><div class="card"><div class="big ' + (pass ? 'pass' : 'fail') + '">' + en.score + ' / ' + en.total + ' (' + pct + '%) - ' + (pass ? 'ĐẠT' : 'CHƯA ĐẠT') + '</div>' +
    '<div class="muted small">Ngưỡng đạt 75%. ' + esc(en.start.slice(0, 16).replace('T', ' ')) + ' UTC</div></div>' +
    suggBox(en.ids.filter(id => QBY[id]), id => !gradeQ(QBY[id], en.picks[id] || []), fl) +
    '<div class="tw"><table><thead><tr><th>Domain</th><th>Đúng</th><th>Tỉ lệ</th></tr></thead><tbody>' + DOMS.filter(d => bd[d].total).map(d => '<tr><td>' + d + '</td><td>' + bd[d].right + '/' + bd[d].total + '</td><td>' + Math.round(100 * bd[d].right / bd[d].total) + '%</td></tr>').join('') + '</tbody></table></div>' +
    '<h2>Xem lại</h2><div class="row"><button class="btn" data-act="examToggle">' + (REVIEW_WRONG ? 'Hiện tất cả' : 'Chỉ hiện câu sai') + '</button><button class="btn" data-act="examToggleFlag">' + (REVIEW_FLAG ? 'Hiện tất cả' : 'Chỉ câu đã đánh dấu (' + nFlag + ')') + '</button>' +
    (nWrong ? '<button class="btn pri" data-act="examRetryWrong">Làm lại câu sai (' + nWrong + ')</button>' : '') + '</div>' +
    ids.map(id => qResult(QBY[id], en.ids.indexOf(id), en.picks[id] || [], false, fl[id])).join('');
}
VIEWS.exam = () => {
  if (EXAMVIEW) return examResultHtml(EXAMVIEW);
  const e = ST.exam;
  if (e) {
    const endAt = e.start + e.durMin * 60000;
    AFTER.fn = () => {
      const tick = () => {
        const rem = endAt - Date.now(), el = document.getElementById('tm');
        if (rem <= 0) { clearInterval(TIMER); TIMER = null; examGo(); return; }
        if (el) { el.textContent = fmtTime(rem); el.parentNode.classList.toggle('low', rem < 300000); }
      };
      tick();
      if (ST.exam) TIMER = setInterval(tick, 1000);
    };
    return '<div class="timer"><span>' + esc(modeLabel(e.mode)) + ' - ' + e.ids.length + ' câu</span><span id="tm">--:--</span></div>' +
      e.ids.map((id, i) => qForm(QBY[id], i, 'exam')).join('') +
      '<div class="row"><button class="btn pri" data-act="examSubmit">Nộp bài</button><button class="btn dng" data-act="examAbort">Hủy</button></div>';
  }
  const wn = reviewIds().length;
  return '<h1>Đề thi thử</h1><div class="card"><h3>Đề đầy đủ</h3><p>60 câu, 90 phút, đạt khi &ge; 75%. Trọng số: Fundamentals 26 / Orchestration 17 / Delivery 10 / Architecture 7. Đồng hồ tính theo giờ bắt đầu, tải lại trang vẫn chạy tiếp.</p><button class="btn pri" data-act="examFull">Bắt đầu đề 60 câu</button></div>' +
    (MOCKS.length ? '<h2>4 đề cố định</h2>' + MOCKS.map(mockCard).join('') : '') +
    '<div class="card"><h3>Luyện theo domain (30 câu)</h3><div class="row"><select id="domSel">' + DOMS.map(d => '<option>' + d + '</option>').join('') + '</select><button class="btn" data-act="examDom">Bắt đầu</button></div></div>' +
    '<div class="card"><h3>Câu sai + câu không chắc</h3><p>' + wn + ' câu đang sai hoặc đã đánh dấu không chắc (lần làm gần nhất).</p><button class="btn" data-act="examWrong"' + (wn ? '' : ' disabled') + '>Luyện câu sai</button></div>' +
    (ST.exams.length ? '<h2>Lịch sử</h2><div class="tw"><table><thead><tr><th>Lúc</th><th>Loại</th><th>Điểm</th><th></th></tr></thead><tbody>' + ST.exams.map((x, i) => [x, i]).reverse().map(([x, i]) =>
      '<tr><td>' + esc(x.start.slice(0, 16).replace('T', ' ')) + '</td><td>' + esc(modeLabel(x.mode)) + '</td><td>' + x.score + '/' + x.total + ' (' + Math.round(100 * x.score / x.total) + '%)</td><td><button data-act="examReview" data-i="' + i + '">Xem lại</button></td></tr>').join('') + '</tbody></table></div>' : '');
};

/* ---------- meo hoc lo ---------- */
function bi(vi, en) { return '<div>' + escBr(vi) + '</div>' + (en ? '<div class="en">' + escBr(en) + '</div>' : ''); }
ACT.meoSearch = el => {
  const t = el.value.trim().toLowerCase();
  document.querySelectorAll('#kwt tbody tr').forEach(r => r.classList.toggle('hide', !!t && !r.dataset.t.includes(t)));
};
VIEWS.meo = () => {
  const M = MEO, P = M.personal || {};
  const list = (a, f) => (a || []).map(f).join('');
  return '<h1>Mẹo học lỏ</h1>' +
    '<h2>Thông tin kỳ thi</h2>' + list(M.examFacts, x => '<div class="card">' + bi(x.vi, x.en) + '</div>') +
    '<h2>Tips làm bài</h2>' + list(M.tips, x => '<div class="card tipbox"><b>' + escBr(x.t) + '</b>' + (x.tEn ? '<div class="en"><b>' + escBr(x.tEn) + '</b></div>' : '') + (x.d ? '<p>' + escBr(x.d) + '</p>' : '') + (x.dEn ? '<p class="en">' + escBr(x.dEn) + '</p>' : '') + '</div>') +
    '<h2>Bảng keyword (' + (M.keywords || []).length + ')</h2><input type="search" placeholder="Tìm keyword..." data-inp="meoSearch" aria-label="Tìm keyword"><div class="tw" style="margin-top:8px"><table id="kwt"><thead><tr><th>Keyword đề bài</th><th>Đáp án (VI)</th><th>EN</th></tr></thead><tbody>' +
    list(M.keywords, x => '<tr data-t="' + esc((x.k + ' ' + x.v + ' ' + (x.en || '')).toLowerCase()) + '"><td>' + esc(x.k) + '</td><td>' + esc(x.v) + '</td><td class="en">' + esc(x.en || '') + '</td></tr>') + '</tbody></table></div>' +
    '<h2>Các cặp hay nhầm</h2>' + list(M.confusion, x => '<div class="card"><b>' + esc(x.a) + ' vs ' + esc(x.b) + '</b>' + bi(x.vi, x.en) + (x.mnVi ? '<div class="expl note"><span class="lb">Mẹo nhớ</span>' + bi(x.mnVi, x.mnEn) + '</div>' : '') + '</div>') +
    '<h2>Mnemonics</h2>' + list(M.mnemonics, x => '<div class="card"><b>' + esc(x.topic) + '</b>' + bi(x.vi, x.en) + '</div>') +
    '<h2>Kiến trúc / observability</h2>' + list(M.arch, x => '<div class="card">' + bi(x.vi, x.en) + '</div>') +
    '<h2>Lỗ hổng cá nhân</h2><div class="card">' + escBr(P.intro || '') + '</div>' +
    (P.misses && P.misses.length ? '<div class="tw"><table><thead><tr><th>Ngày</th><th>Lỗi</th></tr></thead><tbody>' + P.misses.map(m => '<tr><td>' + esc(m.date) + '</td><td>' + esc(m.issue) + '</td></tr>').join('') + '</tbody></table></div>' : '') +
    (P.drill && P.drill.length ? '<h3>Drill</h3><ul>' + P.drill.map(x => '<li>' + esc(x) + '</li>').join('') + '</ul>' : '');
};

/* ---------- progress / export (pure builders take state s) ---------- */
function latestOf(s, id) { const a = s.answers[id]; return a && a.length ? a[a.length - 1] : null; }
function domainStats(s) {
  const r = {};
  DOMS.forEach(d => { r[d] = { right: 0, wrong: 0, total: 0, ratio: 0 }; });
  Object.keys(s.answers).forEach(id => {
    const q = QBY[id], a = latestOf(s, id);
    if (!q || !a) return;
    const x = r[normDom(q.dom4)];
    if (a.correct) x.right++; else x.wrong++;
    x.total++;
  });
  DOMS.forEach(d => { r[d].ratio = r[d].total ? Math.round(1000 * r[d].right / r[d].total) / 1000 : 0; });
  return r;
}
function wrongList(s) {
  const out = [];
  Object.keys(s.answers).forEach(id => {
    const q = QBY[id];
    if (!q) return;
    const last = latestOf(s, id);
    s.answers[id].forEach(a => {
      if (!a.correct) out.push({ id, day: q.day, dom4: normDom(q.dom4), q: q.q, picked: a.picked, correctAnswer: parseAns(q).join(','), time: a.time, examId: a.examId, fixed: !!(last && last.correct) });
    });
  });
  return out.sort((a, b) => a.time < b.time ? 1 : a.time > b.time ? -1 : 0);
}
function buildExport(s, now) {
  const answers = [];
  Object.keys(s.answers).forEach(id => {
    const q = QBY[id];
    s.answers[id].forEach(a => answers.push({ id, picked: a.picked, correct: !!a.correct, correctAnswer: q ? parseAns(q).join(',') : '', time: a.time, examId: a.examId, flag: !!a.flag }));
  });
  answers.sort((a, b) => a.time < b.time ? -1 : a.time > b.time ? 1 : 0);
  return { exportedAt: (now || new Date()).toISOString(), version: 1, state: s, answers, dayScores: s.days, dayRuns: s.dayRuns || [], flagged: flaggedIds(s), exams: s.exams, domainStats: domainStats(s), wrong: wrongList(s), mocks: mockSummary(s) };
}
function mockSummary(s) { const r = {}; MOCKS.forEach(m => { r[m.id] = Object.assign({ day: m.day, title: m.title }, mockBest(s, m.id) || { attempts: 0, best: null, total: m.ids.length }); }); return r; }
function cut(t, n) { t = String(t || '').replace(/\s+/g, ' ').trim(); return t.length > n ? t.slice(0, n - 3) + '...' : t; }
function buildMd(s, now) {
  const ds = domainStats(s), L = [];
  const ids = Object.keys(s.answers).filter(id => QBY[id]);
  const stillWrong = ids.filter(id => !latestOf(s, id).correct);
  L.push('# KCNA progress report', '', 'Exported: ' + (now || new Date()).toISOString(), '', '## Summary', '');
  L.push('- Questions attempted (distinct): ' + ids.length, '- Latest attempt right: ' + (ids.length - stillWrong.length) + ', wrong (not yet fixed): ' + stillWrong.length);
  L.push('- Flagged unsure (latest attempt): ' + flaggedIds(s).length + (flaggedIds(s).length ? ' (' + flaggedIds(s).join(', ') + ')' : ''));
  L.push('- Start date: ' + s.start, '', '### Day scores (last / best)', '');
  Object.keys(s.days).sort((a, b) => a - b).forEach(n => { const d = s.days[n]; L.push('- Day ' + n + ': ' + d.score + '/' + d.total + ' (best ' + d.best + ')'); });
  L.push('', '### Mock exams', '');
  s.exams.forEach(e => L.push('- ' + e.start.slice(0, 16) + ' ' + e.mode + ': ' + e.score + '/' + e.total + ' (' + Math.round(100 * e.score / e.total) + '%)'));
  L.push('', '### Fixed mocks (M1-M4)', '');
  const ms = mockSummary(s);
  Object.keys(ms).forEach(id => { const m = ms[id]; L.push('- ' + id + ' (day ' + m.day + '): ' + (m.attempts ? 'best ' + m.best + '/' + m.total + ' (' + Math.round(100 * m.best / m.total) + '%), ' + m.attempts + ' attempt(s)' : 'not taken')); });
  L.push('', '## Weak domains (lowest ratio first)', '');
  DOMS.filter(d => ds[d].total).sort((a, b) => ds[a].ratio - ds[b].ratio).forEach(d => L.push('- ' + d + ': ' + ds[d].right + '/' + ds[d].total + ' (' + Math.round(100 * ds[d].ratio) + '%)'));
  L.push('', '## Wrong questions (latest attempt wrong)', '');
  stillWrong.forEach(id => {
    const q = QBY[id], a = latestOf(s, id), e = explOf(q), nWrong = s.answers[id].filter(x => !x.correct).length;
    L.push('### ' + id + ' (day ' + q.day + ', ' + normDom(q.dom4) + ', wrong ' + nWrong + 'x)', '', '- Question: ' + cut(q.q, 160), '- Picked: ' + (a.picked || '(blank)'), '- Correct: ' + parseAns(q).join(','),
      '- Explanation: ' + cut(e.text, 260) + (e.vi ? '' : ' [EN]'), '');
  });
  return L.join('\n');
}
function download(name, text, type) {
  const url = URL.createObjectURL(new Blob([text], { type }));
  const a = document.createElement('a');
  a.href = url; a.download = name; document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
ACT.dlJson = () => download('kcna-progress.json', JSON.stringify(buildExport(ST), null, 2), 'application/json');
ACT.dlMd = () => download('kcna-progress.md', buildMd(ST), 'text/markdown');
ACT.reset = () => {
  if (!confirm('Xóa TOÀN BỘ tiến độ trên máy này? Không hoàn tác được.')) return;
  try { localStorage.removeItem(KEY); } catch (e) { /* ignore */ }
  mem = null; ST = loadState(); QS = null; EXAMVIEW = null; HIST = null; saveState(); location.hash = '#home'; rerender();
};
VIEWS.progress = () => {
  const ds = domainStats(ST), wl = wrongList(ST);
  return '<h1>Tiến độ</h1><div class="row"><button class="btn pri" data-act="dlJson">Tải JSON</button><button class="btn pri" data-act="dlMd">Tải Markdown</button><button class="btn dng" data-act="reset">Reset</button></div>' +
    '<p class="muted small">Gửi 2 file này lại để phân tích điểm yếu.</p><h2>Điểm từng ngày</h2><div class="tw"><table><thead><tr><th>Ngày</th><th>Trạng thái</th><th>Gần nhất</th><th>Tốt nhất</th></tr></thead><tbody>' +
    DAYS.map(d => { const x = ST.days[d.n]; return '<tr><td><a href="#day/' + d.n + '">' + d.n + '. ' + esc(d.title) + '</a></td><td>' + dayChip(d.n) + '</td><td>' + (x ? x.score + '/' + x.total : '-') + '</td><td>' + (x ? x.best + '/' + x.total : '-') + '</td></tr>'; }).join('') + '</tbody></table></div>' +
    (MOCKS.length ? '<h2>4 đề cố định</h2><div class="tw"><table><thead><tr><th>Đề</th><th>Ngày</th><th>Số lần</th><th>Tốt nhất</th></tr></thead><tbody>' +
      MOCKS.map(m => { const b = mockBest(ST, m.id); return '<tr><td>' + esc(m.title) + ' (' + esc(m.id) + ')</td><td><a href="#day/' + m.day + '">' + m.day + '</a></td><td>' + (b ? b.attempts : 0) + '</td><td>' + (b ? b.best + '/' + b.total + ' (' + Math.round(100 * b.best / b.total) + '%)' : '-') + '</td></tr>'; }).join('') + '</tbody></table></div>' : '') +
    '<h2>Theo domain</h2><div class="tw"><table><thead><tr><th>Domain</th><th>Đúng</th><th>Sai</th><th>Tỉ lệ</th></tr></thead><tbody>' +
    DOMS.map(d => '<tr><td>' + d + '</td><td>' + ds[d].right + '</td><td>' + ds[d].wrong + '</td><td>' + (ds[d].total ? Math.round(100 * ds[d].ratio) + '%' : '-') + '</td></tr>').join('') + '</tbody></table></div>' +
    '<h2>Câu sai (' + wl.length + ' lần)</h2>' + (wl.length ? '<div class="tw"><table><thead><tr><th>Lúc</th><th>Câu</th><th>Chọn</th><th>Đúng</th><th></th></tr></thead><tbody>' +
      wl.map(w => '<tr><td>' + esc(w.time.slice(0, 16).replace('T', ' ')) + '</td><td>' + esc(w.id) + ': ' + esc(cut(w.q, 90)) + '</td><td>' + esc(w.picked || '-') + '</td><td>' + esc(w.correctAnswer) + '</td><td>' + (w.fixed ? '<span class="chip ok">đã sửa</span>' : '<span class="chip bad">chưa sửa</span>') + '</td></tr>').join('') + '</tbody></table></div>' : '<p class="muted">Chưa có câu sai.</p>');
};

/* ---------- home ---------- */
ACT.setStart = el => { if (el.value) { ST.start = el.value; saveState(); rerender(); } };
VIEWS.home = () => {
  const today = new Date(); today.setHours(0, 0, 0, 0);
  const left = Math.ceil((new Date(2026, 11, 20) - today) / 86400000);
  const done = DAYS.filter(d => dayStatus(d.n).k === 'xong').length;
  const sc = Object.keys(ST.days).map(n => ST.days[n]).filter(x => x.total);
  const avg = sc.length ? Math.round(sc.reduce((a, x) => a + 100 * x.score / x.total, 0) / sc.length) + '%' : '-';
  const sd = new Date(ST.start + 'T00:00:00'), since = Math.floor((today - sd) / 86400000) + 1;
  return '<h1>KCNA 30 ngày</h1><div class="card"><div class="big ' + (left <= 3 ? 'fail' : '') + '">' + (left > 0 ? 'Còn ' + left + ' ngày' : left === 0 ? 'Hôm nay thi!' : 'Đã qua ngày thi') + '</div><div class="muted">Ngày thi: ' + EXAM_DATE + '</div>' +
    '<div class="row small" style="margin-top:8px"><label>Ngày bắt đầu học: <input type="date" value="' + esc(ST.start) + '" data-chg="setStart"></label>' + (since > 0 ? '<span class="muted">Hôm nay là ngày thứ ' + since + '</span>' : '') + '</div></div>' +
    '<div class="stats"><div class="stat"><b>' + done + '/' + DAYS.length + '</b>ngày xong</div><div class="stat"><b>' + avg + '</b>điểm TB quiz ngày</div><div class="stat"><b>' + wrongIds().length + '</b>câu sai chưa sửa</div></div>' +
    '<h2>Về đề thi</h2><div class="card"><div class="stats"><div class="stat"><b>60</b>câu</div><div class="stat"><b>90</b>phút</div><div class="stat"><b>75%</b>để đạt (45/60)</div></div>' +
    '<div class="tw" style="margin-top:8px"><table><thead><tr><th>Domain</th><th>Trọng số</th><th>Câu/đề</th></tr></thead><tbody><tr><td>Kubernetes Fundamentals</td><td>44%</td><td>26</td></tr><tr><td>Container Orchestration</td><td>28%</td><td>17</td></tr><tr><td>Cloud Native App Delivery</td><td>16%</td><td>10</td></tr><tr><td>Cloud Native Architecture</td><td>12%</td><td>7</td></tr></tbody></table></div></div>' +
    '<h2>Đi nhanh</h2><div class="row"><a class="btn pri" href="#days">Học 30 ngày</a><a class="btn" href="#exam">Đề thi thử</a><a class="btn" href="#bank">Ngân hàng đề</a><a class="btn" href="#meo">Mẹo học lỏ</a><a class="btn" href="#progress">Tiến độ</a></div>';
};


/* ---------- router / init ---------- */
function setTab(tab) {
  document.querySelectorAll('#tabs a').forEach(a => a.classList.toggle('on', a.dataset.tab === tab));
}
function route() {
  if (TIMER) { clearInterval(TIMER); TIMER = null; }
  const parts = (location.hash.replace(/^#/, '') || 'home').split('/');
  const name = parts[0] === 'day' ? 'day' : parts[0];
  const view = VIEWS[name] || VIEWS.home;
  const app = document.getElementById('app');
  const tab = name === 'day' ? 'days' : (VIEWS[name] ? name : 'home');
  setTab(tab);
  try {
    app.innerHTML = view(parts[1], parts[2]);
    const af = AFTER.fn; AFTER.fn = null;
    if (af) af();
    fillReview();
  } catch (e) {
    app.innerHTML = '<div class="card"><b>Lỗi hiển thị:</b> ' + esc(e.message) + '</div>';
    if (typeof console !== 'undefined') console.error(e);
  }
  window.scrollTo(0, 0);
}
const AFTER = { fn: null };
function rerender() { const y = window.scrollY; route(); window.scrollTo(0, y); }

function init() {
  const app = document.getElementById('app');
  app.addEventListener('click', ev => {
    const el = ev.target.closest('[data-act]');
    if (el && ACT[el.dataset.act]) ACT[el.dataset.act](el, ev);
  });
  app.addEventListener('change', ev => {
    const el = ev.target.closest('[data-chg]');
    if (el && ACT[el.dataset.chg]) ACT[el.dataset.chg](el, ev);
  });
  app.addEventListener('input', ev => {
    const el = ev.target.closest('[data-inp]');
    if (el && ACT[el.dataset.inp]) ACT[el.dataset.inp](el, ev);
  });
  window.addEventListener('hashchange', () => { QS = null; EXAMVIEW = null; HIST = null; route(); });
  saveState();
  route();
}
if (typeof document !== 'undefined') {
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
}
if (typeof module !== 'undefined') {
  module.exports = { migrateDayRuns, pushDayRun, reviewIds, flaggedIds, addAttempt, runScore, loadState, buildExport, buildMd, mockSummary, mockBest, MOCKS, domainStats, wrongList, examBreakdown, wrongIds, bankFiltered, ST_: () => ST, parseVocab, extractLinks, esc, normDom, parseAns, visibleOpts, gradeQ, explOf, renderMd, slugify, reviewRef, lessonOutline, matchSection, rankSuggest, buildExam, buildDomainSet, shuffle, emptyState, QBY, ALLQ, DOMS, WEIGHTS };
}
