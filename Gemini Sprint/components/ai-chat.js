// Compact bottom-right CScope AI tutor panel.
// h(tag, properties, ...children) creates a React element.
(() => {
  "use strict";
  const { React } = CScope;
  const h = React.createElement;
  const { useEffect, useRef, useState } = CScope.React;
  const { X } = CScope.icons;

  function SparkleIcon({ size = 16 }) {
    return h("svg", {
      width: size,
      height: size,
      viewBox: "0 0 24 24",
      fill: "none",
      stroke: "currentColor",
      strokeWidth: 2,
      strokeLinecap: "round",
      strokeLinejoin: "round",
      "aria-hidden": "true"
    },
      h("path", { d: "M12 3l1.9 5.1L19 10l-5.1 1.9L12 17l-1.9-5.1L5 10l5.1-1.9z" }),
      h("path", { d: "M19 3v4M21 5h-4M5 17v4M7 19H3" })
    );
  }

  function SendIcon({ size = 15 }) {
    return h("svg", {
      width: size,
      height: size,
      viewBox: "0 0 24 24",
      fill: "none",
      stroke: "currentColor",
      strokeWidth: 2,
      strokeLinecap: "round",
      strokeLinejoin: "round",
      "aria-hidden": "true"
    },
      h("path", { d: "M22 2L11 13" }),
      h("path", { d: "M22 2L15 22l-4-9-9-4z" })
    );
  }

  // Render inline **bold** and `code` spans safely without innerHTML.
  function renderInline(text) {
    const parts = text.split(/(`[^`\n]+`|\*\*[^*\n]+\*\*)/g);
    return parts.map((part, i) => {
      if (part.startsWith("`") && part.endsWith("`") && part.length > 2) {
        return h("code", { key: i }, part.slice(1, -1));
      }
      if (part.startsWith("**") && part.endsWith("**") && part.length > 4) {
        return h("strong", { key: i }, part.slice(2, -2));
      }
      return part;
    });
  }

  function MessageBody({ text }) {
    const blocks = String(text || "").split(/\n{2,}/);
    return h("div", { className: "ai-message-body" },
      blocks.map((block, idx) => h("p", { key: idx }, renderInline(block)))
    );
  }

  const STARTER_PROMPTS = [
    "Explain what this program does step by step.",
    "What happens in memory on the key lines here?",
    "Give me a hint on what to watch out for."
  ];

  function AiChat({ code, filename, dirty }) {
    const [open, setOpen] = useState(false);
    const [messages, setMessages] = useState([]);
    const [input, setInput] = useState("");
    const [loading, setLoading] = useState(false);
    const [health, setHealth] = useState(null);
    const listRef = useRef(null);
    const inputRef = useRef(null);

    useEffect(() => {
      if (!open) return;
      inputRef.current?.focus({ preventScroll: true });
      if (health !== null) return;
      let cancelled = false;
      fetch("/api/health")
        .then((res) => (res.ok ? res.json() : Promise.reject(new Error("Health check failed"))))
        .then((data) => {
          if (!cancelled) setHealth(data);
        })
        .catch(() => {
          if (!cancelled) setHealth({ status: "offline", geminiConfigured: false });
        });
      return () => { cancelled = true; };
    }, [open, health]);

    useEffect(() => {
      const el = listRef.current;
      if (el) el.scrollTop = el.scrollHeight;
    }, [messages, loading, open]);

    useEffect(() => {
      if (!open) return;
      function onKeyDown(e) {
        if (e.key === "Escape") setOpen(false);
      }
      window.addEventListener("keydown", onKeyDown);
      return () => window.removeEventListener("keydown", onKeyDown);
    }, [open]);

    async function sendMessage(overrideText) {
      const text = (typeof overrideText === "string" ? overrideText : input).trim();
      if (!text || loading) return;

      const userTurn = { id: Date.now() + "-u", role: "user", text };
      const historyPayload = messages
        .filter((m) => !m.error)
        .slice(-10)
        .map((m) => ({ role: m.role, text: m.text }));

      setMessages((prev) => [...prev, userTurn]);
      if (typeof overrideText !== "string") setInput("");
      setLoading(true);

      try {
        const res = await fetch("/api/chat", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            message: text,
            code,
            filename: filename || "untitled.c",
            dirty: Boolean(dirty),
            history: historyPayload
          })
        });
        const data = await res.json().catch(() => ({}));
        if (!res.ok) {
          throw new Error(data.detail || `Request failed (${res.status})`);
        }
        setMessages((prev) => [
          ...prev,
          { id: Date.now() + "-a", role: "assistant", text: data.reply || "No response received." }
        ]);
      } catch (err) {
        const message = err instanceof Error ? err.message : "Could not reach CScope AI.";
        setMessages((prev) => [
          ...prev,
          { id: Date.now() + "-e", role: "assistant", text: message, error: true }
        ]);
      } finally {
        setLoading(false);
      }
    }

    if (!open) {
      return h("button", {
        type: "button",
        className: "ai-launcher",
        onClick: () => setOpen(true),
        "aria-label": "Open CScope AI tutor",
        title: "Ask CScope AI"
      },
        h(SparkleIcon, { size: 17 }),
        h("span", null, "CScope AI")
      );
    }

    return h("section", {
      className: "ai-panel",
      role: "dialog",
      "aria-label": "CScope AI tutor"
    },
      h("header", { className: "ai-panel-header" },
        h("div", { className: "ai-panel-title" },
          h("span", { className: "ai-badge" }, h(SparkleIcon, { size: 14 })),
          h("div", null,
            h("strong", null, "CScope AI"),
            h("span", { className: "ai-context-chip" },
              filename || "untitled.c",
              dirty ? " · edited" : ""
            )
          )
        ),
        h("button", {
          type: "button",
          className: "ai-close-btn",
          onClick: () => setOpen(false),
          "aria-label": "Minimise CScope AI",
          title: "Minimise"
        }, h(X, { size: 16 }))
      ),
      health && !health.geminiConfigured && h("div", { className: "ai-status-banner" },
        health.status === "offline"
          ? "Backend not reachable. Start the CScope server to use AI."
          : "Server is running, but GEMINI_API_KEY is not set in .env yet."
      ),
      h("div", { className: "ai-messages", ref: listRef },
        messages.length === 0
          ? h("div", { className: "ai-empty" },
              h("p", null, "Ask about ", h("code", null, filename || "your code"), " — pointers, loops, memory, or why a value changes."),
              h("div", { className: "ai-starters" },
                STARTER_PROMPTS.map((prompt) => h("button", {
                  type: "button",
                  key: prompt,
                  className: "ai-starter-btn",
                  onClick: () => sendMessage(prompt)
                }, prompt))
              )
            )
          : messages.map((m) => h("div", {
              key: m.id,
              className: `ai-message ai-message-${m.role}${m.error ? " ai-message-error" : ""}`
            }, h(MessageBody, { text: m.text }))),
        loading && h("div", { className: "ai-message ai-message-assistant ai-thinking" },
          "Thinking…"
        )
      ),
      h("form", {
        className: "ai-input-form",
        onSubmit: (e) => {
          e.preventDefault();
          sendMessage();
        }
      },
        h("textarea", {
          ref: inputRef,
          className: "ai-input",
          rows: 1,
          maxLength: 2000,
          value: input,
          placeholder: "Ask about this C code…",
          "aria-label": "Ask CScope AI",
          onChange: (e) => setInput(e.target.value),
          onKeyDown: (e) => {
            if (e.key === "Enter" && !e.shiftKey) {
              e.preventDefault();
              sendMessage();
            }
          }
        }),
        h("button", {
          type: "submit",
          className: "ai-send-btn",
          disabled: loading || !input.trim(),
          "aria-label": "Send message"
        }, h(SendIcon, { size: 15 }))
      )
    );
  }

  Object.assign(CScope, { AiChat });
})();
