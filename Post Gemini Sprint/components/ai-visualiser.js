// Trusted interactive concept & trace visualiser for CScope AI (Milestone 3).
// Renders validated structured JSON (pointers, arrays, stack frames) using React + SVG — never raw HTML/JS.
(() => {
  "use strict";
  const { React, Highlight } = CScope;
  const h = React.createElement;
  const { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } = CScope.React;
  const {
    ArrowRight, Braces, ChevronLeft, ChevronRight, CornerDownRight,
    Database, Layers3, MemoryStick, RotateCcw, X
  } = CScope.icons;

  // Safe inline formatter for `code` and **bold** inside captions and notes.
  function renderSafeInline(text) {
    const parts = String(text || "").split(/(`[^`\n]+`|\*\*(?:[^*\n]|\*(?!\*))+\*\*)/g);
    return parts.map((part, idx) => {
      if (!part) return null;
      if (part.startsWith("`") && part.endsWith("`") && part.length > 2) {
        return h("code", { key: idx }, part.slice(1, -1));
      }
      if (part.startsWith("**") && part.endsWith("**") && part.length > 4) {
        return h("strong", { key: idx }, part.slice(2, -2));
      }
      return part;
    });
  }

  // Defensive client-side normalisation so malformed data can never break rendering.
  function normaliseVisualisation(raw) {
    if (!raw || typeof raw !== "object" || !Array.isArray(raw.steps) || raw.steps.length === 0) {
      return null;
    }
    const template = ["pointer_flow", "array_walk", "stack_frames"].includes(raw.template)
      ? raw.template
      : "pointer_flow";
    const source = raw.source === "live_trace" ? "live_trace" : "illustrative";
    const steps = raw.steps
      .filter((s) => s && typeof s === "object" && Array.isArray(s.nodes) && s.nodes.length > 0)
      .slice(0, 12)
      .map((s, idx) => {
        const nodes = s.nodes
          .filter((n) => n && typeof n === "object" && n.id && n.name)
          .slice(0, 28)
          .map((n) => ({
            id: String(n.id),
            name: String(n.name),
            kind: ["variable", "pointer", "array_cell", "heap_cell"].includes(n.kind) ? n.kind : "variable",
            cType: String(n.cType || "int"),
            value: String(n.value ?? "?"),
            previousValue: n.previousValue != null && String(n.previousValue) !== String(n.value)
              ? String(n.previousValue)
              : null,
            address: n.address ? String(n.address) : null,
            region: n.region === "heap" ? "heap" : "stack",
            frame: n.frame ? String(n.frame) : null,
            arrayName: n.arrayName ? String(n.arrayName) : null,
            index: typeof n.index === "number" ? n.index : null,
            changed: Boolean(n.changed),
            freed: Boolean(n.freed),
            note: n.note ? String(n.note) : null
          }));
        const nodeIds = new Set(nodes.map((n) => n.id));
        const edges = (Array.isArray(s.edges) ? s.edges : [])
          .filter((e) => e && nodeIds.has(String(e.fromId)))
          .slice(0, 24)
          .map((e) => {
            const targetState = ["node", "null", "uninitialised", "dangling"].includes(e.targetState)
              ? e.targetState
              : "node";
            const toId = targetState === "node" && e.toId && nodeIds.has(String(e.toId))
              ? String(e.toId)
              : null;
            return {
              fromId: String(e.fromId),
              toId,
              targetState: targetState === "node" && !toId ? "null" : targetState,
              label: String(e.label || "points to"),
              changed: Boolean(e.changed)
            };
          });
        const frames = (Array.isArray(s.frames) ? s.frames : [])
          .filter((f) => f && f.name)
          .slice(0, 16)
          .map((f) => ({
            name: String(f.name),
            active: Boolean(f.active),
            summary: f.summary ? String(f.summary) : null,
            returnNote: f.returnNote ? String(f.returnNote) : null
          }));
        return {
          stepLabel: String(s.stepLabel || `Step ${idx + 1}`),
          line: typeof s.line === "number" && s.line >= 1 ? s.line : null,
          traceStep: typeof s.traceStep === "number" && s.traceStep >= 1 ? s.traceStep : null,
          codeSnippet: s.codeSnippet ? String(s.codeSnippet) : null,
          caption: String(s.caption || ""),
          nodes,
          edges,
          frames
        };
      });

    if (!steps.length) return null;
    return {
      title: String(raw.title || "Interactive Memory Walkthrough"),
      template,
      source,
      summary: String(raw.summary || ""),
      steps,
      followUps: (Array.isArray(raw.followUps) ? raw.followUps : [])
        .filter((q) => typeof q === "string" && q.trim())
        .slice(0, 4)
    };
  }

  function parseHexAddress(addr) {
    if (!addr || typeof addr !== "string") return null;
    const trimmed = addr.trim();
    if (/^0x[\da-fA-F]+$/.test(trimmed)) {
      const parsed = Number.parseInt(trimmed, 16);
      return Number.isSafeInteger(parsed) ? parsed : null;
    }
    return null;
  }

  function NodeCard({
    node,
    selected,
    related,
    onSelect,
    compact = false
  }) {
    const isPtr = node.kind === "pointer";
    const isHeap = node.region === "heap" || node.kind === "heap_cell";
    const isArr = node.kind === "array_cell";

    const classes = [
      "ai-viz-node",
      isPtr ? "is-pointer" : isHeap ? "is-heap" : isArr ? "is-array-cell" : "is-variable",
      node.changed && "is-changed",
      node.freed && "is-freed",
      selected && "is-selected",
      related && !selected && "is-related",
      compact && "is-compact"
    ].filter(Boolean).join(" ");

    const displayHeader = isArr && node.index !== null
      ? `[${node.index}]`
      : node.name;

    return h("button", {
      type: "button",
      className: classes,
      "data-viz-node-id": node.id,
      "aria-pressed": selected,
      onClick: () => onSelect(node)
    },
      h("div", { className: "ai-viz-node-top" },
        h("span", { className: "ai-viz-node-name" }, displayHeader),
        h("span", { className: `ai-viz-type-pill ${isPtr ? "is-ptr" : ""}` }, node.cType)
      ),
      h("div", { className: "ai-viz-node-value-row" },
        node.changed && node.previousValue !== null
          ? h("span", { className: "ai-viz-diff" },
              h("s", { className: "ai-viz-prev-val" }, node.previousValue),
              h(ArrowRight, { size: 11 }),
              h("strong", { className: "ai-viz-cur-val" }, node.value)
            )
          : h("strong", { className: "ai-viz-cur-val" }, node.value),
        node.changed && h("span", { className: "ai-viz-changed-dot", title: "Modified on this step" }, "CHANGED"),
        node.freed && h("span", { className: "ai-viz-freed-pill" }, "FREED")
      ),
      h("div", { className: "ai-viz-node-meta" },
        node.address
          ? h("span", { className: "ai-viz-addr" }, node.address)
          : h("span", { className: "ai-viz-addr" }, isHeap ? "heap" : "stack"),
        isArr && node.index !== null && h("span", { className: "ai-viz-subname" }, node.name)
      )
    );
  }

  function TerminalTargetBox({ id, state }) {
    const label = state === "null"
      ? "NULL (0x0)"
      : state === "dangling"
        ? "freed memory (dangling)"
        : "? uninitialised";
    return h("div", {
      className: `ai-viz-terminal ai-viz-terminal-${state}`,
      "data-viz-node-id": id
    },
      h("span", null, state === "dangling" ? "DANGLING TARGET" : "NO VALID OBJECT"),
      h("strong", null, label)
    );
  }

  function AiVisualiser({
    visualisation,
    stepIndex = 0,
    onStepChange,
    onSelectAddress,
    onJumpTraceStep,
    sourceFilename = null,
    currentFilename = null,
    isCodeStale = false,
    layoutTrigger = null,
    onVisualiseCurrent = null
  }) {
    const viz = useMemo(() => normaliseVisualisation(visualisation), [visualisation]);
    const [selectedNodeId, setSelectedNodeId] = useState(null);
    const [svgArrows, setSvgArrows] = useState([]);
    const [canvasSize, setCanvasSize] = useState({ width: 0, height: 0 });
    const canvasRef = useRef(null);

    const isFileMismatch = Boolean(
      sourceFilename && currentFilename && sourceFilename !== currentFilename
    );
    const canSyncLive = Boolean(viz?.source === "live_trace" && !isFileMismatch && !isCodeStale);

    const safeIndex = viz ? Math.max(0, Math.min(viz.steps.length - 1, stepIndex)) : 0;
    const step = viz ? viz.steps[safeIndex] : null;

    // Keep selection sensible across steps: preserve if node still exists, else auto-focus changed/first pointer or node.
    useEffect(() => {
      if (!step) return;
      if (selectedNodeId && step.nodes.some((n) => n.id === selectedNodeId)) return;
      const preferred =
        step.nodes.find((n) => n.changed && n.kind === "pointer") ||
        step.nodes.find((n) => n.changed) ||
        step.nodes.find((n) => n.kind === "pointer") ||
        step.nodes[0];
      setSelectedNodeId(preferred ? preferred.id : null);
    }, [step, selectedNodeId]);

    const handleSelectNode = useCallback((node) => {
      setSelectedNodeId(node.id);
      if (typeof onSelectAddress === "function" && canSyncLive) {
        const numericAddr = parseHexAddress(node.address);
        if (numericAddr !== null) onSelectAddress(numericAddr);
      }
    }, [onSelectAddress, canSyncLive]);

    // Categorise current step's structure for clean spatial layout.
    const layout = useMemo(() => {
      if (!step) return null;
      const nodeMap = new Map(step.nodes.map((n) => [n.id, n]));
      const hasMultiFrames = viz.template === "stack_frames" || step.frames.length > 1;
      const arrayCells = step.nodes.filter((n) => n.kind === "array_cell");
      const hasArrays = arrayCells.length > 0;

      // Group arrays by arrayName.
      const arrayGroups = [];
      const byArray = new Map();
      for (const cell of arrayCells) {
        const groupName = cell.arrayName || cell.name.replace(/\[.*$/, "") || "array";
        if (!byArray.has(groupName)) {
          const arr = [];
          byArray.set(groupName, arr);
          arrayGroups.push({ name: groupName, cells: arr });
        }
        byArray.get(groupName).push(cell);
      }
      for (const grp of arrayGroups) {
        grp.cells.sort((a, b) => (a.index ?? 0) - (b.index ?? 0));
      }

      // Separate pointers into double-indirection (points to another pointer) vs direct pointers.
      const pointers = step.nodes.filter((n) => n.kind === "pointer");
      const pointerIds = new Set(pointers.map((p) => p.id));
      const deepPointers = [];
      const directPointers = [];
      for (const p of pointers) {
        const pointsToPtr = step.edges.some(
          (e) => e.fromId === p.id && e.targetState === "node" && pointerIds.has(e.toId)
        );
        if (pointsToPtr) deepPointers.push(p);
        else directPointers.push(p);
      }

      const scalars = step.nodes.filter((n) => n.kind === "variable");
      const heapNodes = step.nodes.filter((n) => n.kind === "heap_cell" || (n.region === "heap" && n.kind !== "pointer" && n.kind !== "array_cell"));
      const stackScalars = scalars.filter((n) => !heapNodes.includes(n));

      // Synthetic terminal boxes for NULL / uninitialised / dangling edges.
      const terminals = [];
      const resolvedEdges = step.edges.map((e, idx) => {
        if (e.targetState !== "node") {
          const termId = `__term_${e.fromId}_${idx}`;
          terminals.push({ id: termId, state: e.targetState });
          return { ...e, renderToId: termId };
        }
        return { ...e, renderToId: e.toId };
      });

      // Mode selection:
      // - "frames": multi-frame call stack view
      // - "array": pointers/scalars on top, contiguous array strip(s) underneath (vertical arrows to array cells)
      // - "graph": columns left-to-right (deep pointers -> pointers -> stack targets / heap targets)
      const mode = hasMultiFrames ? "frames" : hasArrays ? "array" : "graph";

      return {
        mode,
        nodeMap,
        deepPointers,
        directPointers,
        pointers,
        stackScalars,
        heapNodes,
        arrayGroups,
        terminals,
        resolvedEdges
      };
    }, [step, viz]);

    // Compute SVG arrow curves after DOM layout & whenever container resizes.
    const recomputeArrows = useCallback(() => {
      const container = canvasRef.current;
      if (!container || !layout) {
        setSvgArrows([]);
        return;
      }
      const cRect = container.getBoundingClientRect();
      if (cRect.width === 0 || cRect.height === 0) return;

      setCanvasSize({
        width: Math.max(container.scrollWidth, Math.round(cRect.width)),
        height: Math.max(container.scrollHeight, Math.round(cRect.height))
      });

      const scrollLeft = container.scrollLeft;
      const scrollTop = container.scrollTop;
      const elMap = new Map();
      container.querySelectorAll("[data-viz-node-id]").forEach((el) => {
        const id = el.getAttribute("data-viz-node-id");
        if (id && !elMap.has(id)) elMap.set(id, el);
      });
      const nextArrows = [];

      for (let i = 0; i < layout.resolvedEdges.length; i++) {
        const edge = layout.resolvedEdges[i];
        if (!edge.renderToId) continue;
        const fromEl = elMap.get(edge.fromId);
        const toEl = elMap.get(edge.renderToId);
        if (!fromEl || !toEl) continue;

        const r1 = fromEl.getBoundingClientRect();
        const r2 = toEl.getBoundingClientRect();
        const fLeft = r1.left - cRect.left + scrollLeft;
        const fRight = r1.right - cRect.left + scrollLeft;
        const fTop = r1.top - cRect.top + scrollTop;
        const fBottom = r1.bottom - cRect.top + scrollTop;
        const fCx = (fLeft + fRight) / 2;
        const fCy = (fTop + fBottom) / 2;

        const tLeft = r2.left - cRect.left + scrollLeft;
        const tRight = r2.right - cRect.left + scrollLeft;
        const tTop = r2.top - cRect.top + scrollTop;
        const tBottom = r2.bottom - cRect.top + scrollTop;
        const tCx = (tLeft + tRight) / 2;
        const tCy = (tTop + tBottom) / 2;

        let x1, y1, x2, y2, pathD, labelX, labelY;
        const horizontalGap = tLeft - fRight;
        const verticalGap = tTop - fBottom;

        if (horizontalGap > 24) {
          // Left-to-right S-curve (standard pointer -> target variable)
          x1 = fRight + 2;
          y1 = fCy;
          x2 = tLeft - 5;
          y2 = tCy;
          const dx = Math.max(36, (x2 - x1) * 0.48);
          pathD = `M ${x1} ${y1} C ${x1 + dx} ${y1}, ${x2 - dx} ${y2}, ${x2} ${y2}`;
          labelX = (x1 + x2) / 2;
          labelY = (y1 + y2) / 2 - 9;
        } else if (verticalGap > 18) {
          // Top-to-bottom curve (pointer -> array cell or caller variable in lower stack frame)
          x1 = fCx;
          y1 = fBottom + 2;
          x2 = tCx;
          y2 = tTop - 5;
          const dy = Math.max(26, (y2 - y1) * 0.5);
          pathD = `M ${x1} ${y1} C ${x1} ${y1 + dy}, ${x2} ${y2 - dy}, ${x2} ${y2}`;
          labelX = (x1 + x2) / 2;
          labelY = (y1 + y2) / 2;
        } else if (fTop - tBottom > 18) {
          // Bottom-to-top curve
          x1 = fCx;
          y1 = fTop - 2;
          x2 = tCx;
          y2 = tBottom + 5;
          const dy = Math.max(26, (y1 - y2) * 0.5);
          pathD = `M ${x1} ${y1} C ${x1} ${y1 - dy}, ${x2} ${y2 + dy}, ${x2} ${y2}`;
          labelX = (x1 + x2) / 2;
          labelY = (y1 + y2) / 2;
        } else {
          // Same-row / right-to-left arc above cards
          x1 = fCx;
          y1 = fTop - 2;
          x2 = tCx;
          y2 = tTop - 5;
          const arcY = Math.min(y1, y2) - 28;
          pathD = `M ${x1} ${y1} C ${x1} ${arcY}, ${x2} ${arcY}, ${x2} ${y2}`;
          labelX = (x1 + x2) / 2;
          labelY = arcY + 4;
        }

        const isHighlighted =
          selectedNodeId === edge.fromId || selectedNodeId === edge.toId;

        nextArrows.push({
          key: `${edge.fromId}-${edge.renderToId}-${i}`,
          pathD,
          labelX,
          labelY,
          label: edge.label,
          changed: edge.changed,
          dashed: edge.targetState !== "node",
          dangling: edge.targetState === "dangling",
          highlighted: isHighlighted
        });
      }
      setSvgArrows(nextArrows);
    }, [layout, selectedNodeId]);

    useLayoutEffect(() => {
      recomputeArrows();
      const raf = requestAnimationFrame(recomputeArrows);
      // Re-measure after workspace split transition (240ms) settles.
      const settleTimer = setTimeout(recomputeArrows, 260);
      return () => {
        cancelAnimationFrame(raf);
        clearTimeout(settleTimer);
      };
    }, [recomputeArrows, safeIndex, layoutTrigger, isFileMismatch, isCodeStale]);

    useEffect(() => {
      const container = canvasRef.current;
      if (!container) return;
      const onScroll = () => recomputeArrows();
      container.addEventListener("scroll", onScroll, { passive: true });

      let ro = null;
      if (typeof ResizeObserver === "function") {
        ro = new ResizeObserver(() => recomputeArrows());
        ro.observe(container);
        const innerStage = container.querySelector(".ai-viz-columns, .ai-viz-array-stage, .ai-viz-frames-stage");
        if (innerStage) ro.observe(innerStage);
      } else {
        window.addEventListener("resize", recomputeArrows);
      }
      return () => {
        container.removeEventListener("scroll", onScroll);
        if (ro) ro.disconnect();
        else window.removeEventListener("resize", recomputeArrows);
      };
    }, [recomputeArrows, safeIndex]);

    if (!viz || !step || !layout) {
      return h("div", { className: "ai-viz-empty" },
        "This visualisation could not be displayed."
      );
    }

    // Build relationship details for the currently clicked node.
    const selectedNode = step.nodes.find((n) => n.id === selectedNodeId) || null;
    const relatedIds = new Set();
    const outgoingDescriptions = [];
    const incomingDescriptions = [];

    if (selectedNode) {
      for (const e of step.edges) {
        if (e.fromId === selectedNode.id) {
          if (e.targetState === "node" && e.toId) {
            relatedIds.add(e.toId);
            const target = layout.nodeMap.get(e.toId);
            if (target) {
              outgoingDescriptions.push(
                `Points to ${target.name}${target.address ? ` (${target.address})` : ""}, where value = ${target.value}`
              );
            }
          } else if (e.targetState === "null") {
            outgoingDescriptions.push("Points to NULL (0x0) — dereferencing would crash");
          } else if (e.targetState === "dangling") {
            outgoingDescriptions.push("Dangling pointer — target heap block was freed");
          } else {
            outgoingDescriptions.push("Uninitialised pointer — holds no valid address yet");
          }
        }
        if (e.targetState === "node" && e.toId === selectedNode.id) {
          relatedIds.add(e.fromId);
          const src = layout.nodeMap.get(e.fromId);
          if (src) {
            incomingDescriptions.push(
              `Targeted by pointer ${src.name}${src.address ? ` (${src.address})` : ""}`
            );
          }
        }
      }
    }

    const TemplateIcon =
      viz.template === "array_walk"
        ? MemoryStick
        : viz.template === "stack_frames"
          ? Layers3
          : CornerDownRight;

    const goStep = (nextIdx) => {
      if (typeof onStepChange === "function") {
        onStepChange(Math.max(0, Math.min(viz.steps.length - 1, nextIdx)));
      }
    };

    return h("div", {
      className: "ai-visualiser",
      tabIndex: 0
    },
      /* 1. Visualisation Title + File & Source Badges */
      h("div", { className: "ai-viz-header" },
        h("div", { className: "ai-viz-title-wrap" },
          h("span", { className: "ai-viz-icon" }, h(TemplateIcon, { size: 16 })),
          h("div", null,
            h("h3", { className: "ai-viz-title" }, viz.title),
            viz.summary && h("p", { className: "ai-viz-summary" }, viz.summary)
          )
        ),
        h("div", { className: "ai-viz-badges" },
          sourceFilename && h("span", {
            className: `ai-viz-file-pill ${isFileMismatch ? "is-mismatch" : ""}`,
            title: `Generated for ${sourceFilename}`
          }, sourceFilename),
          h("span", {
            className: `ai-viz-source-badge ${viz.source === "live_trace" ? "is-live" : "is-illustrative"}`,
            title: viz.source === "live_trace"
              ? "Values and addresses verified against CScope's execution trace"
              : "Conceptual walkthrough (not bound to a live execution trace)"
          },
            h("span", { className: "ai-viz-source-dot" }),
            viz.source === "live_trace" ? "Live Trace" : "Illustrative"
          )
        )
      ),

      /* Context Banner if user switched files or edited code since generating this walkthrough */
      isFileMismatch && h("div", { className: "ai-viz-context-banner is-mismatch" },
        h("span", null,
          "Generated for ",
          h("code", null, sourceFilename),
          " — editor is now showing ",
          h("code", null, currentFilename),
          "."
        ),
        typeof onVisualiseCurrent === "function" && h("button", {
          type: "button",
          className: "ai-viz-sync-btn",
          onClick: onVisualiseCurrent
        }, `Visualise ${currentFilename} →`)
      ),
      !isFileMismatch && viz.source === "live_trace" && isCodeStale && h("div", { className: "ai-viz-context-banner" },
        h("span", null,
          "Editor code changed after this walkthrough was created — click Visualise above or ask for an updated walkthrough to refresh addresses."
        )
      ),

      /* 2. Multi-step Prev / Dots / Next Navigation Bar */
      h("div", { className: "ai-viz-controls" },
        h("div", { className: "ai-viz-nav-buttons" },
          h("button", {
            type: "button",
            className: "button quiet ai-viz-nav-btn",
            disabled: safeIndex === 0,
            onClick: () => goStep(safeIndex - 1),
            "aria-label": "Previous visualisation step"
          },
            h(ChevronLeft, { size: 15 }),
            "Prev"
          ),
          h("div", { className: "ai-viz-step-pills", role: "tablist", "aria-label": "Visualisation steps" },
            viz.steps.map((s, idx) => {
              const hasChange = s.nodes.some((n) => n.changed) || s.edges.some((e) => e.changed);
              return h("button", {
                type: "button",
                key: idx,
                role: "tab",
                "aria-selected": idx === safeIndex,
                className: `ai-viz-step-pill ${idx === safeIndex ? "is-active" : ""} ${hasChange ? "has-change" : ""}`,
                onClick: () => goStep(idx),
                title: s.stepLabel
              }, idx + 1);
            })
          ),
          h("button", {
            type: "button",
            className: "button primary ai-viz-nav-btn",
            disabled: safeIndex >= viz.steps.length - 1,
            onClick: () => goStep(safeIndex + 1),
            "aria-label": "Next visualisation step"
          },
            "Next",
            h(ChevronRight, { size: 15 })
          ),
          safeIndex > 0 && h("button", {
            type: "button",
            className: "ai-viz-reset-btn",
            onClick: () => goStep(0),
            title: "Restart walkthrough from Step 1",
            "aria-label": "Restart walkthrough"
          }, h(RotateCcw, { size: 14 }))
        ),
        h("span", { className: "ai-viz-step-counter" },
          "Step ",
          h("strong", null, safeIndex + 1),
          " of ",
          viz.steps.length
        )
      ),

      /* Optional Executed C Statement Strip */
      (step.codeSnippet || step.line) && h("div", { className: "ai-viz-code-bar" },
        step.line && h("span", { className: "line-chip ai-viz-line-chip" }, `LINE ${step.line}`),
        step.codeSnippet && h("code", { className: "ai-viz-code-snippet" },
          typeof Highlight === "function" ? h(Highlight, { code: step.codeSnippet }) : step.codeSnippet
        ),
        canSyncLive && step.traceStep && typeof onJumpTraceStep === "function" && h("button", {
          type: "button",
          className: "ai-viz-sync-btn",
          onClick: () => onJumpTraceStep(step.traceStep - 1),
          title: `Sync CScope explorer above to Step ${step.traceStep}`
        }, `Sync Explorer → Step ${step.traceStep}`)
      ),

      /* 3. Interactive Diagram Stage (Nodes + SVG Pointer Arrows) */
      h("div", { className: `ai-viz-canvas mode-${layout.mode}`, ref: canvasRef },
        /* SVG Arrow Layer */
        svgArrows.length > 0 && h("svg", {
          className: "ai-viz-svg-layer",
          width: canvasSize.width || "100%",
          height: canvasSize.height || "100%",
          "aria-hidden": "true"
        },
          h("defs", null,
            h("marker", {
              id: "ai-viz-arrow-normal",
              viewBox: "0 0 10 10",
              refX: "8",
              refY: "5",
              markerWidth: "6.5",
              markerHeight: "6.5",
              orient: "auto-start-reverse"
            }, h("path", { d: "M 0 1.5 L 8.5 5 L 0 8.5 z", className: "ai-viz-marker-fill" })),
            h("marker", {
              id: "ai-viz-arrow-changed",
              viewBox: "0 0 10 10",
              refX: "8",
              refY: "5",
              markerWidth: "7",
              markerHeight: "7",
              orient: "auto-start-reverse"
            }, h("path", { d: "M 0 1.5 L 8.5 5 L 0 8.5 z", className: "ai-viz-marker-changed" })),
            h("marker", {
              id: "ai-viz-arrow-dangling",
              viewBox: "0 0 10 10",
              refX: "8",
              refY: "5",
              markerWidth: "6.5",
              markerHeight: "6.5",
              orient: "auto-start-reverse"
            }, h("path", { d: "M 0 1.5 L 8.5 5 L 0 8.5 z", className: "ai-viz-marker-dangling" }))
          ),
          svgArrows.map((arrow) => {
            const markerId = arrow.dangling
              ? "url(#ai-viz-arrow-dangling)"
              : arrow.changed
                ? "url(#ai-viz-arrow-changed)"
                : "url(#ai-viz-arrow-normal)";
            const pathCls = [
              "ai-viz-edge-path",
              arrow.changed && "is-changed",
              arrow.dashed && "is-dashed",
              arrow.dangling && "is-dangling",
              arrow.highlighted && "is-highlighted"
            ].filter(Boolean).join(" ");
            return h("g", { key: arrow.key, className: "ai-viz-edge-group" },
              h("path", {
                d: arrow.pathD,
                className: pathCls,
                markerEnd: markerId
              }),
              arrow.label && h("text", {
                x: arrow.labelX,
                y: arrow.labelY,
                textAnchor: "middle",
                className: `ai-viz-edge-label ${arrow.changed ? "is-changed" : ""}`
              }, arrow.label)
            );
          })
        ),

        /* Layout Mode A: Pointer & Variable Graph (left-to-right columns) */
        layout.mode === "graph" && h("div", { className: "ai-viz-columns" },
          layout.deepPointers.length > 0 && h("div", { className: "ai-viz-lane" },
            h("span", { className: "ai-viz-lane-label" }, "DOUBLE POINTERS"),
            h("div", { className: "ai-viz-lane-stack" },
              layout.deepPointers.map((n) => h(NodeCard, {
                key: n.id,
                node: n,
                selected: selectedNodeId === n.id,
                related: relatedIds.has(n.id),
                onSelect: handleSelectNode
              }))
            )
          ),
          layout.directPointers.length > 0 && h("div", { className: "ai-viz-lane" },
            h("span", { className: "ai-viz-lane-label" }, "POINTERS"),
            h("div", { className: "ai-viz-lane-stack" },
              layout.directPointers.map((n) => h(NodeCard, {
                key: n.id,
                node: n,
                selected: selectedNodeId === n.id,
                related: relatedIds.has(n.id),
                onSelect: handleSelectNode
              }))
            )
          ),
          (layout.stackScalars.length > 0 || layout.heapNodes.length > 0 || layout.terminals.length > 0) && h("div", { className: "ai-viz-lane ai-viz-target-lane" },
            layout.stackScalars.length > 0 && h("div", { className: "ai-viz-subregion" },
              h("span", { className: "ai-viz-lane-label" },
                step.frames.length === 1 ? `STACK · ${step.frames[0].name}()` : "STACK VARIABLES"
              ),
              h("div", { className: "ai-viz-lane-stack" },
                layout.stackScalars.map((n) => h(NodeCard, {
                  key: n.id,
                  node: n,
                  selected: selectedNodeId === n.id,
                  related: relatedIds.has(n.id),
                  onSelect: handleSelectNode
                }))
              )
            ),
            layout.heapNodes.length > 0 && h("div", { className: "ai-viz-subregion is-heap-group" },
              h("span", { className: "ai-viz-lane-label is-amber" },
                h(Database, { size: 11 }),
                " HEAP MEMORY"
              ),
              h("div", { className: "ai-viz-lane-stack" },
                layout.heapNodes.map((n) => h(NodeCard, {
                  key: n.id,
                  node: n,
                  selected: selectedNodeId === n.id,
                  related: relatedIds.has(n.id),
                  onSelect: handleSelectNode
                }))
              )
            ),
            layout.terminals.length > 0 && h("div", { className: "ai-viz-lane-stack" },
              layout.terminals.map((t) => h(TerminalTargetBox, { key: t.id, id: t.id, state: t.state }))
            )
          )
        ),

        /* Layout Mode B: Array Walk (Pointers & Scalars above Contiguous Array Tape) */
        layout.mode === "array" && h("div", { className: "ai-viz-array-stage" },
          (layout.pointers.length > 0 || layout.stackScalars.length > 0 || layout.terminals.length > 0) && h("div", { className: "ai-viz-top-scalars" },
            layout.pointers.map((n) => h(NodeCard, {
              key: n.id,
              node: n,
              selected: selectedNodeId === n.id,
              related: relatedIds.has(n.id),
              onSelect: handleSelectNode,
              compact: true
            })),
            layout.stackScalars.map((n) => h(NodeCard, {
              key: n.id,
              node: n,
              selected: selectedNodeId === n.id,
              related: relatedIds.has(n.id),
              onSelect: handleSelectNode,
              compact: true
            })),
            layout.terminals.map((t) => h(TerminalTargetBox, { key: t.id, id: t.id, state: t.state }))
          ),
          layout.arrayGroups.map((grp) => h("div", { key: grp.name, className: "ai-viz-array-group" },
            h("div", { className: "ai-viz-lane-label" },
              h(Braces, { size: 12 }),
              ` CONTIGUOUS ARRAY · ${grp.name}[]`
            ),
            h("div", { className: "ai-viz-array-strip" },
              grp.cells.map((cell) => h(NodeCard, {
                key: cell.id,
                node: cell,
                selected: selectedNodeId === cell.id,
                related: relatedIds.has(cell.id),
                onSelect: handleSelectNode,
                compact: true
              }))
            )
          )),
          layout.heapNodes.length > 0 && h("div", { className: "ai-viz-subregion is-heap-group" },
            h("span", { className: "ai-viz-lane-label is-amber" }, "HEAP ALLOCATIONS"),
            h("div", { className: "ai-viz-top-scalars" },
              layout.heapNodes.map((n) => h(NodeCard, {
                key: n.id,
                node: n,
                selected: selectedNodeId === n.id,
                related: relatedIds.has(n.id),
                onSelect: handleSelectNode,
                compact: true
              }))
            )
          )
        ),

        /* Layout Mode C: Multi-Frame Call Stack (current frame on top, main on bottom) */
        layout.mode === "frames" && h("div", { className: "ai-viz-frames-stage" },
          (() => {
            const orderedFrames = step.frames.length > 0
              ? [...step.frames].reverse()
              : [{ name: "main", active: true, summary: null, returnNote: null }];
            const stackNodes = step.nodes.filter((n) => n.region !== "heap");
            const claimed = new Set();
            return orderedFrames.map((frame, fIdx) => {
              const baseName = frame.name.replace(/\(.*$/, "").trim();
              const frameNodes = stackNodes.filter((n) => {
                if (claimed.has(n.id)) return false;
                if (n.frame && n.frame === frame.name) {
                  claimed.add(n.id);
                  return true;
                }
                return false;
              });
              if (frameNodes.length === 0) {
                for (const n of stackNodes) {
                  if (claimed.has(n.id)) continue;
                  const nBase = (n.frame || "").replace(/\(.*$/, "").trim();
                  if ((nBase && nBase === baseName) || (!n.frame && fIdx === orderedFrames.length - 1)) {
                    claimed.add(n.id);
                    frameNodes.push(n);
                  }
                }
              }
              if (fIdx === orderedFrames.length - 1) {
                for (const n of stackNodes) {
                  if (!claimed.has(n.id)) {
                    claimed.add(n.id);
                    frameNodes.push(n);
                  }
                }
              }
              return h("div", {
                key: `${frame.name}-${fIdx}`,
                className: `ai-viz-frame-card ${frame.active || fIdx === 0 ? "is-active-frame" : ""}`
              },
                h("div", { className: "ai-viz-frame-header" },
                  h("span", { className: "ai-viz-frame-title" },
                    frame.name.includes("(") ? frame.name : `${frame.name}()`
                  ),
                  h("div", { className: "ai-viz-frame-badges" },
                    frame.returnNote && h("span", { className: "ai-viz-return-pill" }, frame.returnNote),
                    h("span", { className: "ai-viz-frame-state" },
                      frame.active || fIdx === 0 ? "active frame" : "waiting on callee"
                    )
                  )
                ),
                frame.summary && h("p", { className: "ai-viz-frame-summary" }, frame.summary),
                frameNodes.length > 0 && h("div", { className: "ai-viz-frame-nodes" },
                  frameNodes.map((n) => h(NodeCard, {
                    key: n.id,
                    node: n,
                    selected: selectedNodeId === n.id,
                    related: relatedIds.has(n.id),
                    onSelect: handleSelectNode,
                    compact: true
                  }))
                )
              );
            });
          })(),
          (layout.heapNodes.length > 0 || layout.terminals.length > 0) && h("div", { className: "ai-viz-top-scalars" },
            layout.heapNodes.map((n) => h(NodeCard, {
              key: n.id,
              node: n,
              selected: selectedNodeId === n.id,
              related: relatedIds.has(n.id),
              onSelect: handleSelectNode,
              compact: true
            })),
            layout.terminals.map((t) => h(TerminalTargetBox, { key: t.id, id: t.id, state: t.state }))
          )
        )
      ),

      /* 4. Clickable Node Inspector Strip */
      selectedNode && h("div", { className: "ai-viz-inspector" },
        h("div", { className: "ai-viz-inspector-head" },
          h("span", { className: "ai-viz-inspector-tag" },
            selectedNode.kind === "pointer"
              ? "POINTER NODE"
              : selectedNode.kind === "array_cell"
                ? "ARRAY ELEMENT"
                : selectedNode.region === "heap"
                  ? "HEAP OBJECT"
                  : "VARIABLE NODE"
          ),
          h("code", { className: "ai-viz-inspector-name" },
            `${selectedNode.cType} ${selectedNode.name} = ${selectedNode.value}`
          ),
          selectedNode.address && h("span", { className: "ai-viz-inspector-addr" }, `@ ${selectedNode.address}`),
          h("span", { className: "ai-viz-inspector-hint" }, "Click any node to inspect"),
          h("button", {
            type: "button",
            className: "ai-viz-inspector-close",
            onClick: () => setSelectedNodeId(null),
            "aria-label": "Hide node details",
            title: "Hide details"
          }, h(X, { size: 12 }))
        ),
        h("div", { className: "ai-viz-inspector-body" },
          outgoingDescriptions.map((desc, i) => h("span", { key: `out-${i}`, className: "ai-viz-rel-chip is-out" }, desc)),
          incomingDescriptions.map((desc, i) => h("span", { key: `in-${i}`, className: "ai-viz-rel-chip is-in" }, desc)),
          selectedNode.kind !== "pointer" && incomingDescriptions.length === 0 && h("span", { className: "ai-viz-rel-chip is-muted" },
            `No pointer targets ${selectedNode.name} at this step`
          ),
          selectedNode.note && h("p", { className: "ai-viz-node-note" }, renderSafeInline(selectedNode.note))
        )
      ),

      /* 5. Per-step Explanatory Caption */
      h("div", { className: "ai-viz-caption" },
        h("strong", { className: "ai-viz-caption-label" }, step.stepLabel),
        h("p", null, renderSafeInline(step.caption))
      )
    );
  }

  Object.assign(CScope, { AiVisualiser, normaliseVisualisation });
})();
