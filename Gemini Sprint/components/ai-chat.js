// Compact bottom-right CScope AI tutor panel (Milestone 2: trace state, Highlight & Ask, rich Markdown).
// h(tag, properties, ...children) creates a React element.
(() => {
  "use strict";
  const { React, Highlight } = CScope;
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

  // Safely render inline `code`, **bold** (including nested `code`), and *italic* without innerHTML.
  function renderBoldChildren(inner, keyPrefix) {
    const codeParts = inner.split(/(`[^`\n]+`)/g);
    return codeParts.map((part, idx) => {
      if (part.startsWith("`") && part.endsWith("`") && part.length > 2) {
        return h("code", { key: `${keyPrefix}-c-${idx}` }, part.slice(1, -1));
      }
      return part;
    });
  }

  function renderInline(text) {
    const tokenRegex = /(`[^`\n]+`|\*\*(?:[^*\n]|\*(?!\*))+\*\*|(?<!\*)\*[^*\s\n](?:[^*\n]*[^*\s\n])?\*(?!\*))/g;
    const parts = String(text || "").split(tokenRegex);
    return parts.map((part, i) => {
      if (!part) return null;
      if (part.startsWith("`") && part.endsWith("`") && part.length > 2) {
        return h("code", { key: i }, part.slice(1, -1));
      }
      if (part.startsWith("**") && part.endsWith("**") && part.length > 4) {
        return h("strong", { key: i }, renderBoldChildren(part.slice(2, -2), i));
      }
      if (part.startsWith("*") && part.endsWith("*") && part.length > 2) {
        return h("em", { key: i }, part.slice(1, -1));
      }
      return part;
    });
  }

  // Parse Markdown blocks (fenced code, headings, lists, blockquotes, paragraphs) into safe React elements.
  function parseMarkdownBlocks(rawText) {
    const normalized = String(rawText || "").replace(/\r\n/g, "\n");
    const segments = normalized.split(/(```[\w+-]*\n[\s\S]*?```)/g);
    const elements = [];
    let keyCounter = 0;

    for (const seg of segments) {
      if (!seg) continue;
      const fenceMatch = seg.match(/^```([\w+-]*)\n([\s\S]*?)```$/);
      if (fenceMatch) {
        const lang = (fenceMatch[1] || "").toLowerCase();
        const codeContent = fenceMatch[2].replace(/\n$/, "");
        const useCSyntax = (!lang || lang === "c" || lang === "cpp" || lang === "h") && typeof Highlight === "function";
        elements.push(
          h("pre", { key: `cb-${keyCounter++}`, className: "ai-code-block" },
            h("code", null, useCSyntax ? h(Highlight, { code: codeContent }) : codeContent)
          )
        );
        continue;
      }

      const lines = seg.split("\n");
      let i = 0;
      while (i < lines.length) {
        const line = lines[i];
        const trimmed = line.trim();
        if (!trimmed) {
          i++;
          continue;
        }

        // Horizontal rule
        if (/^(-{3,}|\*{3,})$/.test(trimmed)) {
          elements.push(h("hr", { key: `hr-${keyCounter++}`, className: "ai-divider" }));
          i++;
          continue;
        }

        // Heading (# .. ####)
        const headingMatch = trimmed.match(/^(#{1,4})\s+(.+)$/);
        if (headingMatch) {
          elements.push(
            h("h4", { key: `hd-${keyCounter++}`, className: "ai-heading" }, renderInline(headingMatch[2]))
          );
          i++;
          continue;
        }

        // Unordered list (- or * or •)
        if (/^\s*[-*•]\s+/.test(line)) {
          const items = [];
          while (i < lines.length && /^\s*[-*•]\s+/.test(lines[i])) {
            items.push(lines[i].replace(/^\s*[-*•]\s+/, "").trim());
            i++;
          }
          elements.push(
            h("ul", { key: `ul-${keyCounter++}`, className: "ai-list" },
              items.map((item, idx) => h("li", { key: idx }, renderInline(item)))
            )
          );
          continue;
        }

        // Ordered list (1. 2. ...)
        if (/^\s*\d+[.)]\s+/.test(line)) {
          const items = [];
          while (i < lines.length && /^\s*\d+[.)]\s+/.test(lines[i])) {
            items.push(lines[i].replace(/^\s*\d+[.)]\s+/, "").trim());
            i++;
          }
          elements.push(
            h("ol", { key: `ol-${keyCounter++}`, className: "ai-list ai-list-ordered" },
              items.map((item, idx) => h("li", { key: idx }, renderInline(item)))
            )
          );
          continue;
        }

        // Blockquote (> ...)
        if (/^\s*>\s?/.test(line)) {
          const quoteLines = [];
          while (i < lines.length && /^\s*>\s?/.test(lines[i])) {
            quoteLines.push(lines[i].replace(/^\s*>\s?/, "").trim());
            i++;
          }
          elements.push(
            h("blockquote", { key: `bq-${keyCounter++}`, className: "ai-quote" },
              renderInline(quoteLines.join(" "))
            )
          );
          continue;
        }

        // Regular paragraph: collect consecutive plain lines
        const paraLines = [];
        while (
          i < lines.length &&
          lines[i].trim() &&
          !/^(#{1,4}\s+|[-*•]\s+|\d+[.)]\s+|>\s?|(-{3,}|\*{3,})$)/.test(lines[i].trim())
        ) {
          paraLines.push(lines[i].trim());
          i++;
        }
        elements.push(
          h("p", { key: `p-${keyCounter++}` }, renderInline(paraLines.join(" ")))
        );
      }
    }

    return elements;
  }

  function MessageBody({ text }) {
    return h("div", { className: "ai-message-body" }, parseMarkdownBlocks(text));
  }

  function formatLineLabel(sel) {
    if (!sel) return "";
    return sel.startLine === sel.endLine
      ? `Line ${sel.startLine}`
      : `Lines ${sel.startLine}–${sel.endLine}`;
  }

  const STARTER_PROMPTS = [
    "Explain what is happening at the current step.",
    "What do the pointers point to right now?",
    "Give me a hint on what the next step will change."
  ];

  const SELECTION_PROMPTS = [
    "Explain what these selected lines do.",
    "How do these lines affect memory?"
  ];

  function AiChat({ code, filename, dirty, traceContext, pendingSelection, onConsumeSelection }) {
    const [open, setOpen] = useState(false);
    const [messages, setMessages] = useState([]);
    const [input, setInput] = useState("");
    const [loading, setLoading] = useState(false);
    const [health, setHealth] = useState(null);
    const [attachedSelection, setAttachedSelection] = useState(null);
    const listRef = useRef(null);
    const inputRef = useRef(null);

    // Adopt a newly requested "Ask CScope AI" editor selection.
    useEffect(() => {
      if (!pendingSelection) return;
      setAttachedSelection({
        text: pendingSelection.text,
        startLine: pendingSelection.startLine,
        endLine: pendingSelection.endLine
      });
      setOpen(true);
      if (typeof onConsumeSelection === "function") onConsumeSelection();
      requestAnimationFrame(() => inputRef.current?.focus({ preventScroll: true }));
    }, [pendingSelection, onConsumeSelection]);

    // Clear attached selection if user switches files.
    useEffect(() => {
      setAttachedSelection(null);
    }, [filename]);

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
    }, [messages, loading, open, attachedSelection]);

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

      const selectionPayload = attachedSelection
        ? {
            text: attachedSelection.text.slice(0, 8000),
            startLine: attachedSelection.startLine,
            endLine: attachedSelection.endLine
          }
        : null;

      const userTurn = {
        id: Date.now() + "-u",
        role: "user",
        text,
        selectionLabel: selectionPayload ? formatLineLabel(selectionPayload) : null
      };
      const historyPayload = messages
        .filter((m) => !m.error)
        .slice(-10)
        .map((m) => ({ role: m.role, text: String(m.text || "").slice(0, 7900) }));

      setMessages((prev) => [...prev, userTurn]);
      if (typeof overrideText !== "string") setInput("");
      setAttachedSelection(null);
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
            selection: selectionPayload,
            trace: dirty ? null : traceContext || null,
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

    const contextSummary = (() => {
      const base = filename || "untitled.c";
      if (dirty) return `${base} · edited (unvisualised)`;
      if (traceContext?.error) return `${base} · Line ${traceContext.errorLine || 1} · error`;
      if (traceContext?.totalSteps > 0) {
        const linePart = traceContext.line ? ` · Line ${traceContext.line}` : "";
        return `${base} · Step ${traceContext.stepNumber}/${traceContext.totalSteps}${linePart}`;
      }
      return base;
    })();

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
            h("span", { className: "ai-context-chip", title: contextSummary }, contextSummary)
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
              h("p", null,
                "Ask about ",
                h("code", null, filename || "your code"),
                dirty
                  ? " — click Visualise anytime to share live memory values, or ask conceptually now."
                  : " — CScope AI sees your current step, pointers, and memory cells."
              ),
              h("div", { className: "ai-starters" },
                (attachedSelection ? SELECTION_PROMPTS : STARTER_PROMPTS).map((prompt) => h("button", {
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
            },
              m.selectionLabel && h("span", { className: "ai-msg-selection-tag" }, m.selectionLabel),
              h(MessageBody, { text: m.text })
            )),
        loading && h("div", { className: "ai-message ai-message-assistant ai-thinking" },
          "Thinking…"
        )
      ),
      attachedSelection && h("div", { className: "ai-selection-tray" },
        h("div", { className: "ai-selection-header" },
          h("span", { className: "ai-selection-badge" }, formatLineLabel(attachedSelection)),
          h("span", { className: "ai-selection-preview" },
            attachedSelection.text.trim().replace(/\s+/g, " ").slice(0, 48),
            attachedSelection.text.trim().length > 48 ? "…" : ""
          ),
          h("button", {
            type: "button",
            className: "ai-selection-clear",
            onClick: () => setAttachedSelection(null),
            "aria-label": "Remove selected code attachment",
            title: "Remove selection"
          }, h(X, { size: 13 }))
        ),
        messages.length > 0 && h("div", { className: "ai-selection-quick" },
          SELECTION_PROMPTS.map((prompt) => h("button", {
            type: "button",
            key: prompt,
            className: "ai-quick-pill",
            disabled: loading,
            onClick: () => sendMessage(prompt)
          }, prompt))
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
          placeholder: attachedSelection
            ? `Ask about ${formatLineLabel(attachedSelection).toLowerCase()}…`
            : "Ask about this C code or step…",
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

  Object.assign(CScope, { AiChat, SparkleIcon });
})();
