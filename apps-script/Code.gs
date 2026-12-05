var HEADERS = ["attemptId", "Thời gian", "Tên", "Môn", "Bộ câu hỏi", "Điểm", "%", "Đã làm", "Sai", "Thời gian làm (phút)", "Câu sai", "Câu bỏ trống"];

function doPost(e) {
  var props = PropertiesService.getScriptProperties();
  var r;
  try {
    r = JSON.parse(e.postData.contents);
  } catch (err) {
    return reply({ ok: false, error: "bad json" });
  }
  if (!r || !/^[a-z0-9]{6,40}$/.test(String(r.attemptId)) || !Array.isArray(r.items) || r.items.length > 1000) {
    return reply({ ok: false, error: "bad report" });
  }
  r.subjectId = String(r.subjectId || "x").replace(/[^a-z0-9_-]/gi, "").slice(0, 30) || "x";

  var lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    if (props.getProperty("SAVE_SHEET") !== "false") appendRow(r, props);
    if (props.getProperty("GITHUB_TOKEN") && props.getProperty("GITHUB_REPO")) commitToGithub(r, props);
  } finally {
    lock.releaseLock();
  }
  return reply({ ok: true });
}

function doGet() {
  return reply({ ok: true, service: "mcq-report" });
}

function reply(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}

function getSheet(props) {
  var id = props.getProperty("SHEET_ID");
  var ss = id ? SpreadsheetApp.openById(id) : SpreadsheetApp.getActiveSpreadsheet();
  var sheet = ss.getSheetByName("Reports") || ss.insertSheet("Reports");
  if (sheet.getLastRow() === 0) {
    sheet.appendRow(HEADERS);
    sheet.setFrozenRows(1);
  }
  return sheet;
}

function appendRow(r, props) {
  var sheet = getSheet(props);
  if (sheet.createTextFinder(r.attemptId).matchEntireCell(true).findNext()) return;
  var wrong = [];
  var blank = [];
  r.items.forEach(function (it) {
    if (it[1] === null) blank.push(it[0]);
    else if (it[1] !== it[2]) wrong.push(it[0]);
  });
  var when = Utilities.formatDate(new Date(), Session.getScriptTimeZone(), "yyyy-MM-dd HH:mm:ss");
  sheet.appendRow([
    r.attemptId,
    when,
    String(r.name || "").slice(0, 80),
    String(r.subject || "").slice(0, 80),
    String(r.set || "").slice(0, 120),
    r.correct + "/" + r.total,
    r.scorePct,
    r.answered,
    r.wrong,
    r.durationSec === null ? "" : Math.round(r.durationSec / 6) / 10,
    wrong.join(", "),
    blank.join(", "),
  ]);
}

function commitToGithub(r, props) {
  var day = Utilities.formatDate(new Date(), Session.getScriptTimeZone(), "yyyy-MM-dd");
  var path = "reports/" + r.subjectId + "/" + day + "/" + r.attemptId + ".json";
  var body = { message: "report " + r.subjectId + " " + r.attemptId, content: Utilities.base64Encode(JSON.stringify(r, null, 1), Utilities.Charset.UTF_8) };
  var branch = props.getProperty("GITHUB_BRANCH");
  if (branch) body.branch = branch;
  var res = UrlFetchApp.fetch("https://api.github.com/repos/" + props.getProperty("GITHUB_REPO") + "/contents/" + path, {
    method: "put",
    contentType: "application/json",
    headers: {
      Authorization: "Bearer " + props.getProperty("GITHUB_TOKEN"),
      Accept: "application/vnd.github+json",
      "X-GitHub-Api-Version": "2022-11-28",
    },
    payload: JSON.stringify(body),
    muteHttpExceptions: true,
  });
  var code = res.getResponseCode();
  if (code !== 201 && code !== 200 && code !== 422) {
    console.error("GitHub commit failed", code, res.getContentText().slice(0, 300));
  }
}
