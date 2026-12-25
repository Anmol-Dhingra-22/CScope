const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const vm = require("node:vm");

function loadApi(fetch, apiOrigin = "https://example.onrender.com") {
  const document = { documentElement: { dataset: { apiOrigin } } };
  const src = fs.readFileSync("Post Gemini Sprint/lib/tutor-api.js", "utf8");
  return vm.runInNewContext(src + "\nCScopeTutorApi", { document, fetch, AbortSignal });
}

test("page load starts a single health request shared with the first question", async () => {
  const requests = [];
  let wake;
  const api = loadApi((url, options) => {
    requests.push({ url, options });
    if (url.endsWith("/api/health")) return new Promise(resolve => { wake = resolve; });
    return Response.json({ reply: "Connected" });
  });
  assert.equal(requests.length, 1);
  assert.equal(requests[0].url, "https://example.onrender.com/api/health");
  assert.equal(requests[0].options.body, undefined);
  assert.match(api.notice(null, true), /50 seconds/);
  const reply = api.chat({ message: "hello" }, () => {});
  assert.equal(requests.length, 1);
  wake(Response.json({ status: "ok", geminiConfigured: true }));
  const health = await api.startup;
  assert.match(api.notice(health, true), /50 seconds/);
  assert.equal(api.notice(health, false), "");
  assert.equal((await reply).reply, "Connected");
  assert.equal(requests.length, 2);
  assert.equal(requests[1].url, "https://example.onrender.com/api/chat");
});

test("unconfigured forks never contact the production service", async () => {
  const api = loadApi(() => assert.fail("unexpected request"), "");
  assert.equal((await api.startup).status, "unconfigured");
});
