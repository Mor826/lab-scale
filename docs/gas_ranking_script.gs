// 『ラボ・スケール（LAB SCALE）』歴代室長番付用 Google Apps Script
// 使い方：新規Googleスプレッドシートの「拡張機能 → Apps Script」に貼り付けて「ウェブアプリ（アクセス: 全員）」でデプロイ

const SHEET_NAME = 'ranking';

function getOrCreateSheet() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let sh = ss.getSheetByName(SHEET_NAME);
  if (!sh) {
    sh = ss.insertSheet(SHEET_NAME);
    sh.appendRow(['timestamp', 'name', 'score', 'profit', 'ending', 'difficulty', 'kpiDone', 'cid']);
  }
  return sh;
}

function jsonOut(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}

function doGet(e) {
  try {
    const sh = getOrCreateSheet();
    const limit = Math.min(50, Math.max(5, Number((e && e.parameter && e.parameter.limit) || 20)));
    const rows = sh.getDataRange().getValues();
    const items = [];
    for (let i = 1; i < rows.length; i++) {
      const r = rows[i];
      if (!r[1]) continue;
      items.push({
        date: String(r[0]).slice(0, 10),
        name: String(r[1]),
        score: Number(r[2]) || 0,
        profit: String(r[3]),
        ending: String(r[4]),
        difficulty: String(r[5] || 'NORMAL'),
        kpiDone: Number(r[6]) || 0
      });
    }
    items.sort((a, b) => b.score - a.score);
    return jsonOut({ ok: true, items: items.slice(0, limit) });
  } catch (err) {
    return jsonOut({ ok: false, error: String(err) });
  }
}

function doPost(e) {
  try {
    const data = JSON.parse((e && e.postData && e.postData.contents) || '{}');
    const name = String(data.name || '名無しの室長').trim().slice(0, 14);
    const score = Math.max(0, Math.min(99999, Math.round(Number(data.score) || 0)));
    const profit = String(data.profit || '0.0').slice(0, 8);
    const ending = String(data.ending || '').slice(0, 24);
    const diff = data.difficulty === 'HARD' ? 'HARD' : 'NORMAL';
    const kpiDone = Math.max(0, Math.min(3, Number(data.kpiDone) || 0));
    const cid = String(data.cid || '').slice(0, 24);

    const sh = getOrCreateSheet();
    sh.appendRow([new Date().toISOString(), name, score, profit, ending, diff, kpiDone, cid]);
    return jsonOut({ ok: true });
  } catch (err) {
    return jsonOut({ ok: false, error: String(err) });
  }
}
