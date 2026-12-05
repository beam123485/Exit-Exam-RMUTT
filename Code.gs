/**
 * Exit Exam leaderboard — Google Apps Script backend
 * วางโค้ดนี้ใน Extensions → Apps Script ของ Google Sheet แล้ว Deploy เป็น Web app
 * (Execute as: Me, Who has access: Anyone)
 */
const SHEET = 'scores';
const MODES = ['full', 'sec', 'quick', 'orig', 'wrong'];

function sheet_() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let s = ss.getSheetByName(SHEET);
  if (!s) {
    s = ss.insertSheet(SHEET);
    s.appendRow(['time', 'name', 'uid', 'mode', 'title', 'score', 'total', 'percent', 'seconds', 'reveal']);
    s.setFrozenRows(1);
  }
  return s;
}

function json_(o) {
  return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON);
}

/** รับคะแนนจากเว็บ */
function doPost(e) {
  try {
    const d = JSON.parse(e.postData.contents);
    const name = String(d.name || '').replace(/[\u0000-\u001f<>]/g, '').trim().slice(0, 20);
    const uid = String(d.uid || '').replace(/[^a-zA-Z0-9]/g, '').slice(0, 24);
    const mode = MODES.indexOf(d.mode) >= 0 ? d.mode : null;
    const total = Math.floor(Number(d.total));
    const score = Math.floor(Number(d.score));
    const secs = Math.max(0, Math.floor(Number(d.dur) || 0));
    const reveal = d.reveal ? 1 : 0;

    if (name.length < 2 || uid.length < 8 || !mode) return json_({ ok: false, err: 'invalid' });
    if (!(total >= 1 && total <= 200) || !(score >= 0 && score <= total)) return json_({ ok: false, err: 'invalid' });
    if (mode === 'full' && total !== 100) return json_({ ok: false, err: 'invalid' });
    if (secs < total * 2) return json_({ ok: false, err: 'too_fast' }); // เร็วเกิน 2 วินาที/ข้อ ไม่นับ

    const cache = CacheService.getScriptCache();
    if (cache.get('u' + uid)) return json_({ ok: false, err: 'rate' }); // กันส่งรัว
    cache.put('u' + uid, '1', 10);

    const lock = LockService.getScriptLock();
    lock.waitLock(10000);
    try {
      sheet_().appendRow([new Date(), name, uid, mode, String(d.title || '').slice(0, 60),
        score, total, Math.round(score / total * 1000) / 10, secs, reveal]);
    } finally {
      lock.releaseLock();
    }
    cache.removeAll(['board_full', 'board_total']);
    return json_({ ok: true });
  } catch (err) {
    return json_({ ok: false, err: 'server' });
  }
}

/** ส่งตารางอันดับให้เว็บ: ?board=full หรือ ?board=total */
function doGet(e) {
  const board = (e && e.parameter && e.parameter.board === 'total') ? 'total' : 'full';
  const cache = CacheService.getScriptCache();
  const hit = cache.get('board_' + board);
  if (hit) return json_(JSON.parse(hit));

  const rows = sheet_().getDataRange().getValues().slice(1);
  const by = {};
  rows.forEach(function (r) {
    const t = new Date(r[0]).getTime(), name = String(r[1]), uid = String(r[2]), mode = r[3];
    const score = Number(r[5]), total = Number(r[6]), secs = Number(r[8]), reveal = Number(r[9]);
    if (!uid) return;
    if (board === 'full') {
      if (mode !== 'full' || reveal === 1) return;
      const p = by[uid];
      if (!p) { by[uid] = { name: name, score: score, dur: secs, n: 1, t: t }; return; }
      p.n++; p.name = name;
      if (score > p.score || (score === p.score && secs < p.dur)) { p.score = score; p.dur = secs; p.t = t; }
    } else {
      const q = by[uid] || (by[uid] = { name: name, score: 0, total: 0, n: 0, t: 0 });
      q.name = name; q.score += score; q.total += total; q.n++; q.t = Math.max(q.t, t);
    }
  });
  const list = Object.keys(by).map(function (u) {
    const o = by[u]; o.id = u.slice(-4); return o;
  });
  list.sort(board === 'full'
    ? function (a, b) { return b.score - a.score || a.dur - b.dur; }
    : function (a, b) { return b.score - a.score; });
  const res = { ok: true, board: board, rows: list.slice(0, 100), players: list.length, updated: Date.now() };
  cache.put('board_' + board, JSON.stringify(res), 60);
  return json_(res);
}
