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
  delete r.name;

  var token = props.getProperty("GITHUB_TOKEN");
  var repo = props.getProperty("GITHUB_REPO");
  if (!token || !repo) return reply({ ok: false, error: "not configured" });

  var day = Utilities.formatDate(new Date(), Session.getScriptTimeZone(), "yyyy-MM-dd");
  var path = "reports/" + r.subjectId + "/" + day + "/" + r.attemptId + ".json";
  var body = {
    message: "report " + r.subjectId + " " + r.attemptId,
    content: Utilities.base64Encode(JSON.stringify(r, null, 1), Utilities.Charset.UTF_8),
  };
  var branch = props.getProperty("GITHUB_BRANCH");
  if (branch) body.branch = branch;

  var res = UrlFetchApp.fetch("https://api.github.com/repos/" + repo + "/contents/" + path, {
    method: "put",
    contentType: "application/json",
    headers: {
      Authorization: "Bearer " + token,
      Accept: "application/vnd.github+json",
      "X-GitHub-Api-Version": "2022-11-28",
    },
    payload: JSON.stringify(body),
    muteHttpExceptions: true,
  });
  var code = res.getResponseCode();
  if (code !== 201 && code !== 200 && code !== 422) {
    console.error("GitHub commit failed", code, res.getContentText().slice(0, 300));
    return reply({ ok: false, error: "github " + code });
  }
  return reply({ ok: true });
}

function doGet() {
  return reply({ ok: true, service: "mcq-report" });
}

function reply(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}
