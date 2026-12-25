// CScope AI tutor: shared controller, compact floating chat, and expanded right-hand workspace (Milestone 3).
// h(tag, properties, ...children) creates a React element.
(() => {
  "use strict";
  const { React, Highlight } = CScope;
  const h = React.createElement;
  const { useCallback, useEffect, useMemo, useRef, useState } = CScope.React;
  const {
    ArrowRight, BookOpen, Check, ChevronRight, CornerDownRight,
    Layers3, Lightbulb, MemoryStick, Play, RotateCcw, X
  } = CScope.icons;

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

  function TargetIcon({ size = 14 }) {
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
      h("circle", { cx: "12", cy: "12", r: "8.5" }),
      h("circle", { cx: "12", cy: "12", r: "3.2" }),
      h("path", { d: "M12 2v2.5M12 19.5V22M2 12h2.5M19.5 12H22" })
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
    { text: CScope.traceTutor.walkthrough, preferViz: true },
    { text: CScope.traceTutor.explain, preferViz: false },
    { text: CScope.traceTutor.hint, preferViz: false }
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
      prompt: CScope.traceTutor.walkthrough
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

  // Deterministically derive 3 compact related-concept chips grounded in the current C program & step.
  function deriveRelatedConcepts({ code, currentTopic, traceContext, nextStepInfo, dirty }) {
    const src = String(code || "");
    const lines = src.split("\n");
    const focusLineNum = (!dirty && (nextStepInfo?.nextLine || traceContext?.line)) || null;
    const focusLine = focusLineNum && lines[focusLineNum - 1] ? lines[focusLineNum - 1] : "";
    const out = [];
    const seen = new Set();
    const push = (label, prompt) => {
      if (out.length >= 3 || seen.has(label)) return;
      seen.add(label);
      out.push({ label, prompt });
    };

    if (/\*\*\s*\w+/.test(focusLine) || /\b(?:int|char|void|size_t)\s*\*\*/.test(src)) {
      push("**r vs *r vs r", "Explain the difference between r, *r, and **r in this program using the live addresses.");
      push("Two-level indirection", "How does assigning *r redirect p without changing r's own address?");
    }
    if (/\b(?:malloc|calloc|free)\s*\(/.test(focusLine) || currentTopic === "Heap" || /\b(?:malloc|calloc|free)\s*\(/.test(src)) {
      push("Stack ptr vs Heap block", "Which part of this allocation lives on the stack and which part lives on the heap?");
      if (/\bfree\s*\(/.test(src)) {
        push("Dangling pointers & free()", "Why doesn't free(p) reset p, and why should we set p = NULL afterwards?");
      }
      push("malloc() vs calloc()", "How do malloc() and calloc() differ in initial heap memory contents?");
    }
    if (/->|\bstruct\s+\w+/.test(focusLine) || currentTopic === "Structures" || /\bstruct\s+\w+/.test(src)) {
      push("ptr->field vs s.field", "Compare ptr->member and dot (.) access in memory for this struct.");
      push("Struct field offsets", "How are this struct's fields laid out at consecutive addresses in memory?");
      push("Passing struct pointers", "Why does C pass pointers to structs instead of copying whole structs?");
    }
    if (currentTopic === "Strings" || /\bchar\s+\w+\s*\[|\bstrlen\s*\(|"%s"/.test(src)) {
      push("Null terminator ('\\0')", "How does the '\\0' byte mark the end of this string in memory?");
      push("char[] vs char *p", "Compare the char array storage with a char * pointer stepping through it.");
      push("1-byte char stride", "Why does p++ advance a char pointer by 1 byte instead of 4 bytes?");
    }
    if (currentTopic === "Arrays" || /\b(?:int|size_t)\s+\w+\s*\[/.test(src)) {
      push("Array-to-pointer decay", "How does an array name decay to the address of index 0 when assigned to a pointer?");
      push("Pointer arithmetic (+4B)", "Why does incrementing an int * add 4 to its address in CScope's memory model?");
      push("arr[i] vs *(p + i)", "How does array indexing arr[i] relate to pointer arithmetic *(p + i)?");
    }
    if (currentTopic === "Functions" || (traceContext?.frames?.length ?? 0) > 1) {
      const fnMatches = [...src.matchAll(/\b(?:int|char|void|size_t)\s+\**\s*([A-Za-z_]\w*)\s*\(/g)]
        .map((m) => m[1])
        .filter((n) => n !== "main");
      const isRecursive = fnMatches.some((fn) => {
        const declIdx = src.indexOf(fn);
        return declIdx >= 0 && new RegExp(`\\b${fn}\\s*\\(`).test(src.slice(declIdx + fn.length + 2));
      });
      if (isRecursive) {
        push("Base case & call stack", "How does the base case stop new stack frames from being pushed here?");
        push("Per-frame parameters", "Why does each recursive call get its own separate parameter address on the stack?");
        push("Unwinding returns", "How do return values travel back up as recursive stack frames pop?");
      } else {
        push("Pass-by-value vs &ptr", "Compare passing a copied value versus passing an address (&x) to a function here.");
        push("Stack frame lifetime", "What happens to a function's local variables in stack memory when it returns?");
      }
    }
    if (currentTopic === "Pointers" || /\*\s*[A-Za-z_]\w*|&\s*[A-Za-z_]\w*/.test(src)) {
      push("p = &y vs *p = ...", "Contrast reassigning the pointer (p = &y) with writing through the pointer (*p = ...) here.");
      push("Address (&) vs Deref (*)", "Explain how & (address-of) and * (dereference) act on the variables at this step.");
      push("Pointer aliasing", "How does modifying *p update another variable without naming that variable directly?");
    }
    if (/\bscanf\s*\(/.test(src)) {
      push("Why scanf needs &", "Why must scanf receive an address like &x instead of the variable value itself?");
    }
    if (/\b(?:for|while)\s*\(/.test(src)) {
      push("Loop condition vs update", "In what exact order do the loop condition, body, and update execute step by step?");
    }
    push("Stack addresses & sizes", "How do variable types (int, char, pointer) determine byte sizes and stack addresses here?");
    push("Uninitialized (?) reads", "Why does reading an uninitialized local variable in C lead to unpredictable bugs?");

    return out.slice(0, 3);
  }

  // Shared state hook instantiated once in Home so compact <-> expanded transitions never lose state.
  function useAiTutor({
    code,
    filename,
    dirty,
    traceContext,
    traceSteps,
    nextStepInfo,
    currentTopic,
    learnerSummary,
    onTutorSignal,
    onJumpTraceStep,
    onVisualise,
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
    const [failed, setFailed] = useState(null);
    const [attachedSelection, setAttachedSelection] = useState(null);
    const [predictOpen, setPredictOpen] = useState(false);
    const [predictInput, setPredictInput] = useState("");
    const [conceptsOpen, setConceptsOpen] = useState(false);
    const [hintLevel, setHintLevel] = useState(0);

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
      setPredictOpen(false);
      setPredictInput("");
    }, [filename]);

    // Reset graduated hint stage whenever the active step, code, or file changes.
    useEffect(() => {
      setHintLevel(0);
    }, [filename, code, dirty, traceContext?.stepNumber]);

    const relatedConcepts = useMemo(
      () => deriveRelatedConcepts({ code, currentTopic, traceContext, nextStepInfo, dirty }),
      [code, currentTopic, traceContext, nextStepInfo, dirty]
    );

    // Reuse the health probe started by the page head.
    const checkHealth = useCallback(() => {
      setHealth(null);
      CScopeTutorApi.check().then(setHealth);
    }, []);
    useEffect(() => {
      CScopeTutorApi.startup.then(setHealth);
    }, []);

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
      setFailed(null);
      setActiveVizMsgId(null);
      setVizStepMap({});
      setInput("");
      setAttachedSelection(null);
      setPredictOpen(false);
      setPredictInput("");
      setConceptsOpen(false);
      setHintLevel(0);
      setWorkspaceTab("visualiser");
    }, []);

    const sendMessage = useCallback(async (overrideText, options = {}, retry = null) => {
      const text = (typeof overrideText === "string" ? overrideText : input).trim();
      if (!text || loading) return;

      const reqMode = options.mode || "chat";
      const isFastGuided = reqMode === "predict" || reqMode === "hint";
      const preferViz = Boolean(options.preferVisualisation) || (!isFastGuided && VISUAL_INTENT_RE.test(text));
      const reqFilename = filename || "untitled.c";
      const reqCode = code;
      const profileNote = reqMode === "chat" && learnerSummary && text.length < 1550
        ? `\n\n[Student study profile (browser-local): ${learnerSummary}. Tailor explanation depth and examples accordingly without claiming unverified mastery.]`
        : "";
      const apiMessage = (text + profileNote).slice(0, 1980);
      const selectionPayload = retry ? retry.selection : attachedSelection && reqMode === "chat"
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
        badgeLabel: options.userBadge || null,
        selectionLabel: selectionPayload ? formatLineLabel(selectionPayload) : null
      };
      const historyPayload = (retry ? messages.slice(0, -2) : messages)
        .filter((m, i, turns) => !m.error && !turns[i + 1]?.error)
        .slice(-10)
        .map((m) => ({ role: m.role, text: String(m.text || "").slice(0, 7900) }));

      setFailed(null);
      setMessages((prev) => retry ? prev.slice(0, -1) : [...prev, userTurn]);
      if (typeof overrideText !== "string") setInput("");
      if (selectionPayload && !retry) setAttachedSelection(null);
      if (expanded && !preferViz && !activeVizEntry) {
        setWorkspaceTab("chat");
      }
      setLoading(true);
      setLoadingViz(preferViz);

      try {
        const local = !dirty && !selectionPayload && CScope.traceTutor.answer({
          text, trace: traceContext, steps: traceSteps, next: nextStepInfo, code,
          hintLevel: reqMode === "hint" ? options.hintLevel : null
        });
        // During startup, answer supported prompts immediately. Once ready,
        // prefer Gemini and keep the original snapshot as an offline fallback.
        const useLocal = local && (options.localOnly || !health?.geminiConfigured);
        let data = useLocal ? local : await CScopeTutorApi.chat({
          message: apiMessage,
          code: reqCode,
          filename: reqFilename,
          dirty: Boolean(dirty),
          preferVisualisation: preferViz,
          mode: reqMode,
          hintLevel: options.hintLevel || null,
          predictionCheck: !dirty && options.predictionCheck ? options.predictionCheck : null,
          selection: selectionPayload,
          trace: dirty ? null : traceContext || null,
          history: historyPayload
        }, setHealth).catch(err => {
          if (local) return local;
          throw err;
        });

        const normaliser = CScope.normaliseVisualisation;
        let validatedViz = data.visualisation && normaliser?.(data.visualisation);
        if (!validatedViz && local?.visualisation) {
          data = local;
          validatedViz = normaliser?.(local.visualisation);
        }
        const hadVizFallback = Boolean(data.visualisationFallback) || Boolean(data.visualisation && !validatedViz);
        const msgId = Date.now() + "-a";

        setMessages((prev) => [
          ...prev,
          {
            id: msgId,
            role: "assistant",
            text: data.reply || "No response received.",
            traceLabel: data === local ? `Live trace · Step ${traceContext.stepNumber}` : null,
            visualisation: validatedViz,
            visualisationFallback: hadVizFallback,
            guidedMode: reqMode,
            hintLevel: options.hintLevel || null,
            predictMeta: options.predictMeta || null,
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
        setFailed({ text, options, selection: selectionPayload, code, filename, trace: traceContext });
        if (expanded) setWorkspaceTab("chat");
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
      dirty, traceContext, traceSteps, nextStepInfo, health, learnerSummary, view, setView, expanded, activeVizEntry
    ]);

    const submitPrediction = useCallback(() => {
      const trimmed = predictInput.trim();
      if (!trimmed || loading || !nextStepInfo?.available) return;
      const predictionCheck = {
        fromStep: nextStepInfo.fromStep,
        toStep: nextStepInfo.toStep,
        nextLine: nextStepInfo.nextLine || null,
        nextCodeLine: nextStepInfo.nextCodeLine || "",
        nextMessage: nextStepInfo.nextMessage || "",
        studentPrediction: trimmed.slice(0, 1200),
        changes: nextStepInfo.changes || []
      };
      const predictMeta = {
        fromStep: nextStepInfo.fromStep,
        toStep: nextStepInfo.toStep,
        nextLine: nextStepInfo.nextLine || null,
        nextCodeLine: nextStepInfo.nextCodeLine || "",
        sourceCode: code
      };
      const activeTopic = typeof CScope.inferProgramTopic === "function"
        ? CScope.inferProgramTopic(code, currentTopic)
        : currentTopic;
      if (activeTopic && typeof onTutorSignal === "function") {
        onTutorSignal(activeTopic, "prediction");
      }
      const lineRef = nextStepInfo.nextLine ? ` (Line ${nextStepInfo.nextLine})` : "";
      setPredictOpen(false);
      setPredictInput("");
      sendMessage(`My prediction for Step ${nextStepInfo.toStep}${lineRef}: ${trimmed}`, {
        mode: "predict",
        predictionCheck,
        predictMeta,
        userBadge: `Predict Step ${nextStepInfo.fromStep} → ${nextStepInfo.toStep}`
      });
    }, [predictInput, loading, nextStepInfo, code, currentTopic, onTutorSignal, sendMessage]);

    const requestHint = useCallback((explicitLevel = null) => {
      if (loading) return;
      const lvl = explicitLevel ? Math.max(1, Math.min(3, explicitLevel)) : (hintLevel >= 3 ? 3 : hintLevel + 1);
      setHintLevel(lvl);
      const activeTopic = typeof CScope.inferProgramTopic === "function"
        ? CScope.inferProgramTopic(code, currentTopic)
        : currentTopic;
      if (activeTopic && typeof onTutorSignal === "function") {
        onTutorSignal(activeTopic, "hint");
      }
      const stepTarget = nextStepInfo?.available
        ? `Step ${nextStepInfo.toStep}${nextStepInfo.nextLine ? ` (Line ${nextStepInfo.nextLine}: \`${nextStepInfo.nextCodeLine}\`)` : ""}`
        : traceContext?.line
          ? `Line ${traceContext.line} at Step ${traceContext.stepNumber}/${traceContext.totalSteps}`
          : `this program (${filename || "untitled.c"})`;

      const promptsByLevel = {
        1: `Give me Hint 1/3 (a brief Socratic nudge without revealing the final value or answer) for ${stepTarget}.`,
        2: `Give me Hint 2/3 (a closer clue breaking down the operators and memory/pointers involved, without stating the final result yet) for ${stepTarget}.`,
        3: `Give me Hint 3/3 (a complete, clear step walkthrough with exact values and addresses) for ${stepTarget}.`
      };
      sendMessage(promptsByLevel[lvl], {
        mode: "hint",
        hintLevel: lvl,
        userBadge: `Hint ${lvl}/3`
      });
    }, [loading, hintLevel, nextStepInfo, traceContext, filename, code, currentTopic, onTutorSignal, sendMessage]);

    const startTopicPractice = useCallback((topic, missedQuestion = null) => {
      if (!topic || loading) return;
      if (view !== "workspace") {
        setExpanded(false);
      } else if (expanded) {
        setWorkspaceTab("chat");
      }
      setOpen(true);
      const prompt = missedQuestion?.questionTitle
        ? `I missed the "${missedQuestion.questionTitle}" practice question on ${topic} (\`${missedQuestion.snippet.replace(/\s+/g, " ").trim()}\`). Help me reason through ${topic} step by step and give me a quick follow-up check.`
        : `Help me practise ${topic} step by step using a small CScope-compatible C example or prediction question.`;
      sendMessage(prompt, {
        mode: "chat",
        userBadge: `Practice · ${topic}`
      });
    }, [loading, view, expanded, sendMessage]);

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
      checkHealth,
      retry: failed && failed.code === code && failed.filename === filename && failed.trace === traceContext
        ? () => sendMessage(failed.text, failed.options, failed)
        : null,
      attachedSelection,
      setAttachedSelection,
      contextSummary,
      traceContext,
      nextStepInfo,
      relatedConcepts,
      predictOpen,
      setPredictOpen,
      predictInput,
      setPredictInput,
      conceptsOpen,
      setConceptsOpen,
      hintLevel,
      submitPrediction,
      requestHint,
      startTopicPractice,
      onJumpTraceStep,
      onVisualise,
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

  function GuidedLearningBar({ tutor }) {
    const {
      nextStepInfo, relatedConcepts, predictOpen, setPredictOpen,
      predictInput, setPredictInput, conceptsOpen, setConceptsOpen,
      hintLevel, loading, traceContext, submitPrediction, requestHint,
      onJumpTraceStep, onVisualise, sendMessage
    } = tutor;

    const predictFieldRef = useRef(null);
    useEffect(() => {
      if (predictOpen && nextStepInfo?.available) {
        predictFieldRef.current?.focus({ preventScroll: true });
      }
    }, [predictOpen, nextStepInfo?.available, nextStepInfo?.toStep]);

    const nextHintDisplay = hintLevel >= 3 ? "3/3 ✓" : `${hintLevel + 1}/3`;
    const hintTitle = hintLevel === 0
      ? "Get Hint 1/3 (gentle Socratic nudge)"
      : hintLevel === 1
        ? "Get Hint 2/3 (closer clue on operators & memory)"
        : "Get Hint 3/3 (complete walkthrough)";

    return h("div", { className: "ai-guided-wrap" },
      predictOpen && h("div", { className: "ai-predict-tray" },
        nextStepInfo?.available
          ? h(React.Fragment, null,
              h("div", { className: "ai-predict-header" },
                h("span", { className: "ai-predict-step-badge" },
                  `STEP ${nextStepInfo.fromStep} → ${nextStepInfo.toStep}`
                ),
                nextStepInfo.nextLine && h("span", { className: "ai-predict-line-tag" },
                  `L${nextStepInfo.nextLine}`
                ),
                nextStepInfo.nextCodeLine && h("code", {
                  className: "ai-predict-code",
                  title: nextStepInfo.nextCodeLine
                }, nextStepInfo.nextCodeLine),
                h("button", {
                  type: "button",
                  className: "ai-selection-clear",
                  onClick: () => setPredictOpen(false),
                  "aria-label": "Close prediction prompt",
                  title: "Close"
                }, h(X, { size: 13 }))
              ),
              h("div", { className: "ai-predict-form" },
                h("input", {
                  ref: predictFieldRef,
                  type: "text",
                  className: "ai-predict-input",
                  maxLength: 500,
                  value: predictInput,
                  placeholder: "What will change next (value, pointer target, or output)?",
                  "aria-label": "Your next-step prediction",
                  onChange: (e) => setPredictInput(e.target.value),
                  onKeyDown: (e) => {
                    if (e.key === "Enter") {
                      e.preventDefault();
                      submitPrediction();
                    }
                  }
                }),
                h("button", {
                  type: "button",
                  className: "ai-predict-submit",
                  disabled: loading || !predictInput.trim(),
                  onClick: submitPrediction
                }, "Check")
              )
            )
          : h("div", { className: "ai-predict-unavailable" },
              h("div", { className: "ai-predict-unavail-text" },
                h("span", { className: "ai-predict-unavail-badge" },
                  nextStepInfo?.badge || "Unavailable"
                ),
                h("span", null, nextStepInfo?.detail || "Visualise a program to predict the next step.")
              ),
              h("div", { className: "ai-predict-unavail-actions" },
                nextStepInfo?.reason === "dirty" && typeof onVisualise === "function" && h("button", {
                  type: "button",
                  className: "ai-predict-fix-btn",
                  onClick: onVisualise
                }, h(Play, { size: 11, fill: "currentColor" }), "Visualise"),
                nextStepInfo?.reason === "done" && (traceContext?.totalSteps || 0) > 1 && typeof onJumpTraceStep === "function" && h("button", {
                  type: "button",
                  className: "ai-predict-fix-btn",
                  onClick: () => onJumpTraceStep(0)
                }, h(RotateCcw, { size: 11 }), "Step 1"),
                h("button", {
                  type: "button",
                  className: "ai-selection-clear",
                  onClick: () => setPredictOpen(false),
                  "aria-label": "Dismiss notice"
                }, h(X, { size: 13 }))
              )
            )
      ),
      conceptsOpen && relatedConcepts.length > 0 && h("div", { className: "ai-concepts-tray" },
        h("div", { className: "ai-concepts-tray-head" },
          h("span", null, "RELATED CONCEPTS"),
          h("button", {
            type: "button",
            className: "ai-selection-clear",
            onClick: () => setConceptsOpen(false),
            "aria-label": "Close related concepts"
          }, h(X, { size: 13 }))
        ),
        h("div", { className: "ai-concept-chips" },
          relatedConcepts.map((c) => h("button", {
            type: "button",
            key: c.label,
            className: "ai-concept-chip",
            disabled: loading,
            onClick: () => {
              setConceptsOpen(false);
              sendMessage(c.prompt);
            }
          }, c.label))
        )
      ),
      h("div", { className: "ai-guided-bar", role: "toolbar", "aria-label": "Guided learning tools" },
        h("button", {
          type: "button",
          className: [
            "ai-guided-pill is-predict",
            predictOpen && "is-active",
            !nextStepInfo?.available && "is-muted"
          ].filter(Boolean).join(" "),
          onClick: () => {
            setConceptsOpen(false);
            setPredictOpen((v) => !v);
          },
          title: nextStepInfo?.available
            ? `Predict what happens from Step ${nextStepInfo.fromStep} to Step ${nextStepInfo.toStep}`
            : (nextStepInfo?.detail || "Predict next step")
        },
          h(TargetIcon, { size: 13 }),
          h("span", null,
            nextStepInfo?.available
              ? `Predict Step ${nextStepInfo.fromStep}→${nextStepInfo.toStep}`
              : "Predict next"
          )
        ),
        h("button", {
          type: "button",
          className: `ai-guided-pill is-hint ${hintLevel > 0 ? "has-progress" : ""}`,
          disabled: loading,
          onClick: () => requestHint(),
          title: hintTitle
        },
          h(Lightbulb, { size: 13 }),
          h("span", null, `Hint ${nextHintDisplay}`)
        ),
        relatedConcepts.length > 0 && h("button", {
          type: "button",
          className: `ai-guided-pill is-concepts ${conceptsOpen ? "is-active" : ""}`,
          onClick: () => {
            setPredictOpen(false);
            setConceptsOpen((v) => !v);
          },
          title: "Explore related C concepts grounded in this program"
        },
          h(BookOpen, { size: 12 }),
          h("span", null, "Concepts")
        )
      )
    );
  }

  function AssistantGuidedActions({ msg, isLatest, tutor }) {
    if (!msg || msg.role !== "assistant" || msg.error) return null;
    const {
      dirty, code, traceContext, loading, relatedConcepts,
      onJumpTraceStep, requestHint, sendMessage
    } = tutor;

    const pm = msg.predictMeta;
    const canConfirmStep = Boolean(
      pm &&
      !dirty &&
      pm.sourceCode === code &&
      (traceContext?.totalSteps || 0) >= pm.toStep &&
      typeof onJumpTraceStep === "function"
    );
    const curStep = traceContext?.stepNumber || 0;
    const isConfirmed = canConfirmStep && curStep >= pm.toStep;
    const showNextHint = Boolean(isLatest && !loading && msg.guidedMode === "hint" && msg.hintLevel && msg.hintLevel < 3);
    const showRelated = Boolean(isLatest && relatedConcepts?.length > 0);

    if (!canConfirmStep && !showNextHint && !showRelated) return null;

    return h("div", { className: "ai-guided-footer" },
      (canConfirmStep || showNextHint) && h("div", { className: "ai-guided-cta-row" },
        canConfirmStep && h("button", {
          type: "button",
          className: `ai-step-confirm-btn ${isConfirmed ? "is-confirmed" : ""}`,
          onClick: () => onJumpTraceStep(pm.toStep - 1),
          title: isConfirmed
            ? `Explorer confirmed at Step ${pm.toStep}`
            : `Advance CScope Explorer to Step ${pm.toStep} to verify in live memory`
        },
          isConfirmed ? h(Check, { size: 13 }) : null,
          h("span", null,
            isConfirmed
              ? (curStep === pm.toStep ? `Confirmed at Step ${pm.toStep}` : `View Step ${pm.toStep} in Explorer`)
              : `Step Explorer Forward → Step ${pm.toStep}`
          ),
          !isConfirmed ? h(ChevronRight, { size: 14 }) : null
        ),
        showNextHint && h("button", {
          type: "button",
          className: "ai-next-hint-btn",
          disabled: loading,
          onClick: () => requestHint(msg.hintLevel + 1)
        },
          h(Lightbulb, { size: 12 }),
          h("span", null,
            msg.hintLevel + 1 === 2 ? "Hint 2/3 · Closer clue" : "Hint 3/3 · Full reveal"
          ),
          h(ArrowRight, { size: 12 })
        )
      ),
      showRelated && h("div", { className: "ai-msg-concepts" },
        h("span", { className: "ai-msg-concepts-label" }, "Related:"),
        relatedConcepts.map((c) => h("button", {
          type: "button",
          key: c.label,
          className: "ai-concept-chip",
          disabled: loading,
          onClick: () => sendMessage(c.prompt)
        }, c.label))
      )
    );
  }

  function MessageList({ messages, loading, filename, dirty, attachedSelection, tutor, onSendPrompt, onOpenViz, listRef }) {
    let lastAssistantId = null;
    for (let i = messages.length - 1; i >= 0; i--) {
      if (messages[i].role === "assistant" && !messages[i].error) {
        lastAssistantId = messages[i].id;
        break;
      }
    }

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
            (m.badgeLabel || m.selectionLabel) && h("div", { className: "ai-msg-tags" },
              m.badgeLabel && h("span", { className: "ai-msg-selection-tag" }, m.badgeLabel),
              m.selectionLabel && h("span", { className: "ai-msg-selection-tag" }, m.selectionLabel)
            ),
            m.traceLabel && h("strong", { className: "ai-msg-viz-kicker" }, m.traceLabel),
            h(MessageBody, { text: m.text }),
            m.error && m === messages.at(-1) && h("div", { className: "ai-guided-cta-row" },
              tutor.retry && h("button", {
                type: "button", className: "ai-next-hint-btn", onClick: tutor.retry, disabled: loading
              }, "Try again"),
              !dirty && !attachedSelection && h("button", {
                type: "button", className: "ai-step-confirm-btn", disabled: loading,
                onClick: () => onSendPrompt(CScope.traceTutor.explain, { localOnly: true })
              }, "Explain current step")
            ),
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
            ),
            tutor && h(AssistantGuidedActions, {
              msg: m,
              isLatest: m.id === lastAssistantId,
              tutor
            })
          )),
      loading && h("div", { className: "ai-message ai-message-assistant ai-thinking" },
        tutor.health ? "Thinking…" : "Waiting for the tutor to connect…"
      )
    );
  }

  function TutorStatus({ tutor }) {
    const message = CScopeTutorApi.notice(tutor.health, tutor.messages.length === 0);
    if (!message) return null;
    const info = !tutor.health || tutor.health.geminiConfigured;
    return h("div", { className: info ? "ai-status-banner is-info" : "ai-status-banner", role: "status" },
      message,
      tutor.health?.status === "offline" && h("button", {
        type: "button", onClick: tutor.checkHealth
      }, "Retry")
    );
  }

  // Compact bottom-right launcher + floating chat panel (shown when not in expanded workspace view).
  function AiCompactOverlay({ tutor }) {
    const {
      open, setOpen, messages, vizMessages, input, setInput,
      loading, attachedSelection, setAttachedSelection,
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
          canReset: messages.length > 0 || Boolean(input.trim()) || Boolean(attachedSelection) || Boolean(tutor.predictInput.trim()),
          hasHistory: messages.length > 0,
          loading,
          expanded: false,
          onReset: resetChat,
          onToggleExpand: () => expandToWorkspace(),
          onMinimise: minimiseAll
        })
      ),
      h(TutorStatus, { tutor }),
      h(MessageList, {
        messages,
        loading,
        filename,
        dirty,
        attachedSelection,
        tutor,
        onSendPrompt: sendMessage,
        onOpenViz: (msgId) => expandToWorkspace(msgId, "visualiser"),
        listRef
      }),
      h(GuidedLearningBar, { tutor }),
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
      input, setInput, loading, loadingViz, attachedSelection, setAttachedSelection,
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
            canReset: messages.length > 0 || Boolean(input.trim()) || Boolean(attachedSelection) || Boolean(tutor.predictInput.trim()),
            hasHistory: messages.length > 0,
            loading,
            expanded: true,
            onReset: resetChat,
            onToggleExpand: collapseToCompact,
            onMinimise: minimiseAll
          })
        )
      ),

      h(TutorStatus, { tutor }),

      /* Upper Stage: Interactive Visualiser OR Chat Thread */
      h("div", { className: "ai-workspace-stage" },
        workspaceTab === "visualiser"
          ? activeViz
            ? h("div", { className: "ai-stage-viz-wrap" },
                activeVizEntry?.text && h("div", { className: "ai-stage-tutor-note" },
                  h("div", { className: "ai-stage-note-header" },
                    h("span", null,
                      h(SparkleIcon, { size: 12 }),
                      activeVizEntry.traceLabel ? " Live trace walkthrough" : " Tutor overview"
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
                    h("span", null, latestAssistantMsg.traceLabel || (latestAssistantMsg.error ? "Notice" : "Latest follow-up answer")),
                    h("button", {
                      type: "button",
                      className: "ai-stage-note-toggle",
                      onClick: () => setWorkspaceTab("chat")
                    }, "Full thread →")
                  ),
                  h(MessageBody, { text: latestAssistantMsg.text }),
                  h(AssistantGuidedActions, {
                    msg: latestAssistantMsg,
                    isLatest: true,
                    tutor
                  })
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
                        h(MessageBody, { text: latestAssistantMsg.text }),
                        h(AssistantGuidedActions, {
                          msg: latestAssistantMsg,
                          isLatest: true,
                          tutor
                        })
                      )
                    )
              )
          : h(MessageList, {
              messages,
              loading,
              filename,
              dirty,
              attachedSelection,
              tutor,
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
        !loading && activeViz?.followUps?.length > 0 && h("div", { className: "ai-followup-chips" },
          activeViz.followUps.map((q) => h("button", {
            type: "button",
            key: q,
            className: "ai-followup-chip",
            onClick: () => sendMessage(q)
          }, q))
        ),
        h(GuidedLearningBar, { tutor }),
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
              const promptText = input.trim() || CScope.traceTutor.walkthrough;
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
