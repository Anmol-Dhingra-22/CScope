// Only the Pages build sets data-api-origin. Local and Cloud Run use same-origin routes.
(() => {
  "use strict";
  const origin = document.documentElement.dataset.apiOrigin;
  const base = origin ?? "";
  let pending;
  let readyUntil = 0;

  function check() {
    if (origin === "") return Promise.resolve({ status: "unconfigured" });
    if (pending) return pending;
    if (Date.now() < readyUntil) return Promise.resolve({ status: "ok", geminiConfigured: true });
    pending = fetch(base + "/api/health", {
      cache: "no-store", credentials: "omit", signal: AbortSignal.timeout(90000)
    }).then(async (response) => {
      if (!response.ok) throw new Error("Health check failed");
      const data = await response.json();
      if (data.status !== "ok") throw new Error("Unexpected health response");
      if (data.geminiConfigured) readyUntil = Date.now() + 12 * 60 * 1000;
      return data;
    }).catch(() => ({ status: "offline" })).finally(() => { pending = null; });
    return pending;
  }

  function notice(health) {
    if (health?.geminiConfigured) return "";
    if (!health) return "Starting CScope AI… The first connection can take about a minute.";
    if (health.status === "offline") return "The AI tutor is offline. You can still run and explore C programs.";
    return "The AI tutor isn’t configured yet. The editor and memory explorer are available.";
  }

  async function chat(payload, setHealth) {
    if (Date.now() >= readyUntil) setHealth(null);
    const health = await check();
    setHealth(health);
    if (!health.geminiConfigured) throw new Error(notice(health));
    let response;
    try {
      response = await fetch(base + "/api/chat", {
        method: "POST", credentials: "omit", redirect: "error",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload), signal: AbortSignal.timeout(60000)
      });
    } catch {
      readyUntil = 0;
      setHealth({ status: "offline" });
      throw new Error("The tutor connection was interrupted. Please try again.");
    }
    const data = await response.json().catch(() => ({}));
    if (!response.ok || typeof data.reply !== "string") {
      if (response.status === 503) readyUntil = 0;
      throw new Error(typeof data.detail === "string" ? data.detail : "The tutor couldn’t respond. Please try again.");
    }
    return data;
  }

  CScope.tutorApi = { check, chat, notice };
})();
