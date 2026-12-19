// CScope AI tutor: shared controller, compact floating chat, and expanded right-hand workspace (Milestone 3).
// h(tag, properties, ...children) creates a React element.
(() => {
  "use strict";
  const { React, Highlight } = CScope;
  const h = React.createElement;
  const { useCallback, useEffect, useMemo, useRef, useState } = CScope.React;
  const { ArrowRight, CornerDownRight, Layers3, MemoryStick, RotateCcw, X } = CScope.icons;

  // CScope's {·} braces-and-dot mark in pure currentColor (no background box).
  function CScopeLogoIcon({ size = 18 }) {
    return h("svg", {
      width: size,
      height: size,
      viewBox: "0 0 24 24",
      fill: "none",
      stroke: "currentColor",
      strokeWidth: 2.25,
      strokeLinecap: "round",
      strokeLinejoin: "round",
      "aria-hidden": "true"
    },
      h("path", { d: "M8 3H7a2 2 0 0 0-2 2v5a2 2 0 0 1-2 2 2 2 0 0 1 2 2v5c0 1.1.9 2 2 2h1" }),
      h("path", { d: "M16 21h1a2 2 0 0 0 2-2v-5c0-1.1.9-2 2-2a2 2 0 0 1-2-2V5a2 2 0 0 0-2-2h-1" }),
      h("circle", { cx: "12", cy: "12", r: "2.1", fill: "currentColor", stroke: "none" })
    );
  }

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

  function ExpandIcon({ size = 15 }) {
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
      h("polyline", { points: "15 3 21 3 21 9" }),
      h("polyline", { points: "9 21 3 21 3 15" }),
      h("line", { x1: "21", y1: "3", x2: "14", y2: "10" }),
      h("line", { x1: "3", y1: "21", x2: "10", y2: "14" })
    );
  }

  function CollapseIcon({ size = 15 }) {
    return h("svg", {
      width: size,
      height: size,
      viewBox: "0 0 24 24",
      fill: "none",
      stroke: "currentColor",
      strokeWidth: 2.1,
      strokeLinecap: "round",
      strokeLinejoin: "round",
      "aria-hidden": "true"
    },
      h("polyline", { points: "4 14 10 14 10 20" }),
      h("polyline", { points: "20 10 14 10 14 4" }),
      h("line", { x1: "14", y1: "10", x2: "21", y2: "3" }),
      h("line", { x1: "3", y1: "21", x2: "10", y2: "14" })
    );
  }

  function MinimiseIcon({ size = 15 }) {
    return h("svg", {
      width: size,
      height: size,
      viewBox: "0 0 24 24",
      fill: "none",
      stroke: "currentColor",
      strokeWidth: 2.1,
      strokeLinecap: "round",
      strokeLinejoin: "round",
      "aria-hidden": "true"
    },
      h("line", { x1: "5", y1: "12", x2: "19", y2: "12" })
    );
  }

  // Option A quiet IDE window-control cluster: [ ↺ Reset ] [ ⤢ / ⤡ Split ] [ — Minimise ]
  function AiWindowControls({ canReset, hasHistory, loading, expanded, onReset, onToggleExpand, onMinimise }) {
    const [confirming, setConfirming] = useState(false);

    useEffect(() => {
      if (!confirming) return;
      const timer = setTimeout(() => setConfirming(false), 2500);
      return () => clearTimeout(timer);
    }, [confirming]);

    useEffect(() => {
      if (!canReset) setConfirming(false);
    }, [canReset]);

    return h("div", { className: "ai-window-controls" },
      h("button", {
        type: "button",
        className: `ai-ctrl-btn ${confirming ? "is-confirming" : ""}`,
        disabled: !canReset || loading,
        onClick: () => {
          if (hasHistory && !confirming) {
            setConfirming(true);
            return;
          }
          setConfirming(false);
          onReset();
        },
        "aria-label": confirming ? "Confirm reset chat" : "Reset CScope AI chat",
        title: confirming ? "Click again to clear chat" : "Reset chat"
      },
        confirming
          ? h("span", { className: "ai-confirm-label" }, "Clear?")
          : h(RotateCcw, { size: 14 })
      ),
      h("button", {
        type: "button",
        className: "ai-ctrl-btn",
        onClick: onToggleExpand,
        "aria-label": expanded ? "Return to compact chat" : "Expand to workspace",
        title: expanded ? "Return to compact chat" : "Expand to workspace"
      }, expanded ? h(CollapseIcon, { size: 14 }) : h(ExpandIcon, { size: 14 })),
      h("button", {
        type: "button",
        className: "ai-ctrl-btn",
        onClick: onMinimise,
        "aria-label": "Minimise CScope AI",
        title: "Minimise to CScope AI button"
      }, h(MinimiseIcon, { size: 15 }))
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

        if (/^(-{3,}|\*{3,})$/.test(trimmed)) {
          elements.push(h("hr", { key: `hr-${keyCounter++}`, className: "ai-divider" }));
          i++;
          continue;
        }

        const headingMatch = trimmed.match(/^(#{1,4})\s+(.+)$/);
        if (headingMatch) {
          elements.push(
            h("h4", { key: `hd-${keyCounter++}`, className: "ai-heading" }, renderInline(headingMatch[2]))
          );
          i++;
          continue;
        }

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
    { text: "Show me an interactive visualisation of how pointers and values change in this program.", preferViz: true },
    { text: "Explain what is happening at the current step.", preferViz: false },
    { text: "Give me a hint on what the next step will change.", preferViz: false }
  ];

  const SELECTION_PROMPTS = [
    { text: "Explain what these selected lines do.", preferViz: false },
    { text: "Visualise how these selected lines change memory step by step.", preferViz: true }
  ];

  const WORKSPACE_VIZ_PRESETS = [
    {
      icon: CornerDownRight,
      title: "Visualise pointer targets & reassignments",
      desc: "Watch pointer arrows move and target variables update step by step.",
      prompt: "Show me an interactive step-by-step visualisation of how the pointers and target variables change in this program."
    },
    {
      icon: MemoryStick,
      title: "Walk through array / heap memory",
      desc: "Inspect contiguous cells, indices, addresses, and value changes.",
      prompt: "Visualise how memory cells, indices, or heap allocations evolve step by step in this program."
    },
    {
      icon: Layers3,
      title: "Diagram call stack & frames",
      desc: "See function calls, parameters, and return values across stack frames.",
      prompt: "Visualise the stack frames, local variables, and call flow of this program step by step."
    }
  ];

  const VISUAL_INTENT_RE = /\b(visuali[sz]e|visuali[sz]ation|visually|diagram|draw|animate|illustrate|interactive\s+(?:view|walkthrough|diagram|trace)|show\s+me\s+what\s+happens\s+when)\b/i;

  // Shared state hook instantiated once in Home so compact <-> expanded transitions never lose state.
  function useAiTutor({
    code,
    filename,
    dirty,
    traceContext,
    pendingSelection,
    onConsumeSelection,
    view,
    setView
  }) {
    const [open, setOpen] = useState(false);
    const [expanded, setExpanded] = useState(false);
    const [workspaceTab, setWorkspaceTab] = useState("visualiser");
    const [messages, setMessages] = useState([]);
    const [activeVizMsgId, setActiveVizMsgId] = useState(null);
    const [vizStepMap, setVizStepMap] = useState({});
    const [input, setInput] = useState("");
    const [loading, setLoading] = useState(false);
    const [loadingViz, setLoadingViz] = useState(false);
    const [health, setHealth] = useState(null);
    const [attachedSelection, setAttachedSelection] = useState(null);

    // Adopt a newly requested "Ask CScope AI" editor selection.
    useEffect(() => {
      if (!pendingSelection) return;
      setAttachedSelection({
        text: pendingSelection.text,
        startLine: pendingSelection.startLine,
        endLine: pendingSelection.endLine
      });
      if (!expanded) setOpen(true);
      if (typeof onConsumeSelection === "function") onConsumeSelection();
    }, [pendingSelection, onConsumeSelection, expanded]);

    // Clear attached selection if user switches files.
    useEffect(() => {
      setAttachedSelection(null);
    }, [filename]);

    // Check backend health once opened or expanded.
    useEffect(() => {
      if (!open && !expanded) return;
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
    }, [open, expanded, health]);

    const vizMessages = useMemo(
      () => messages.filter((m) => m.role === "assistant" && m.visualisation),
      [messages]
    );

    const activeVizEntry = useMemo(() => {
      if (!vizMessages.length) return null;
      return vizMessages.find((m) => m.id === activeVizMsgId) || vizMessages[vizMessages.length - 1];
    }, [vizMessages, activeVizMsgId]);

    const activeVizStepIndex = activeVizEntry ? (vizStepMap[activeVizEntry.id] ?? 0) : 0;

    const setActiveVizStepIndex = useCallback((nextIdx) => {
      if (!activeVizEntry) return;
      setVizStepMap((prev) => ({ ...prev, [activeVizEntry.id]: nextIdx }));
    }, [activeVizEntry]);

    const stepActiveViz = useCallback((delta) => {
      const steps = activeVizEntry?.visualisation?.steps;
      if (!Array.isArray(steps) || !steps.length) return;
      setVizStepMap((prev) => {
        const cur = prev[activeVizEntry.id] ?? 0;
        const clamped = Math.max(0, Math.min(steps.length - 1, cur + delta));
        return clamped === cur ? prev : { ...prev, [activeVizEntry.id]: clamped };
      });
    }, [activeVizEntry]);

    const expandToWorkspace = useCallback((targetMsgId = null, tab = null) => {
      if (targetMsgId) setActiveVizMsgId(targetMsgId);
      const defaultTab = (targetMsgId || activeVizEntry || messages.length === 0) ? "visualiser" : "chat";
      setWorkspaceTab(tab || defaultTab);
      setExpanded(true);
      setOpen(true);
      if (view !== "workspace" && typeof setView === "function") {
        setView("workspace");
      }
    }, [activeVizEntry, messages.length, view, setView]);

    const collapseToCompact = useCallback(() => {
      setExpanded(false);
      setOpen(true);
    }, []);

    const minimiseAll = useCallback(() => {
      setExpanded(false);
      setOpen(false);
    }, []);

    const resetChat = useCallback(() => {
      setMessages([]);
      setActiveVizMsgId(null);
      setVizStepMap({});
      setInput("");
      setAttachedSelection(null);
      setWorkspaceTab("visualiser");
    }, []);

    const sendMessage = useCallback(async (overrideText, options = {}) => {
      const text = (typeof overrideText === "string" ? overrideText : input).trim();
      if (!text || loading) return;

      const preferViz = Boolean(options.preferVisualisation) || VISUAL_INTENT_RE.test(text);
      const reqFilename = filename || "untitled.c";
      const reqCode = code;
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
      if (expanded && !preferViz && !activeVizEntry) {
        setWorkspaceTab("chat");
      }
      setLoading(true);
      setLoadingViz(preferViz);

      try {
        const res = await fetch("/api/chat", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            message: text,
            code: reqCode,
            filename: reqFilename,
            dirty: Boolean(dirty),
            preferVisualisation: preferViz,
            selection: selectionPayload,
            trace: dirty ? null : traceContext || null,
            history: historyPayload
          })
        });
        const data = await res.json().catch(() => ({}));
        if (!res.ok) {
          throw new Error(data.detail || `Request failed (${res.status})`);
        }

        const normaliser = CScope.normaliseVisualisation;
        const validatedViz = data.visualisation && typeof normaliser === "function"
          ? normaliser(data.visualisation)
          : null;
        const hadVizFallback = Boolean(data.visualisationFallback) || Boolean(data.visualisation && !validatedViz);
        const msgId = Date.now() + "-a";

        setMessages((prev) => [
          ...prev,
          {
            id: msgId,
            role: "assistant",
            text: data.reply || "No response received.",
            visualisation: validatedViz,
            visualisationFallback: hadVizFallback,
            sourceFilename: reqFilename,
            sourceCode: reqCode
          }
        ]);

        if (validatedViz) {
          setActiveVizMsgId(msgId);
          setVizStepMap((prev) => ({ ...prev, [msgId]: 0 }));
          setWorkspaceTab("visualiser");
          setExpanded(true);
          setOpen(true);
          if (view !== "workspace" && typeof setView === "function") {
            setView("workspace");
          }
        } else if (expanded && !activeVizEntry) {
          setWorkspaceTab("chat");
        }
      } catch (err) {
        const message = err instanceof Error ? err.message : "Could not reach CScope AI.";
        setMessages((prev) => [
          ...prev,
          { id: Date.now() + "-e", role: "assistant", text: message, error: true }
        ]);
      } finally {
        setLoading(false);
        setLoadingViz(false);
      }
    }, [
      input, loading, attachedSelection, messages, code, filename,
      dirty, traceContext, view, setView, expanded, activeVizEntry
    ]);

    const contextSummary = useMemo(() => {
      const base = filename || "untitled.c";
      if (dirty) return `${base} · edited (unvisualised)`;
      if (traceContext?.error) return `${base} · Line ${traceContext.errorLine || 1} · error`;
      if (traceContext?.totalSteps > 0) {
        const linePart = traceContext.line ? ` · Line ${traceContext.line}` : "";
        return `${base} · Step ${traceContext.stepNumber}/${traceContext.totalSteps}${linePart}`;
      }
      return base;
    }, [filename, dirty, traceContext]);

    const currentFileLabel = filename || "untitled.c";
    const isVizFileMismatch = Boolean(
      activeVizEntry?.sourceFilename && activeVizEntry.sourceFilename !== currentFileLabel
    );
    const isVizCodeStale = Boolean(
      !isVizFileMismatch &&
      (dirty || (activeVizEntry?.sourceCode !== undefined && activeVizEntry.sourceCode !== code))
    );

    // Highlighted C editor line corresponding to the active visualiser step (only when same file & unedited Live Trace).
    const activeVizCodeLine = useMemo(() => {
      if (
        !expanded ||
        workspaceTab !== "visualiser" ||
        !activeVizEntry?.visualisation ||
        isVizFileMismatch ||
        isVizCodeStale
      ) {
        return null;
      }
      const viz = activeVizEntry.visualisation;
      if (viz.source !== "live_trace") return null;
      const idx = Math.max(0, Math.min(viz.steps.length - 1, activeVizStepIndex));
      return viz.steps[idx]?.line || null;
    }, [expanded, workspaceTab, activeVizEntry, activeVizStepIndex, isVizFileMismatch, isVizCodeStale]);

    return {
      open,
      setOpen,
      expanded,
      setExpanded,
      workspaceTab,
      setWorkspaceTab,
      messages,
      vizMessages,
      activeVizEntry,
      activeVizMsgId,
      setActiveVizMsgId,
      activeVizStepIndex,
      setActiveVizStepIndex,
      stepActiveViz,
      activeVizCodeLine,
      isVizFileMismatch,
      isVizCodeStale,
      input,
      setInput,
      loading,
      loadingViz,
      health,
      attachedSelection,
      setAttachedSelection,
      contextSummary,
      filename,
      code,
      dirty,
      expandToWorkspace,
      collapseToCompact,
      minimiseAll,
      resetChat,
      sendMessage
    };
  }

  function SelectionTray({ attachedSelection, onClear, hasMessages, loading, onSendPrompt }) {
    if (!attachedSelection) return null;
    return h("div", { className: "ai-selection-tray" },
      h("div", { className: "ai-selection-header" },
        h("span", { className: "ai-selection-badge" }, formatLineLabel(attachedSelection)),
        h("span", { className: "ai-selection-preview" },
          attachedSelection.text.trim().replace(/\s+/g, " ").slice(0, 52),
          attachedSelection.text.trim().length > 52 ? "…" : ""
        ),
        h("button", {
          type: "button",
          className: "ai-selection-clear",
          onClick: onClear,
          "aria-label": "Remove selected code attachment",
          title: "Remove selection"
        }, h(X, { size: 13 }))
      ),
      hasMessages && h("div", { className: "ai-selection-quick" },
        SELECTION_PROMPTS.map((item) => h("button", {
          type: "button",
          key: item.text,
          className: "ai-quick-pill",
          disabled: loading,
          onClick: () => onSendPrompt(item.text, { preferVisualisation: item.preferViz })
        }, item.text))
      )
    );
  }

  function MessageList({ messages, loading, filename, dirty, attachedSelection, onSendPrompt, onOpenViz, listRef }) {
    return h("div", { className: "ai-messages", ref: listRef },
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
              (attachedSelection ? SELECTION_PROMPTS : STARTER_PROMPTS).map((item) => h("button", {
                type: "button",
                key: item.text,
                className: `ai-starter-btn ${item.preferViz ? "is-viz-starter" : ""}`,
                onClick: () => onSendPrompt(item.text, { preferVisualisation: item.preferViz })
              },
                item.preferViz && h(SparkleIcon, { size: 13 }),
                h("span", null, item.text)
              ))
            )
          )
        : messages.map((m) => h("div", {
            key: m.id,
            className: `ai-message ai-message-${m.role}${m.error ? " ai-message-error" : ""}`
          },
            m.selectionLabel && h("span", { className: "ai-msg-selection-tag" }, m.selectionLabel),
            h(MessageBody, { text: m.text }),
            m.visualisation && h("button", {
              type: "button",
              className: "ai-msg-viz-card",
              onClick: () => onOpenViz(m.id)
            },
              h("div", { className: "ai-msg-viz-info" },
                h("span", { className: "ai-msg-viz-kicker" },
                  m.visualisation.source === "live_trace" ? "LIVE TRACE VISUALISATION" : "ILLUSTRATIVE VISUALISATION"
                ),
                h("strong", null, m.visualisation.title),
                h("small", null,
                  m.sourceFilename
                    ? `${m.sourceFilename} · ${m.visualisation.steps.length} interactive steps`
                    : `${m.visualisation.steps.length} interactive steps`
                )
              ),
              h("span", { className: "ai-msg-viz-open" }, "Explore", h(ArrowRight, { size: 14 }))
            ),
            m.visualisationFallback && h("span", { className: "ai-msg-fallback-note" },
              "Interactive diagram unavailable for this reply — showing text explanation instead."
            )
          )),
      loading && h("div", { className: "ai-message ai-message-assistant ai-thinking" },
        "Thinking…"
      )
    );
  }

  // Compact bottom-right launcher + floating chat panel (shown when not in expanded workspace view).
  function AiCompactOverlay({ tutor }) {
    const {
      open, setOpen, messages, vizMessages, input, setInput,
      loading, health, attachedSelection, setAttachedSelection,
      contextSummary, filename, dirty, expandToWorkspace, minimiseAll, resetChat, sendMessage
    } = tutor;

    const listRef = useRef(null);
    const inputRef = useRef(null);

    useEffect(() => {
      if (open) inputRef.current?.focus({ preventScroll: true });
    }, [open, attachedSelection]);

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
    }, [open, setOpen]);

    if (!open) {
      return h("button", {
        type: "button",
        className: "ai-launcher",
        onClick: () => setOpen(true),
        "aria-label": "Open CScope AI tutor",
        title: "Ask CScope AI"
      },
        h(CScopeLogoIcon, { size: 19 }),
        h("span", null, "CScope AI"),
        vizMessages.length > 0 && h("span", { className: "ai-launcher-badge" }, vizMessages.length)
      );
    }

    return h("section", {
      className: "ai-panel",
      role: "dialog",
      "aria-label": "CScope AI tutor"
    },
      h("header", { className: "ai-panel-header" },
        h("div", { className: "ai-panel-title" },
          h("span", { className: "ai-badge" }, h(CScopeLogoIcon, { size: 16 })),
          h("div", null,
            h("strong", null, "CScope AI"),
            h("span", { className: "ai-context-chip", title: contextSummary }, contextSummary)
          )
        ),
        h(AiWindowControls, {
          canReset: messages.length > 0 || Boolean(input.trim()) || Boolean(attachedSelection),
          hasHistory: messages.length > 0,
          loading,
          expanded: false,
          onReset: resetChat,
          onToggleExpand: () => expandToWorkspace(),
          onMinimise: minimiseAll
        })
      ),
      health && !health.geminiConfigured && h("div", { className: "ai-status-banner" },
        health.status === "offline"
          ? "Backend not reachable. Start the CScope server to use AI."
          : "Server is running, but GEMINI_API_KEY is not set in .env yet."
      ),
      h(MessageList, {
        messages,
        loading,
        filename,
        dirty,
        attachedSelection,
        onSendPrompt: sendMessage,
        onOpenViz: (msgId) => expandToWorkspace(msgId, "visualiser"),
        listRef
      }),
      h(SelectionTray, {
        attachedSelection,
        onClear: () => setAttachedSelection(null),
        hasMessages: messages.length > 0,
        loading,
        onSendPrompt: sendMessage
      }),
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
            : "Ask a question or say 'Visualise…'",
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

  // Expanded right-hand AI workspace inside .workspace-grid (matches Rough Mockup2.webp).
  function AiExpandedWorkspace({ tutor, closing = false, onSelectAddress, onJumpTraceStep }) {
    const {
      workspaceTab, setWorkspaceTab, messages, vizMessages,
      activeVizEntry, setActiveVizMsgId, activeVizStepIndex, setActiveVizStepIndex,
      isVizFileMismatch, isVizCodeStale,
      input, setInput, loading, loadingViz, health, attachedSelection, setAttachedSelection,
      contextSummary, filename, dirty, collapseToCompact, minimiseAll, resetChat, sendMessage
    } = tutor;

    const { AiVisualiser } = CScope;
    const chatListRef = useRef(null);
    const followupInputRef = useRef(null);
    const [showReplyNote, setShowReplyNote] = useState(true);

    useEffect(() => {
      if (attachedSelection) {
        followupInputRef.current?.focus({ preventScroll: true });
      }
    }, [attachedSelection]);

    useEffect(() => {
      if (workspaceTab === "chat" && chatListRef.current) {
        chatListRef.current.scrollTop = chatListRef.current.scrollHeight;
      }
    }, [workspaceTab, messages, loading]);

    const latestAssistantMsg = useMemo(() => {
      for (let i = messages.length - 1; i >= 0; i--) {
        if (messages[i].role === "assistant") return messages[i];
      }
      return null;
    }, [messages]);

    const activeViz = activeVizEntry?.visualisation || null;
    const followUpSuggestions = useMemo(() => {
      if (activeViz?.followUps?.length) return activeViz.followUps;
      return [
        "What would change if we assigned *p = y instead of p = &y?",
        "Check my understanding: ask me to predict the next step."
      ];
    }, [activeViz]);

    return h("section", {
      className: `ai-expanded-workspace ${closing ? "is-closing" : ""}`,
      "aria-hidden": closing ? "true" : void 0,
      "aria-label": "CScope AI Interactive Workspace"
    },
      /* Top Bar with quiet Option A window controls */
      h("header", { className: "ai-workspace-topbar" },
        h("div", { className: "ai-panel-title" },
          h("span", { className: "ai-badge" }, h(CScopeLogoIcon, { size: 16 })),
          h("div", null,
            h("strong", null, "CScope AI"),
            h("span", { className: "ai-context-chip", title: contextSummary }, contextSummary)
          )
        ),
        h("div", { className: "ai-workspace-right" },
          messages.length > 0 && h("div", { className: "ai-workspace-tabs" },
            h("button", {
              type: "button",
              className: `ai-ws-tab ${workspaceTab === "visualiser" ? "is-active" : ""}`,
              onClick: () => setWorkspaceTab("visualiser")
            }, "Visualiser"),
            h("button", {
              type: "button",
              className: `ai-ws-tab ${workspaceTab === "chat" ? "is-active" : ""}`,
              onClick: () => setWorkspaceTab("chat")
            },
              "Chat",
              h("span", { className: "ai-ws-tab-count" }, messages.length)
            )
          ),
          messages.length > 0 && h("span", { className: "ai-header-divider", "aria-hidden": "true" }),
          h(AiWindowControls, {
            canReset: messages.length > 0 || Boolean(input.trim()) || Boolean(attachedSelection),
            hasHistory: messages.length > 0,
            loading,
            expanded: true,
            onReset: resetChat,
            onToggleExpand: collapseToCompact,
            onMinimise: minimiseAll
          })
        )
      ),

      health && !health.geminiConfigured && h("div", { className: "ai-status-banner" },
        health.status === "offline"
          ? "Backend not reachable. Start the CScope server to use AI."
          : "Server is running, but GEMINI_API_KEY is not set in .env yet."
      ),

      /* Upper Stage: Interactive Visualiser OR Chat Thread */
      h("div", { className: "ai-workspace-stage" },
        workspaceTab === "visualiser"
          ? activeViz
            ? h("div", { className: "ai-stage-viz-wrap" },
                activeVizEntry?.text && h("div", { className: "ai-stage-tutor-note" },
                  h("div", { className: "ai-stage-note-header" },
                    h("span", null,
                      h(SparkleIcon, { size: 12 }),
                      " Tutor overview"
                    ),
                    h("button", {
                      type: "button",
                      className: "ai-stage-note-toggle",
                      onClick: () => setShowReplyNote((s) => !s)
                    }, showReplyNote ? "Hide" : "Show")
                  ),
                  showReplyNote && h(MessageBody, { text: activeVizEntry.text })
                ),
                typeof AiVisualiser === "function" && h(AiVisualiser, {
                  visualisation: activeViz,
                  stepIndex: activeVizStepIndex,
                  onStepChange: setActiveVizStepIndex,
                  onSelectAddress,
                  onJumpTraceStep,
                  sourceFilename: activeVizEntry?.sourceFilename || null,
                  currentFilename: filename || "untitled.c",
                  isCodeStale: isVizCodeStale,
                  layoutTrigger: showReplyNote,
                  onVisualiseCurrent: isVizFileMismatch && !loading
                    ? () => sendMessage(
                        `Show me an interactive step-by-step visualisation of ${filename || "this program"}.`,
                        { preferVisualisation: true }
                      )
                    : null
                }),
                latestAssistantMsg && latestAssistantMsg.id !== activeVizEntry?.id && h("div", {
                  className: `ai-latest-reply-card ${latestAssistantMsg.error ? "is-error" : ""}`
                },
                  h("div", { className: "ai-stage-note-header" },
                    h("span", null, latestAssistantMsg.error ? "Notice" : "Latest follow-up answer"),
                    h("button", {
                      type: "button",
                      className: "ai-stage-note-toggle",
                      onClick: () => setWorkspaceTab("chat")
                    }, "Full thread →")
                  ),
                  h(MessageBody, { text: latestAssistantMsg.text })
                )
              )
            : h("div", { className: "ai-stage-empty" },
                loading && loadingViz
                  ? h("div", { className: "ai-stage-loading" },
                      h("span", { className: "ai-badge" }, h(CScopeLogoIcon, { size: 17 })),
                      h("strong", null, "Building interactive memory walkthrough…"),
                      h("p", null, "CScope AI is mapping variables, addresses, and step transitions from your program.")
                    )
                  : h(React.Fragment, null,
                      h("div", { className: "ai-stage-empty-intro" },
                        h("span", { className: "ai-badge" }, h(CScopeLogoIcon, { size: 16 })),
                        h("div", null,
                          h("h3", null, `Interactive Visualiser · ${filename || "untitled.c"}`),
                          h("p", null,
                            dirty
                              ? "Code has unvisualised edits — request a conceptual walkthrough now, or click Visualise above first to ground it in live CScope addresses."
                              : "Pick a walkthrough below or ask in your own words underneath."
                          )
                        )
                      ),
                      h("div", { className: "ai-preset-grid" },
                        WORKSPACE_VIZ_PRESETS.map((preset) => h("button", {
                          type: "button",
                          key: preset.title,
                          className: "ai-preset-card",
                          disabled: loading,
                          onClick: () => sendMessage(preset.prompt, { preferVisualisation: true })
                        },
                          h("span", { className: "ai-preset-icon" }, h(preset.icon, { size: 17 })),
                          h("div", null,
                            h("strong", null, preset.title),
                            h("span", null, preset.desc)
                          ),
                          h(ArrowRight, { size: 15 })
                        ))
                      ),
                      latestAssistantMsg && h("div", {
                        className: `ai-latest-reply-card ${latestAssistantMsg.error ? "is-error" : ""}`
                      },
                        h("div", { className: "ai-stage-note-header" },
                          h("span", null, latestAssistantMsg.error ? "Error" : "Latest tutor response"),
                          latestAssistantMsg.visualisationFallback && h("span", { className: "ai-msg-fallback-note" },
                            "Fell back cleanly to text"
                          )
                        ),
                        h(MessageBody, { text: latestAssistantMsg.text })
                      )
                    )
              )
          : h(MessageList, {
              messages,
              loading,
              filename,
              dirty,
              attachedSelection,
              onSendPrompt: sendMessage,
              onOpenViz: (msgId) => {
                setActiveVizMsgId(msgId);
                setWorkspaceTab("visualiser");
              },
              listRef: chatListRef
            })
      ),

      /* Bottom Bar: Follow-up Question Bar Underneath (matches lower box in Rough Mockup2.webp) */
      h("div", { className: "ai-followup-box" },
        loading && workspaceTab === "visualiser" && activeViz && h("div", { className: "ai-followup-thinking" },
          h(SparkleIcon, { size: 13 }),
          "CScope AI is preparing your follow-up…"
        ),
        !loading && followUpSuggestions.length > 0 && h("div", { className: "ai-followup-chips" },
          followUpSuggestions.map((q) => h("button", {
            type: "button",
            key: q,
            className: "ai-followup-chip",
            onClick: () => sendMessage(q)
          }, q))
        ),
        h(SelectionTray, {
          attachedSelection,
          onClear: () => setAttachedSelection(null),
          hasMessages: true,
          loading,
          onSendPrompt: sendMessage
        }),
        h("form", {
          className: "ai-input-form ai-followup-form",
          onSubmit: (e) => {
            e.preventDefault();
            sendMessage();
          }
        },
          h("textarea", {
            ref: followupInputRef,
            className: "ai-input",
            rows: 1,
            maxLength: 2000,
            value: input,
            placeholder: attachedSelection
              ? `Ask or visualise ${formatLineLabel(attachedSelection).toLowerCase()}…`
              : "Ask a follow-up question, or describe a scenario to visualise…",
            "aria-label": "Follow-up question for CScope AI",
            onChange: (e) => setInput(e.target.value),
            onKeyDown: (e) => {
              if (e.key === "Enter" && !e.shiftKey) {
                e.preventDefault();
                sendMessage();
              }
            }
          }),
          h("button", {
            type: "button",
            className: "button soft ai-followup-viz-btn",
            disabled: loading,
            title: "Generate a new interactive visualisation",
            onClick: () => {
              const promptText = input.trim() ||
                "Show me an interactive step-by-step visualisation of this program's memory and pointers.";
              if (input.trim()) setInput("");
              sendMessage(promptText, { preferVisualisation: true });
            }
          },
            h(SparkleIcon, { size: 13 }),
            "Visualise"
          ),
          h("button", {
            type: "submit",
            className: "ai-send-btn",
            disabled: loading || !input.trim(),
            "aria-label": "Send follow-up question"
          }, h(SendIcon, { size: 15 }))
        )
      )
    );
  }

  Object.assign(CScope, {
    useAiTutor,
    AiCompactOverlay,
    AiExpandedWorkspace,
    CScopeLogoIcon,
    SparkleIcon
  });
})();
