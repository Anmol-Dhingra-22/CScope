// Workspace UI, controls, playback, console and saved programs.
// h(tag, properties, ...children) creates a React element.
(() => {
  "use strict";
  const { React } = CScope;
  const h = React.createElement;
  const { useCallback, useEffect, useMemo, useRef, useState } = CScope.React;
  const {
    ArrowDown, ArrowDownToLine, ArrowRight, BookOpen, Braces, Check,
    CheckCheck, ChevronDown, ChevronLeft, ChevronRight, CircleHelp, Code2,
    CornerDownRight, Database, FileCode2, FolderOpen, Layers3, Lightbulb,
    MemoryStick, Pause, Play, Plus, RotateCcw, Save,
    Search, Terminal, Trash2, X
  } = CScope.icons;
  const { displayCell, hex, traceC, typeName } = CScope;
  const { examples, questions } = CScope;
  const { ThemeToggle } = CScope;
  const { Highlight, HighlightLine, highlightLines } = CScope;
  const { PointerChains, buildPointerChains } = CScope;
  const { bracketEdit } = CScope;
  const { useTraceChanges } = CScope;
  const {
    useLearningProfile,
    ConceptProfileCard,
    buildLearnerProfileSummary
  } = CScope;
  const { useAiTutor, AiCompactOverlay, AiExpandedWorkspace, CScopeLogoIcon, SparkleIcon } = CScope;

  // Local file origins in some browsers lack randomUUID.
  function newProgramId() {
    if (typeof crypto.randomUUID === "function") return crypto.randomUUID();
    return Array.from(crypto.getRandomValues(new Uint8Array(16)), b => b.toString(16).padStart(2, "0")).join("");
  }

  const initialTrace = traceC(examples[0].code);
  const blank = "#include <stdio.h>\n\nint main() {\n    // Make something visible.\n    int x = 10;\n\n    return 0;\n}\n";
  function Empty({ children }) {
    return h("div", { className: "panel-empty" }, children);
  }
  function Panel({ icon: Icon, title, tag, children, className = "" }) {
    return h("section", { className: `panel ${className}` },
      h("div", { className: "panel-title" }, h("span", null, h(Icon, { size: 16 }), title), tag),
      children
    );
  }
  function Home() {
    const [view, setView] = useState("workspace");
    const [code, setCode] = useState(examples[0].code), [filename, setFilename] = useState("pointers.c");
    const [trace, setTrace] = useState(initialTrace), [index, setIndex] = useState(0), [dirty, setDirty] = useState(false), [playing, setPlaying] = useState(false);
    const [saved, setSaved] = useState([]), [programId, setProgramId] = useState(null), [saveOpen, setSaveOpen] = useState(false), [saveName, setSaveName] = useState("pointers.c");
    const [help, setHelp] = useState(false), [toast, setToast] = useState(""), [search, setSearch] = useState(""), [topic, setTopic] = useState("All topics");
    const [answers, setAnswers] = useState({}), [selectedAddress, setSelectedAddress] = useState(null), [speed, setSpeed] = useState(1100), [showBytes, setShowBytes] = useState(false), [ready, setReady] = useState(false);
    const {
      profile: learningProfile,
      setTopicConfidence,
      recordPracticeAttempt,
      recordTutorInteraction,
      toggleProfileCollapsed,
      resetLearningProfile
    } = useLearningProfile();
    const [consoleTab, setConsoleTab] = useState("Output"), [exampleMenu, setExampleMenu] = useState(false);
    const [confirmAction, setConfirmAction] = useState(null);
    const [editorSelection, setEditorSelection] = useState(null);
    const [pendingAiSelection, setPendingAiSelection] = useState(null);
    const consumeAiSelection = useCallback(() => setPendingAiSelection(null), []);
    const preRef = useRef(null), lineRef = useRef(null), editorRef = useRef(null);
    const [inputLines, setInputLines] = useState([]);
    const terminalField = useRef(null);
    const terminalOutput = useRef(null);
    const workspaceRef = useRef(null);
    const codeLines = useMemo(() => highlightLines(code), [code]);
    const state = dirty ? void 0 : trace.steps[index];
    const waitingForInput = !dirty && !!trace.awaitingInput && index === trace.steps.length - 1;
    useEffect(() => {
      if (!waitingForInput || view !== "workspace") return;
      setPlaying(false);
      setConsoleTab("Output");
    }, [waitingForInput, view]);
    useEffect(() => {
      if (waitingForInput && consoleTab === "Output") terminalField.current?.focus({ preventScroll: true });
      const output = terminalOutput.current;
      if (output) output.scrollTop = output.scrollHeight;
    }, [waitingForInput, consoleTab, state?.output]);
    const displayedError = !dirty && trace.error && (!trace.steps.length || index === trace.steps.length - 1);
    const pointerChains = useMemo(() => state ? buildPointerChains(state) : [], [state]);
    const aiTraceTimeline = useMemo(() => {
      if (dirty || !trace.steps.length) return [];
      const total = trace.steps.length;
      const indices = total <= 32
        ? Array.from({ length: total }, (_, idx) => idx)
        : Array.from(new Set(
            Array.from({ length: 32 }, (_, k) => Math.round((k * (total - 1)) / 31))
          )).sort((a, b) => a - b);

      return indices.map((sIdx) => {
        const snap = trace.steps[sIdx];
        const snapChains = buildPointerChains(snap).slice(0, 10).map(({ nodes, endpoint }) => {
          const base = nodes.map((n) => `${n.name}=${displayCell(n)}`).join(" -> ");
          return endpoint ? `${base} -> [${endpoint.label}]` : base;
        });
        return {
          stepNumber: sIdx + 1,
          line: snap.line || null,
          message: String(snap.message ?? "").slice(0, 260),
          frames: (snap.frames ?? []).slice(0, 20).map((f) => f.name),
          cells: (snap.cells ?? [])
            .filter((c) => c.region !== "literal")
            .slice(0, 40)
            .map((c) => `${c.name}(${typeName(c.type)})@${hex(c.address)}=${displayCell(c)}${snap.changed?.includes(c.address) ? "*" : ""}${c.freed ? "[freed]" : ""}`),
          pointerChains: snapChains
        };
      });
    }, [dirty, trace]);

    const aiTraceContext = useMemo(() => {
      if (dirty) return null;
      return {
        stepNumber: trace.steps.length ? index + 1 : 0,
        totalSteps: trace.steps.length,
        line: displayedError ? trace.errorLine : state?.line ?? null,
        message: state?.message ?? "",
        done: Boolean(state?.done),
        awaitingInput: Boolean(waitingForInput),
        error: displayedError ? String(trace.error) : null,
        errorLine: displayedError ? (trace.errorLine || 1) : null,
        output: String(state?.output ?? "").slice(0, 4000),
        frames: (state?.frames ?? []).map((f) => ({ id: f.id, name: f.name, line: f.line || 1 })),
        cells: (state?.cells ?? []).filter((c) => c.region !== "literal").slice(0, 250).map((c) => ({
          name: c.name,
          type: typeName(c.type),
          value: displayCell(c),
          address: hex(c.address),
          region: c.region,
          changed: Boolean(state.changed?.includes(c.address)),
          freed: Boolean(c.freed)
        })),
        allocations: (state?.allocations ?? []).slice(0, 64).map((a) => ({
          address: hex(a.address),
          size: a.size,
          kind: a.kind || "malloc",
          freed: Boolean(a.freed),
          preview: (a.preview ?? []).slice(0, 12).map(String)
        })),
        pointerChains: pointerChains.map(({ nodes, endpoint }) => {
          const chainStr = nodes
            .map((n) => `${n.name} (${typeName(n.type)}, addr ${hex(n.address)} = ${displayCell(n)})`)
            .join(" -> ");
          return endpoint ? `${chainStr} -> [${endpoint.label}]` : chainStr;
        }),
        timeline: aiTraceTimeline
      };
    }, [dirty, trace, index, state, displayedError, waitingForInput, pointerChains, aiTraceTimeline]);

    const currentExample = useMemo(() => examples.find((e) => e.code === code), [code]);

    const aiNextStepInfo = useMemo(() => {
      if (dirty) {
        return {
          available: false,
          reason: "dirty",
          badge: "Unvisualised edits",
          detail: "Code changed since the last run - click Visualise (Cmd/Ctrl + Enter) to check predictions against a live trace."
        };
      }
      if (!trace.steps.length && trace.error) {
        return {
          available: false,
          reason: "error",
          badge: `Error · Line ${trace.errorLine || 1}`,
          detail: `Cannot build trace (${trace.error}). Fix the diagnostic and click Visualise.`
        };
      }
      if (displayedError) {
        return {
          available: false,
          reason: "error",
          badge: `Stopped · Line ${trace.errorLine || 1}`,
          detail: `Execution stopped with an error (${trace.error}). Fix the issue or step back to an earlier step.`
        };
      }
      if (waitingForInput) {
        return {
          available: false,
          reason: "input",
          badge: "Awaiting scanf input",
          detail: "Execution is paused on scanf - type a line in the Output console below and press Enter first."
        };
      }
      if (!trace.steps.length || index >= trace.steps.length - 1) {
        return {
          available: false,
          reason: "done",
          badge: "Final step reached",
          detail: `Already at Step ${trace.steps.length}/${trace.steps.length} - reset or step back in the explorer to predict a step.`
        };
      }

      const curr = trace.steps[index];
      const next = trace.steps[index + 1];
      const rawLines = code.split("\n");
      const nextLine = next.line || null;
      const nextCodeLine = nextLine && rawLines[nextLine - 1] !== void 0
        ? rawLines[nextLine - 1].trim().slice(0, 260)
        : "";

      const changes = [];

      // 1. Call stack transitions
      const currFrames = curr.frames ?? [];
      const nextFrames = next.frames ?? [];
      if (nextFrames.length > currFrames.length) {
        const entered = nextFrames.at(-1);
        changes.push(`Call stack: entered ${entered.name}() (stack: ${nextFrames.map((f) => `${f.name}()`).join(" -> ")})`);
      } else if (nextFrames.length < currFrames.length) {
        const exited = currFrames.at(-1);
        const caller = nextFrames.at(-1);
        changes.push(`Call stack: returned from ${exited.name}() to ${caller ? `${caller.name}()` : "caller"}`);
      }

      // 2. Stack & heap memory cells
      const currCells = (curr.cells ?? []).filter((c) => c.region !== "literal");
      const nextCells = (next.cells ?? []).filter((c) => c.region !== "literal");
      const currCellMap = new Map(currCells.map((c) => [`${c.region}:${c.address}`, c]));
      const nextCellMap = new Map(nextCells.map((c) => [`${c.region}:${c.address}`, c]));

      for (const [key, nc] of nextCellMap.entries()) {
        const pc = currCellMap.get(key);
        const nVal = displayCell(nc);
        const addrHex = hex(nc.address);
        if (!pc || pc.name !== nc.name) {
          changes.push(`Created ${nc.name} (${typeName(nc.type)}) at ${addrHex} [${nc.region}] = ${nVal}`);
        } else {
          const pVal = displayCell(pc);
          if (!pc.freed && nc.freed) {
            changes.push(`Freed cell ${nc.name} at ${addrHex} (was ${pVal})`);
          } else if (pVal !== nVal) {
            changes.push(`Updated ${nc.name} (${typeName(nc.type)}) at ${addrHex}: ${pVal} -> ${nVal}`);
          }
        }
      }
      for (const [key, pc] of currCellMap.entries()) {
        if (!nextCellMap.has(key)) {
          changes.push(`Scope/frame exit removed ${pc.name} (${typeName(pc.type)}) at ${hex(pc.address)}`);
        }
      }

      // 3. Heap allocations
      const currAllocMap = new Map((curr.allocations ?? []).map((a) => [a.address, a]));
      for (const na of next.allocations ?? []) {
        const pa = currAllocMap.get(na.address);
        const addrHex = hex(na.address);
        if (!pa) {
          changes.push(`Heap allocated (${na.kind || "malloc"}): ${na.size} B at ${addrHex}`);
        } else if (!pa.freed && na.freed) {
          changes.push(`Heap block freed at ${addrHex} (${na.size} B) - pointers to ${addrHex} are now dangling`);
        } else if ((pa.preview ?? []).join(",") !== (na.preview ?? []).join(",")) {
          changes.push(`Heap block ${addrHex} slots: [${(pa.preview ?? []).join(", ")}] -> [${(na.preview ?? []).join(", ")}]`);
        }
      }

      // 4. Pointer target relationships
      const formatChain = ({ nodes, endpoint }) => {
        const chain = nodes.map((n) => `${n.name}(${displayCell(n)})`).join(" -> ");
        return endpoint ? `${chain} -> [${endpoint.label}]` : chain;
      };
      const currPtrMap = new Map(buildPointerChains(curr).map((ch) => [`${ch.nodes[0].name}@${hex(ch.nodes[0].address)}`, formatChain(ch)]));
      for (const ch of buildPointerChains(next)) {
        const ptrKey = `${ch.nodes[0].name}@${hex(ch.nodes[0].address)}`;
        const nextStr = formatChain(ch);
        const prevStr = currPtrMap.get(ptrKey);
        if (!prevStr) {
          changes.push(`Pointer relationship: ${nextStr}`);
        } else if (prevStr !== nextStr) {
          changes.push(`Pointer target changed: ${prevStr}  ==>  ${nextStr}`);
        }
      }

      // 5. Console stdout delta
      const prevOut = String(curr.output ?? "");
      const nextOut = String(next.output ?? "");
      if (nextOut.length > prevOut.length) {
        const delta = nextOut.slice(prevOut.length).slice(0, 200);
        changes.push(`Console stdout printed: ${JSON.stringify(delta)}`);
      }

      // 6. Terminal / pause markers on target step
      const isLastSnap = index + 1 === trace.steps.length - 1;
      if (next.done) {
        changes.push("Execution finishes on this step (program return complete).");
      } else if (isLastSnap && trace.awaitingInput) {
        changes.push("Execution pauses on scanf waiting for user console input.");
      } else if (isLastSnap && trace.error) {
        changes.push(`Note: after Step ${index + 2}, execution halts at Line ${trace.errorLine || 1} (${trace.error}).`);
      }

      if (changes.length === 0) {
        changes.push(`No memory cells or console output modified (${next.message || "control-flow / branch check"}).`);
      }

      return {
        available: true,
        fromStep: index + 1,
        toStep: index + 2,
        totalSteps: trace.steps.length,
        nextLine,
        nextCodeLine,
        nextMessage: String(next.message ?? "").slice(0, 400),
        changes: changes.slice(0, 32)
      };
    }, [dirty, trace, index, code, displayedError, waitingForInput]);

    const jumpToTraceStep = useCallback((targetIdx) => {
      if (dirty || !trace.steps.length) return;
      setPlaying(false);
      setIndex(Math.max(0, Math.min(trace.steps.length - 1, targetIdx)));
    }, [dirty, trace.steps.length]);

    const learnerSummary = useMemo(
      () => typeof buildLearnerProfileSummary === "function"
        ? buildLearnerProfileSummary(learningProfile, answers, questions)
        : "",
      [learningProfile, answers]
    );

    const aiTutor = useAiTutor({
      code,
      filename,
      dirty,
      traceContext: aiTraceContext,
      traceSteps: dirty ? null : trace.steps,
      nextStepInfo: aiNextStepInfo,
      currentTopic: currentExample?.topic || null,
      learnerSummary,
      onTutorSignal: recordTutorInteraction,
      onJumpTraceStep: jumpToTraceStep,
      onVisualise: () => visualise(),
      pendingSelection: pendingAiSelection,
      onConsumeSelection: consumeAiSelection,
      view,
      setView
    });
    const [explorerCompact, setExplorerCompact] = useState(false);
    useEffect(() => {
      setExplorerCompact(aiTutor.expanded);
    }, [aiTutor.expanded]);
    const [expandedRendered, setExpandedRendered] = useState(false);
    useEffect(() => {
      if (aiTutor.expanded) {
        setExpandedRendered(true);
        return;
      }
      if (!expandedRendered) return;
      const timer = setTimeout(() => setExpandedRendered(false), 240);
      return () => clearTimeout(timer);
    }, [aiTutor.expanded, expandedRendered]);
    const syncEditorSelection = useCallback(() => {
      const el = editorRef.current;
      if (!el) {
        setEditorSelection(null);
        return;
      }
      const start = el.selectionStart ?? 0;
      const end = el.selectionEnd ?? 0;
      if (end <= start) {
        setEditorSelection(null);
        return;
      }
      const raw = el.value.slice(start, end);
      if (!raw.trim()) {
        setEditorSelection(null);
        return;
      }
      const startLine = el.value.slice(0, start).split("\n").length;
      const adjustedEnd = raw.endsWith("\n") && end > start + 1 ? end - 1 : end;
      const endLine = el.value.slice(0, adjustedEnd).split("\n").length;
      setEditorSelection({ text: raw, startLine, endLine });
    }, []);
    useEffect(() => {
      setEditorSelection(null);
    }, [code, filename]);
    useTraceChanges(view === "workspace" ? state : void 0, workspaceRef);
    const memoryCells = state?.cells.filter((c) => c.region !== "literal").sort((a, b) => a.address - b.address) ?? [];
    const notice = (text) => {
      setToast(text);
    };
    useEffect(() => {
      try {
        const data = JSON.parse(localStorage.getItem("cscope-programs") ?? "[]");
        if (Array.isArray(data)) setSaved(data.filter((p) => p && typeof p.code === "string" && typeof p.name === "string" && typeof p.id === "string"));
        const a = JSON.parse(localStorage.getItem("cscope-answers") ?? "{}");
        if (a && typeof a === "object") setAnswers(a);
      } catch {
      }
      setReady(true);
    }, []);
    useEffect(() => {
      if (!toast) return;
      const t = setTimeout(() => setToast(""), 3500);
      return () => clearTimeout(t);
    }, [toast]);
    useEffect(() => {
      if (!playing) return;
      const t = setInterval(() => setIndex((i) => {
        if (i >= trace.steps.length - 1) {
          setPlaying(false);
          return i;
        }
        return i + 1;
      }), speed);
      return () => clearInterval(t);
    }, [playing, trace.steps.length, speed]);
    function visualise() {
      setInputLines([]);
      setPlaying(false);
      const next = traceC(code);
      setTrace(next);
      setIndex(0);
      setDirty(false);
      setSelectedAddress(null);
      setConsoleTab(next.steps.length ? "Output" : "Diagnostics");
    }
    function step(delta) {
      if (dirty || !trace.steps.length) return;
      setPlaying(false);
      setIndex((i) => Math.max(0, Math.min(trace.steps.length - 1, i + delta)));
    }
    function run() {
      if (dirty || waitingForInput || trace.steps.length < 2) return;
      if (index >= trace.steps.length - 1) setIndex(0);
      setPlaying((p) => !p);
    }
    function submitTerminalInput(event) {
      event.preventDefault();
      if (!waitingForInput || !terminalField.current) return;
      const lines = [...inputLines, terminalField.current.value];
      const next = traceC(code, lines);
      terminalField.current.value = "";
      setInputLines(lines);
      setTrace(next);
      setIndex(Math.min(index, next.steps.length - 1));
    }
    const updateCode = useCallback((nextCode) => {
      setCode(nextCode);
      setDirty(true);
      setPlaying(false);
    }, []);
    useEffect(() => {
      const editor = editorRef.current;
      if (!editor) return;
      let inserting = false;
      function handleInput(event) {
        if (!editor || inserting || event.isComposing || !event.cancelable) return;
        const edit = bracketEdit(editor.value, editor.selectionStart, editor.selectionEnd, event.inputType, event.data);
        if (!edit) return;
        event.preventDefault();
        if (edit.start === edit.end && !edit.text) {
          editor.setSelectionRange(edit.selectionStart, edit.selectionEnd);
          return;
        }
        editor.setSelectionRange(edit.start, edit.end);
        inserting = true;
        const applied = edit.text ? document.execCommand("insertText", false, edit.text) : document.execCommand("delete");
        inserting = false;
        if (!applied) editor.setRangeText(edit.text);
        editor.setSelectionRange(edit.selectionStart, edit.selectionEnd);
        updateCode(editor.value);
      }
      editor.addEventListener("beforeinput", handleInput);
      return () => editor.removeEventListener("beforeinput", handleInput);
    }, [view, updateCode]);
    useEffect(() => {
      function key(e) {
        const isInput = ["TEXTAREA", "INPUT", "SELECT"].includes(e.target?.tagName);
        if ((e.metaKey || e.ctrlKey) && e.key === "Enter") {
          e.preventDefault();
          visualise();
        }
        if ((e.metaKey || e.ctrlKey) && e.key === "s") {
          e.preventDefault();
          setSaveName(filename);
          setSaveOpen(true);
        }
        if (!e.defaultPrevented && !isInput && !help && !saveOpen && view === "workspace") {
          const aiVizActive = aiTutor.expanded && aiTutor.workspaceTab === "visualiser" && Boolean(aiTutor.activeVizEntry?.visualisation);
          if (e.key === "ArrowRight") {
            e.preventDefault();
            if (aiVizActive) aiTutor.stepActiveViz(1);
            else step(1);
          }
          if (e.key === "ArrowLeft") {
            e.preventDefault();
            if (aiVizActive) aiTutor.stepActiveViz(-1);
            else step(-1);
          }
          if (e.code === "Space" && !aiTutor.expanded && !["BUTTON", "A"].includes(e.target?.tagName)) {
            e.preventDefault();
            run();
          }
        }
        if (e.key === "Escape") {
          setHelp(false);
          setSaveOpen(false);
          setExampleMenu(false);
          setConfirmAction(null);
        }
      }
      window.addEventListener("keydown", key);
      return () => window.removeEventListener("keydown", key);
    });
    function replaceProgram(nextCode, name, id = null) {
      const apply = () => {
        setInputLines([]);
        setPlaying(false);
        setCode(nextCode);
        setFilename(name);
        setProgramId(id);
        const next = traceC(nextCode);
        setTrace(next);
        setIndex(0);
        setDirty(false);
        setSelectedAddress(null);
        setView("workspace");
        setExampleMenu(false);
        setConsoleTab("Output");
      };
      const unsaved = programId ? saved.find((p) => p.id === programId)?.code !== code : !examples.some((e) => e.code === code) && code !== blank;
      if (unsaved) setConfirmAction({ title: "Replace your unsaved edits?", action: apply });
      else apply();
    }
    function persist(next) {
      try {
        localStorage.setItem("cscope-programs", JSON.stringify(next));
        setSaved(next);
        return true;
      } catch {
        notice("Browser storage is full or unavailable. Export your .c file instead.");
        return false;
      }
    }
    function saveProgram() {
      const name = saveName.trim();
      if (!name) return;
      const finalName = name.endsWith(".c") ? name : name + ".c";
      const id = programId ?? newProgramId();
      const p = { id, name: finalName, code, updated: (new Date()).toISOString() };
      if (persist([p, ...saved.filter((s) => s.id !== id)])) {
        setProgramId(id);
        setFilename(finalName);
        setSaveOpen(false);
        notice("Program saved in this browser.");
      }
    }
    function download(codeToExport = code, name = filename) {
      const blob = new Blob([codeToExport], { type: "text/plain" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = name;
      a.click();
      URL.revokeObjectURL(url);
    }
    function selectAnswer(q, answer) {
      const prevAnswer = answers[q];
      const next = { ...answers, [q]: answer };
      setAnswers(next);
      try {
        localStorage.setItem("cscope-answers", JSON.stringify(next));
      } catch {
      }
      const qObj = questions[q];
      if (qObj && prevAnswer !== answer) {
        recordPracticeAttempt(qObj.topic, answer === qObj.answer);
      }
    }
    function scrollEditor(e) {
      if (preRef.current) {
        preRef.current.scrollTop = e.currentTarget.scrollTop;
        preRef.current.scrollLeft = e.currentTarget.scrollLeft;
      }
      if (lineRef.current) lineRef.current.scrollTop = e.currentTarget.scrollTop;
    }
    const activeLine = displayedError ? trace.errorLine : state?.line;
    useEffect(() => {
      window.scrollTo({ top: 0, behavior: "instant" });
    }, [view]);
    const targetScrollLine = aiTutor.activeVizCodeLine || activeLine;
    useEffect(() => {
      const el = editorRef.current;
      if (!el || !targetScrollLine || dirty) return;
      const styles = getComputedStyle(el);
      const lineHeight = parseFloat(styles.lineHeight);
      const top = (targetScrollLine - 1) * lineHeight + parseFloat(styles.paddingTop);
      if (top < el.scrollTop + 15 || top + lineHeight > el.scrollTop + el.clientHeight - 15) {
        el.scrollTop = Math.max(0, top - el.clientHeight / 2);
        if (preRef.current) preRef.current.scrollTop = el.scrollTop;
        if (lineRef.current) lineRef.current.scrollTop = el.scrollTop;
      }
    }, [targetScrollLine, dirty, view]);
    const filteredExamples = examples.filter((e) => (topic === "All topics" || e.topic === topic) && `${e.title} ${e.description} ${e.topic}`.toLowerCase().includes(search.toLowerCase()));
    return h("div", { className: "app-shell" }, h("header", { className: "topbar" }, h("button", { className: "brand", onClick: () => setView("workspace"), "aria-label": "CScope home" },
      h("span", { className: "brand-mark" }, h(Braces, { size: 23 }), h("span", null)),
      h("span", null, "C", h("span", { className: "brand-scope" }, "Scope"))
    ), h("div", { className: "brand-divider" }), h("span", { className: "tagline" }, "A little clarity for your C."), h("div", { className: "topbar-actions" }, h("button", { className: "button quiet", onClick: () => replaceProgram(blank, "untitled.c") },
      h(Plus, { size: 16 }),
      "New program"
    ), h("button", { className: "button soft", onClick: () => {
      setView("examples");
      setPlaying(false);
    } }, h(BookOpen, { size: 16 }), "Explore examples")), h("div", { className: "top-right" },
      h("span", { className: "campus" }, h("span", { className: "status-dot" }), " BUILT FOR BITS GOA"),
      h(ThemeToggle, null),
      h("button", { className: "help-button", onClick: () => setHelp(true) },
        h(CircleHelp, { size: 16 }),
        h("span", null, "Quick guide")
      ),
      h("span", { className: "avatar" }, "C")
    )), h("aside", { className: "rail" }, h("nav", null, [{ id: "workspace", icon: Code2, label: "Workspace" }, { id: "examples", icon: BookOpen, label: "Examples" }, { id: "practice", icon: CheckCheck, label: "Practice" }, { id: "saved", icon: FolderOpen, label: "Saved" }].map(({ id, icon: Icon, label }) => h("button", { key: id, "aria-label": label, className: `rail-item ${view === id ? "active" : ""}`, onClick: () => {
      setView(id);
      setPlaying(false);
    }, "aria-current": view === id ? "page" : void 0 }, h(Icon, { size: 21 }), h("span", null, label), id === "saved" && saved.length > 0 && h("i", null, saved.length)))), h("div", { className: "rail-bottom" },
      h("button", { className: "rail-item", onClick: () => setHelp(true) },
        h(CircleHelp, { size: 20 }),
        h("span", null, "Guide")
      ),
      h("span", { className: "rail-credit" },
        h("span", { className: "credit-line" }, "Made with ♥️"),
        h("br", null),
        h("span", { className: "credit-line" }, "by Anmol Dhingra")
      ),
      h("span", { className: "version" }, "v1.2")
    )), h("main", {
      ref: workspaceRef,
      className: view === "workspace" ? `workspace-main ${aiTutor.expanded ? "ai-workspace-mode" : ""}` : void 0
    }, view === "workspace" && h(React.Fragment, null, h("div", { className: "workspace-heading" },
      h("h1", null, "Less guessing. ", h("span", null, "More understanding.")),
      h("p", null, "Write C. Explore it one step at a time.")
    ), h("section", {
      className: [
        "playback explorer",
        displayedError && "playback-error",
        dirty && "explorer-dirty",
        explorerCompact && "explorer-compact"
      ].filter(Boolean).join(" "),
      "aria-label": "Line-by-line explorer"
    }, h("div", { className: "explorer-top" },
      h("div", { className: "explorer-heading" },
        h("span", { className: "explorer-icon" }, h(CornerDownRight, { size: 20 })),
        h("div", null,
          h("h2", null, "Line-by-line explorer"),
          h("p", null,
            dirty ? "Press Visualise to step through your edits." : "Step forward. Watch the highlighted line and memory change."
          )
        )
      ),
      h("div", { className: "explorer-top-actions" },
        h("button", { className: "button primary explorer-build", onClick: visualise },
          h(Play, { size: 14, fill: "currentColor" }),
          "Visualise",
          h("span", { className: "keycap" }, "⌘ ↵")
        ),
        h("button", {
          type: "button",
          className: "explorer-peek-btn is-open",
          onClick: () => setExplorerCompact(true),
          title: "Minimise Line-by-line explorer",
          "aria-label": "Minimise Line-by-line explorer"
        }, h(ChevronDown, { size: 16 }))
      )
    ), h("div", { className: "explorer-stepbar" },
      h("div", { className: "playback-controls" },
        h("button", { title: "Reset trace", "aria-label": "Reset trace", onClick: visualise, disabled: dirty || !trace.steps.length },
          h(RotateCcw, { size: 17 })
        ),
        h("button", {
          className: "button explorer-back",
          title: "Previous step (left arrow)",
          "aria-label": "Previous step",
          onClick: () => step(-1),
          disabled: dirty || index === 0
        },
          h(ChevronLeft, { size: 18 }),
          h("span", null, "Back")
        ),
        h("button", {
          className: "button primary explorer-next",
          title: "Next step (right arrow)",
          "aria-label": "Next step",
          onClick: () => step(1),
          disabled: dirty || index >= trace.steps.length - 1
        },
          "Next step",
          h(ChevronRight, { size: 18 })
        ),
        h("button", {
          className: "button explorer-play",
          title: playing ? "Pause" : "Play trace",
          "aria-label": playing ? "Pause trace" : "Play trace",
          onClick: run,
          disabled: dirty || waitingForInput || trace.steps.length < 2
        },
          playing ? h(Pause, { size: 14, fill: "currentColor" }) : h(Play, { size: 14, fill: "currentColor" }),
          h("span", null, playing ? "Pause" : "Play")
        ),
        h("span", { className: "playback-divider" }),
        h("span", { className: "step-count" },
          "Step ",
          h("strong", null, dirty || !trace.steps.length ? "—" : index + 1),
          h("span", null, "/ ", dirty ? "—" : trace.steps.length)
        ),
        h("select", { "aria-label": "Playback speed", value: speed, onChange: (e) => setSpeed(Number(e.target.value)) },
          h("option", { value: 2e3 }, "0.5×"),
          h("option", { value: 1100 }, "1×"),
          h("option", { value: 500 }, "2×")
        )
      ),
      h("div", { className: "step-explanation", "data-trace-always": true, "aria-live": "polite" },
        h("span", { className: "line-chip" }, dirty ? "EDITED" : `LINE ${activeLine ?? 1}`),
        h("span", null,
          dirty ? "Visualise your changes to enable playback." : displayedError ? trace.error : state?.message ?? trace.error ?? "Ready to visualise."
        )
      ),
      explorerCompact && h("div", { className: "explorer-compact-actions" },
        h("button", {
          type: "button",
          className: "button primary explorer-build explorer-compact-build",
          onClick: visualise,
          title: "Visualise code (Cmd/Ctrl + Enter)"
        },
          h(Play, { size: 12, fill: "currentColor" }),
          "Visualise"
        ),
        h("button", {
          type: "button",
          className: "explorer-peek-btn",
          onClick: () => setExplorerCompact(false),
          title: "Expand Line-by-line explorer",
          "aria-label": "Expand Line-by-line explorer"
        }, h(ChevronDown, { size: 16 }))
      )
    ), h("input", { className: "trace-progress", type: "range", "aria-label": "Execution step", min: 0, max: Math.max(0, trace.steps.length - 1), value: dirty || !trace.steps.length ? 0 : index, disabled: dirty || !trace.steps.length, onChange: (e) => {
      setPlaying(false);
      setIndex(Number(e.target.value));
    } })), h("div", { className: `workspace-grid ${aiTutor.expanded ? "ai-workspace-active" : ""}` }, h("section", { className: "editor-card" }, h("div", { className: "editor-toolbar" }, h("div", { className: "file-tab" },
      h(FileCode2, { size: 16 }),
      h("span", null, filename),
      h("span",
        { className: `file-dot ${dirty ? "unsaved" : ""}`, title: dirty ? "Code changed; visualise again" : "Trace ready" }
      )
    ), h("div", { className: "editor-tools" }, h("button", { title: "Export .c file", "aria-label": "Export .c file", onClick: () => download() },
      h(ArrowDownToLine, { size: 16 })
    ), h("button", { title: "Save program", "aria-label": "Save program", onClick: () => {
      setSaveName(filename);
      setSaveOpen(true);
    } }, h(Save, { size: 16 })), h("div", { className: "example-dropdown" },
      h("button", {
        "aria-label": "Choose a guided example",
        "aria-expanded": exampleMenu,
        onClick: () => setExampleMenu(!exampleMenu)
      },
        h(ChevronDown, { size: 16 })
      ),
      exampleMenu && h("div", { className: "dropdown-menu" },
        examples.map((e) => h("button", { key: e.id, onClick: () => replaceProgram(e.code, e.file) }, e.title, h("small", null, e.topic)))
      )
    ))), h("div", { className: "code-area" }, h("div", { className: "line-numbers", ref: lineRef },
      code.split("\n").map((_, i) => {
        const isExecLine = !dirty && activeLine === i + 1;
        const isAiVizLine = !dirty && !isExecLine && aiTutor.activeVizCodeLine === i + 1;
        return h("div", {
          className: [isExecLine && "active-line", isAiVizLine && "ai-focus-line"].filter(Boolean).join(" "),
          key: i
        },
          isExecLine && h("span", { className: "execution-caret" }, "›"),
          i + 1
        );
      })
    ), h("pre", { ref: preRef, "aria-hidden": "true", className: "code-highlight" },
      codeLines.map((tokens, i) => {
        const isExecLine = !dirty && activeLine === i + 1;
        const isAiVizLine = !dirty && !isExecLine && aiTutor.activeVizCodeLine === i + 1;
        return h("div", {
          "data-trace-always": isExecLine && !displayedError ? "" : void 0,
          className: isExecLine
            ? displayedError ? "error-code-line" : "current-code-line"
            : isAiVizLine ? "ai-focus-code-line" : "",
          key: i
        },
          h(HighlightLine, { tokens })
        );
      })
    ), h("textarea", { ref: editorRef, "aria-label": "C code editor", spellCheck: false, autoCapitalize: "off", autoComplete: "off", autoCorrect: "off", value: code, onScroll: scrollEditor, onSelect: syncEditorSelection, onMouseUp: syncEditorSelection, onKeyUp: syncEditorSelection, onChange: (e) => updateCode(e.target.value), onKeyDown: (e) => {
      if (e.key === "Tab" && !e.shiftKey && !e.ctrlKey && !e.metaKey) {
        e.preventDefault();
        const el = e.currentTarget, start = el.selectionStart, end = el.selectionEnd;
        updateCode(code.slice(0, start) + "    " + code.slice(end));
        requestAnimationFrame(() => el.setSelectionRange(start + 4, start + 4));
      }
    } }), editorSelection && h("button", {
      type: "button",
      className: "editor-ask-btn",
      onMouseDown: (e) => e.preventDefault(),
      onClick: () => setPendingAiSelection({ ...editorSelection, id: Date.now() }),
      title: "Ask CScope AI about the highlighted lines"
    },
      h(CScopeLogoIcon, { size: 15 }),
      h("span", null, "Ask CScope AI"),
      h("span", { className: "editor-ask-lines" },
        editorSelection.startLine === editorSelection.endLine
          ? `L${editorSelection.startLine}`
          : `L${editorSelection.startLine}–${editorSelection.endLine}`
      )
    )), h("div", { className: "editor-meta" },
      h("span", null, h("span", { className: "c-badge" }, "C"), "C learning subset"),
      h("span", null, code.split("\n").length, " lines", h("span", { className: "meta-separator" }, "·"), "UTF-8")
    ), dirty && h("div", { className: "editor-visualise-prompt" },
      h("span", null, "Trace out of date"),
      h("button", { className: "button soft", onClick: visualise },
        h(Play, { size: 13, fill: "currentColor" }),
        "Visualise code"
      )
    ), h("div", { className: "console" }, h("div", { className: "console-header" }, h("div", null, ["Output", "Diagnostics"].map((tab) => {
      const hasIssue = tab === "Diagnostics" && !dirty && Boolean(trace.error);
      return h(
        "button",
        {
          className: [consoleTab === tab && "selected", hasIssue && "has-diagnostic"].filter(Boolean).join(" "),
          "aria-label": hasIssue ? "Diagnostics (error)" : void 0,
          key: tab,
          onClick: () => setConsoleTab(tab)
        },
        tab === "Output" && h(Terminal, { size: 13 }),
        tab
      );
    })), h("span", null,
      waitingForInput ? "Waiting for input" : dirty ? "Awaiting visualisation" : displayedError ? "Execution paused" : state?.done ? "Process finished" : "Console"
    )), h("pre", { ref: terminalOutput, "aria-live": "polite", "data-trace-output": consoleTab === "Output" ? "" : void 0 },
      consoleTab === "Diagnostics" ? dirty ? "Code changed. Visualise to check this program." : trace.error ? trace.error : "No issues found in the current trace.\nAddresses are simulated; this is not a native compiler." : state?.output || h("span", { className: "console-placeholder" }, "// Your program’s output will appear here.")
    ), waitingForInput && consoleTab === "Output" && h("form", { className: "terminal-input", onSubmit: submitTerminalInput },
      h("span", { "aria-hidden": "true" }, "›"),
      h("input",
        {
          ref: terminalField,
          "aria-label": "Program input",
          placeholder: "Type input and press Enter",
          maxLength: 4096,
          autoComplete: "off",
          spellCheck: false
        }
      ),
      h("button", { type: "submit", className: "button soft" }, "Send")
    ))), h("div", { className: "workspace-right-slot" }, h("div", { className: `visualisation-area ${aiTutor.expanded ? "is-occluded" : "is-active"}` }, h("div", { className: "visualisation-header" },
      h("h2", null,
        h("span", { className: `status-dot ${playing ? "pulse" : ""}` }),
        dirty ? "Ready when you are" : "Memory, made visible"
      ),
      h("span", { className: "live-tag" },
        dirty ? "NOT RUN" : displayedError ? "STOPPED" : waitingForInput ? "AWAITING INPUT" : playing ? "RUNNING" : state?.done ? "COMPLETE" : "LIVE TRACE"
      )
    ), h("div", { className: "panels-grid" }, h(Panel, {
      icon: Braces,
      title: "Variables",
      tag: h("span", { className: "panel-tag" }, state?.frames.at(-1)?.name ?? "main", "()"),
      className: "variables-panel"
    }, h("div", { className: "table-scroll" }, h("table", { className: "variables-table" }, h("thead", null,
      h("tr", null, h("th", null, "Name"), h("th", null, "Type"), h("th", null, "Value"), h("th", null, "Address"))
    ), h("tbody", null, state?.variables.filter((v) => v.frame === state.frames.at(-1)?.id).flatMap((v) => {
      const cells = state.cells.filter((c) => c.region === "stack" && c.address >= v.address && c.address < v.address + v.size);
      return cells.map((c) => h("tr", {
        "data-trace-cell": c.address,
        key: `${v.name}-${c.address}`,
        onClick: () => setSelectedAddress(c.address),
        className: `${state.changed.includes(c.address) ? "changed" : ""} ${selectedAddress === c.address ? "cell-selected" : ""}`
      },
        h("td", null, h("button", { className: "variable-name", onClick: () => setSelectedAddress(c.address) }, c.name)),
        h("td", null, h("span", { className: `type-tag ${c.type.ptr ? "pointer" : ""}` }, typeName(c.type))),
        h("td", { className: "value" }, displayCell(c)),
        h("td", { className: "address" }, hex(c.address))
      ));
    }))), !state?.variables.some((v) => v.frame === state.frames.at(-1)?.id) && h(Empty, null, dirty ? "Visualise your code to inspect variables." : "Variables appear as they are declared.")), h("div", { className: "panel-foot" },
      h("span", { className: "legend-dot green" }),
      " Changed this step ",
      h("span", { className: "spacer" }),
      h("span", null, "? = uninitialised")
    )), h(Panel, {
      icon: CornerDownRight,
      title: "Pointers & addresses",
      tag: h("span", { className: "tiny-label" }, "FOLLOW THE CONNECTION"),
      className: "pointer-panel"
    },
      h("div", { className: "pointer-body" },
        pointerChains.length ? h(PointerChains, { chains: pointerChains, selectAddress: setSelectedAddress }) : h(Empty, null,
          h(CornerDownRight, { size: 27 }),
          h("span", null, dirty ? "Visualise to connect the dots." : "Declare a pointer to see where it leads.")
        )
      ),
      h("div", { className: "panel-foot purple-note" }, "A pointer stores an address, not the value itself.")
    ), h(Panel, {
      icon: Layers3,
      title: "Stack & heap",
      tag: h("span", { className: "tiny-label" }, "MEMORY REGIONS"),
      className: "stack-panel"
    },
      h("div", { className: "regions" },
        h("div", { className: "region stack" },
          h("div", { className: "region-label" },
            h("span", { className: "legend-dot green" }),
            "STACK",
            h("span", null, "automatic")
          ),
          state?.frames.length ? [...state.frames].reverse().map((frame, i) => h("div", { className: "stack-frame", "data-trace-frame": frame.id, key: frame.id },
            h("div", { className: "frame-label" }, frame.name, "()", h("span", null, i === 0 ? "current frame" : "waiting")),
            state.variables.some((v) => v.frame === frame.id) ? [...state.variables].filter((v) => v.frame === frame.id).reverse().map((v) => h("button", {
              className: "stack-item",
              "data-trace-cell": v.address,
              key: v.address,
              onClick: () => setSelectedAddress(v.address)
            },
              h("span", null, v.name, h("small", null, typeName(v.type))),
              h("span", null, v.size, " B")
            )) : h("div", { className: "region-empty" }, "No local variables yet")
          )) : h("div", { className: "region-empty" }, "Visualise to see stack frames"),
          h("span", { className: "region-hint" }, "Managed by scope ", h(ArrowDown, { size: 11 }))
        ),
        h("div", { className: "region heap" },
          h("div", { className: "region-label" },
            h("span", { className: "legend-dot amber" }),
            "HEAP",
            h("span", null, "dynamic")
          ),
          state?.allocations.length ? state.allocations.map((a) => h("button", {
            "data-trace-allocation": a.address,
            key: a.address,
            className: `allocation ${a.freed ? "freed" : ""}`,
            onClick: () => setSelectedAddress(a.address)
          },
            h("strong", null, hex(a.address), h("span", null, a.size, " B")),
            h("span", null,
              a.freed ? "Freed allocation" : a.kind === "calloc" ? "calloc · zero-initialised" : "Allocated · malloc"
            ),
            h("span", { className: "heap-preview-label" }, a.previewUnit),
            h("span", { className: "heap-values" },
              a.preview.map((value, i) => h("code", { key: i }, value)),
              a.hiddenSlots > 0 && h("small", null, "+", a.hiddenSlots, " more")
            )
          )) : h("div", { className: "heap-empty" },
            h(Database, { size: 24 }),
            h("span", null, "No allocations yet"),
            h("small", null, "malloc() and calloc() make room here.")
          ),
          h("span", { className: "region-hint" }, "Managed by you")
        )
      )
    ), h(Panel, {
      icon: MemoryStick,
      title: "Memory map",
      tag: h("button", { className: `text-toggle ${showBytes ? "is-on" : ""}`, onClick: () => setShowBytes(!showBytes) },
        showBytes ? "Values" : "Bytes",
        h(ChevronRight, { size: 12 })
      ),
      className: "memory-panel"
    },
      h("div", { className: "table-scroll" },
        h("table", { className: "memory-table" },
          h("thead", null,
            h("tr", null,
              h("th", null, "Address"),
              h("th", null, showBytes ? "Bytes (little-endian)" : "Value"),
              h("th", null, "Belongs to")
            )
          ),
          h("tbody", null,
            memoryCells.map((c) => h("tr", {
              "data-trace-cell": c.address,
              key: `${c.address}-${c.name}`,
              onClick: () => setSelectedAddress(c.address),
              className: `${state?.changed.includes(c.address) ? "changed" : ""} ${c.freed ? "freed" : ""} ${selectedAddress === c.address ? "cell-selected" : ""}`
            },
              h("td", { className: "address" }, hex(c.address)),
              h("td", null,
                h("span", { className: `memory-value ${c.type.ptr ? "purple-value" : ""}` },
                  showBytes ? c.value === null ? "??" : Array.from({ length: c.type.ptr ? 8 : c.type.base === "char" ? 1 : c.type.base === "size_t" ? 8 : 4 }, (_, i) => Number(BigInt(c.value) >> BigInt(i * 8) & BigInt(255)).toString(16).padStart(2, "0")).join(" ") : displayCell(c)
                )
              ),
              h("td", null, c.name, c.freed && h("span", { className: "freed-label" }, "freed"))
            ))
          )
        ),
        !memoryCells.length && h(Empty, null, "Watch memory fill as your program runs.")
      ),
      h("div", { className: "panel-foot" },
        h("span", { className: "legend-dot green" }),
        "Stack",
        h("span", { className: "legend-dot amber" }),
        "Heap",
        h("span", { className: "legend-dot purple" }),
        "Pointer"
      )
    ))), (aiTutor.expanded || expandedRendered) && h(AiExpandedWorkspace, {
      tutor: aiTutor,
      closing: !aiTutor.expanded,
      onSelectAddress: setSelectedAddress,
      onJumpTraceStep: jumpToTraceStep
    }))), h("div", { className: "learning-note" },
      h("span", { className: "bulb-icon" }, h(Lightbulb, { size: 18 })),
      h("div", null,
        h("strong", null, currentExample ? "A small thing to notice" : "Make a prediction first"),
        h("p", null,
          currentExample?.goal ?? "Before stepping forward, predict which value will change. Then check it against the memory panels."
        )
      ),
      h("button", { onClick: () => setView("practice") }, "Test your understanding", h(ArrowRight, { size: 15 }))
    ), h("footer", null,
      h("span", null,
        h("span", { className: "status-dot" }),
        h("span", { className: "workspace-footer-description" }, "A learning tool, built with batchmates in mind."),
        h("span", { className: "workspace-credit" },
          h("span", { className: "credit-line" }, "Made with ♥️"),
          h("br", null),
          h("span", { className: "credit-line" }, "by Anmol Dhingra")
        )
      ),
      h("button", { onClick: () => setHelp(true) },
        "Simulated addresses · 64-bit teaching model",
        h(CircleHelp, { size: 12 })
      )
    )), view === "examples" && h(React.Fragment, null,
      h("div", { className: "page-heading" },
        h("div", null,
          h("div", { className: "eyebrow" }, "LEARN BY STEPPING THROUGH"),
          h("h1", null, "Small programs. ", h("span", null, "Big lightbulb moments.")),
          h("p", null, "Pick a concept, make a prediction, and let the memory tell the story.")
        ),
        h("span", { className: "collection-count" }, String(examples.length).padStart(2, "0"), " GUIDED EXAMPLES")
      ),
      h("div", { className: "collection-toolbar" },
        h("label", { className: "search-field" },
          h(Search, { size: 17 }),
          h("input",
            {
              "aria-label": "Search examples",
              placeholder: "Find a concept…",
              value: search,
              onChange: (e) => setSearch(e.target.value)
            }
          )
        ),
        h("div", { className: "filter-pills" },
          ["All topics", "Pointers", "Strings", "Arrays", "Structures", "Heap", "Functions"].map((t) => h("button", { className: topic === t ? "selected" : "", key: t, onClick: () => setTopic(t) }, t))
        )
      ),
      h("div", { className: "example-grid" },
        filteredExamples.map((e, i) => h("article", { className: "example-card", key: e.id },
          h("div", { className: "example-card-top" },
            h("span", { className: `example-icon icon-${e.topic.toLowerCase()}` },
              e.topic === "Heap" ? h(Database, null) : e.topic === "Structures" ? h(Layers3, null) : e.topic === "Strings" ? h(Code2, null) : h(CornerDownRight, null)
            ),
            h("span", null, e.level, " ", h("span", null, "·"), " ", e.minutes, " min")
          ),
          h("span", { className: "card-topic" }, e.topic),
          h("h2", null, e.title),
          h("p", null, e.description),
          h("pre", null,
            h(Highlight,
              {
                code: e.code.split("\n").filter((l) => /int \*|char |struct Student student|int marks|int x/.test(l)).slice(0, 2).join("\n")
              }
            )
          ),
          h("button", { className: "example-open", onClick: () => replaceProgram(e.code, e.file) },
            "Open in workspace",
            h(ArrowRight, { size: 17 })
          )
        ))
      ),
      !filteredExamples.length && h(Empty, null, "No examples match. Try another concept."),
      h("div", { className: "collection-tip" },
        h(Lightbulb, { size: 20 }),
        h("p", null,
          "Start with ",
          h("strong", null, "Follow the pointer"),
          ". Change a value, visualise again, and compare what happens."
        )
      )
    ), view === "practice" && h(React.Fragment, null, h("div", { className: "page-heading" },
      h("div", null,
        h("div", { className: "eyebrow" }, "PAUSE. PREDICT. UNDERSTAND."),
        h("h1", null, "A little practice. ", h("span", null, "A lot more clarity.")),
        h("p", null, "Short questions to check your mental model. No timer, no pressure.")
      ),
      h("span", { className: "practice-progress" },
        h(CheckCheck, { size: 17 }),
        Object.entries(answers).filter(([q, a]) => questions[Number(q)]?.answer === a).length,
        " / ",
        questions.length,
        " understood"
      )
    ), typeof ConceptProfileCard === "function" && h(ConceptProfileCard, {
      profile: learningProfile,
      answers,
      questions,
      examples,
      onSetConfidence: setTopicConfidence,
      onToggleCollapsed: toggleProfileCollapsed,
      onResetProfile: () => {
        resetLearningProfile();
        notice("Learning profile reset.");
      },
      onOpenExample: (ex) => replaceProgram(ex.code, ex.file),
      onPracticeWithAi: (topicName) => aiTutor.startTopicPractice(topicName)
    }), h("div", { className: "practice-grid" }, questions.map((q, qi) => h("article", { className: "question-card", key: q.title }, h("div", { className: "question-top" },
      h("span", { className: "question-number" }, "0", qi + 1),
      h("span", { className: "card-topic" }, q.topic),
      answers[qi] === q.answer && h(Check, { size: 18, className: "correct-check" })
    ), h("h2", null, q.title), h("pre", null, h(Highlight, { code: q.code })), h("p", null, q.question), h("div", { className: "answer-options" },
      q.options.map((o, i) => h("button", {
        key: o,
        className: answers[qi] === i ? i === q.answer ? "correct" : "incorrect" : "",
        onClick: () => selectAnswer(qi, i)
      },
        h("span", null, String.fromCharCode(65 + i)),
        o,
        answers[qi] === i && i === q.answer && h(Check, { size: 16 })
      ))
    ), answers[qi] !== void 0 && h("div", { className: `answer-explanation ${answers[qi] === q.answer ? "correct" : "incorrect"}` }, h("strong", null, answers[qi] === q.answer ? "That’s it." : "Trace it again."), h("p", null, q.explanation), h("div", { className: "answer-explanation-actions" }, h("button", { onClick: () => {
      const e = examples.find((e2) => e2.id === q.example);
      replaceProgram(e.code, e.file);
    } }, "See it in memory", h(ArrowRight, { size: 14 })), answers[qi] !== q.answer && h("button", {
      type: "button",
      className: "answer-ai-handoff",
      onClick: () => aiTutor.startTopicPractice(q.topic, {
        questionTitle: q.title,
        snippet: q.code
      })
    }, h(CScopeLogoIcon, { size: 13 }), `Practise ${q.topic} with AI`)))))), h("div", { className: "practice-reset-bar" }, h("button", { className: "button quiet reset-practice", onClick: () => {
      setAnswers({});
      try {
        localStorage.removeItem("cscope-answers");
      } catch {
      }
      notice("Practice answers reset.");
    } }, "Reset practice answers", h(RotateCcw, { size: 14 })), h("button", { className: "button quiet reset-practice", onClick: () => {
      resetLearningProfile();
      notice("Learning profile reset.");
    } }, "Reset learning profile", h(RotateCcw, { size: 14 })))), view === "saved" && h(React.Fragment, null, h("div", { className: "page-heading" },
      h("div", null,
        h("div", { className: "eyebrow" }, "YOUR LITTLE C COLLECTION"),
        h("h1", null, "Good code is ", h("span", null, "worth revisiting.")),
        h("p", null, "Programs saved in this browser. Export a .c file to keep a separate copy.")
      ),
      h("button", { className: "button primary", onClick: () => replaceProgram(blank, "untitled.c") },
        h(Plus, { size: 16 }),
        "New program"
      )
    ), ready && saved.length === 0 ? h("div", { className: "saved-empty" },
      h("span", null, h(FolderOpen, { size: 35 })),
      h("h2", null, "Your next “I get it” starts here."),
      h("p", null, "Save a program from the workspace to build your own collection."),
      h("button", { className: "button soft", onClick: () => setView("workspace") },
        "Back to workspace",
        h(ArrowRight, { size: 16 })
      )
    ) : h("div", { className: "saved-grid" }, saved.map((p) => h("article", { key: p.id, className: "saved-card" }, h("div", { className: "saved-card-heading" }, h(FileCode2, { size: 21 }), h("h2", null, p.name), h("button", { "aria-label": `Delete ${p.name}`, onClick: () => setConfirmAction({ title: `Delete ${p.name}?`, action: () => {
      if (persist(saved.filter((s) => s.id !== p.id))) {
        if (programId === p.id) setProgramId(null);
        notice("Program deleted.");
      }
    } }) }, h(Trash2, { size: 16 }))), h("p", null,
      "Saved ",
      new Date(p.updated).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" }),
      " · ",
      p.code.split("\n").length,
      " lines"
    ), h("pre", null, h(Highlight, { code: p.code.split("\n").slice(0, 7).join("\n") })), h("div", null,
      h("button", { className: "button soft", onClick: () => replaceProgram(p.code, p.name, p.id) },
        "Open program",
        h(ArrowRight, { size: 15 })
      ),
      h("button", { className: "icon-button", "aria-label": `Export ${p.name}`, onClick: () => download(p.code, p.name) },
        h(ArrowDownToLine, { size: 17 })
      )
    )))), h("div", { className: "collection-tip" },
      h(Save, { size: 20 }),
      h("p", null,
        "Browser saves are local to this device and may be cleared with browser data. Use the export button for a portable backup."
      )
    ))), toast && h("div", { role: "status", className: "toast" },
      h(Check, { size: 16 }),
      toast,
      h("button", { "aria-label": "Dismiss notification", onClick: () => setToast("") }, h(X, { size: 14 }))
    ), saveOpen && h("div", { className: "modal-backdrop", onClick: () => setSaveOpen(false) }, h("section", {
      className: "modal save-modal",
      role: "dialog",
      "aria-modal": "true",
      "aria-labelledby": "save-title",
      onClick: (e) => e.stopPropagation()
    }, h("button", { className: "modal-close", "aria-label": "Close save dialog", onClick: () => setSaveOpen(false) },
      h(X, { size: 20 })
    ), h("span", { className: "modal-icon" }, h(Save, { size: 24 })), h("h2", { id: "save-title" }, "Keep this one."), h("p", null, "Save your code in this browser and return to it from Saved."), h("form", { onSubmit: (e) => {
      e.preventDefault();
      saveProgram();
    } }, h("label", { htmlFor: "program-name" }, "Program name"), h("input",
      {
        id: "program-name",
        autoFocus: true,
        required: true,
        maxLength: 80,
        value: saveName,
        onChange: (e) => setSaveName(e.target.value),
        placeholder: "my_program.c"
      }
    ), h("div", { className: "modal-actions" },
      h("button", { type: "button", className: "button quiet", onClick: () => setSaveOpen(false) }, "Cancel"),
      h("button", { className: "button primary", disabled: !saveName.trim(), type: "submit" },
        h(Save, { size: 15 }),
        programId ? "Save changes" : "Save program"
      )
    )))), confirmAction && h("div", { className: "modal-backdrop" }, h("section", { className: "modal", role: "dialog", "aria-modal": "true", "aria-labelledby": "confirm-title" }, h("h2", { id: "confirm-title" }, confirmAction.title), h("p", null,
      confirmAction.title.startsWith("Delete") ? "This removes the saved copy from this browser." : "The current editor changes have not been saved. Export or save them first if you want to keep them."
    ), h("div", { className: "modal-actions" }, h("button", { autoFocus: true, className: "button quiet", onClick: () => setConfirmAction(null) }, "Cancel"), h("button", { className: "button primary", onClick: () => {
      confirmAction.action();
      setConfirmAction(null);
    } }, confirmAction.title.startsWith("Delete") ? "Delete program" : "Replace code")))), help && h("div", { className: "modal-backdrop", onClick: () => setHelp(false) },
      h("section", {
        className: "modal guide-modal",
        role: "dialog",
        "aria-modal": "true",
        "aria-labelledby": "guide-title",
        onClick: (e) => e.stopPropagation()
      },
        h("button", { className: "modal-close", autoFocus: true, "aria-label": "Close quick guide", onClick: () => setHelp(false) },
          h(X, { size: 20 })
        ),
        h("div", { className: "eyebrow" }, "A QUICK LOOK AROUND"),
        h("h2", { id: "guide-title" }, "Make C click."),
        h("p", null, "CScope helps you build a mental model of memory, one statement at a time."),
        h("div", { className: "guide-steps" },
          h("div", null,
            h("span", null, "1"),
            h("section", null,
              h("strong", null, "Write or load a program"),
              h("p", null, "Start with a guided example, then change a line and predict the result.")
            )
          ),
          h("div", null,
            h("span", null, "2"),
            h("section", null,
              h("strong", null, "Visualise, then step"),
              h("p", null,
                "The line-by-line explorer above the editor holds Visualise, Next step, Back and Play. Visualise prepares a trace; Next step follows execution. The highlighted line has just executed."
              )
            )
          ),
          h("div", null,
            h("span", null, "3"),
            h("section", null,
              h("strong", null, "Connect the four views"),
              h("p", null,
                "Click a variable to find its memory cell. Green highlights show writes in the current step; purple marks pointers."
              )
            )
          )
        ),
        h("div", { className: "supported-box" },
          h("strong", null, "What this first version supports"),
          h("p", null,
            "int and char; pointers and double pointers; fixed arrays and strings; structs declared before functions; user-defined functions, parameters, return values and recursion; assignment, arithmetic, if/else, for and while; printf (%d, %c, %s, %p, %zu), scanf (%d, %i, %c, %s, %zu), strlen, malloc, calloc and free. When scanf pauses, type into the Output console and press Enter."
          ),
          h("p", null,
            "Use int main(). A declaration can list multiple variables, such as int i = 0, j = 1. Functions can be defined before or after main; prototypes, void functions, pointer arguments and one-dimensional array parameters are supported. Each call gets its own frame. Global variables, structures passed or returned by value, typedef, floats, unions, and function pointers are outside this version. Recursion is limited to 64 frames and 400 trace steps. Unsupported code is reported, not compiled."
          ),
          h("p", null,
            "Memory uses simulated addresses: int = 4 B, char = 1 B, pointer = 8 B. Structs use simple aligned layouts. The main frame is retained after return for inspection. Out-of-bounds access, NULL dereferences, uninitialised reads and use after free stop the trace. This model does not replace a C compiler."
          )
        ),
        h("div", { className: "shortcut-row" },
          h("span", null, h("kbd", null, "←"), h("kbd", null, "→"), " Step"),
          h("span", null, h("kbd", null, "space"), " Play / pause"),
          h("span", null, h("kbd", null, "⌘ / Ctrl ↵"), " Visualise"),
          h("span", null, h("kbd", null, "⌘ / Ctrl S"), " Save")
        )
      )
    ), !(view === "workspace" && aiTutor.expanded) && h(AiCompactOverlay, {
      tutor: aiTutor
    }));
  }

  CScope.createRoot(document.getElementById("cscope-root")).render(h(Home));
})();
