// Only the Pages build sets data-api-origin. Local and Cloud Run use same-origin routes.
const CScopeTutorApi = (() => {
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

  function notice(health, firstQuestion = false) {
    if (health?.geminiConfigured) {
      return firstQuestion ? "Some Gemini replies can take up to 50 seconds. You can keep exploring your code." : "";
    }
    if (!health) return "Starting the tutor… Some questions may take around 50 seconds. Live trace explanations are available now.";
    if (health.status === "offline") return "Can’t reach the tutor. Live trace explanations still work.";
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
      // A structured upstream error still proves the API is awake.
      if (response.status >= 500 && typeof data.detail !== "string") readyUntil = 0;
      throw new Error(typeof data.detail === "string" ? data.detail : "The tutor couldn’t respond. Please try again.");
    }
    return data;
  }

  // Start before React and the editor load. Chat shares the same in-flight
  // request and never sends code or consumes Gemini quota on page load.
  return { check, chat, notice, startup: check() };
})();
