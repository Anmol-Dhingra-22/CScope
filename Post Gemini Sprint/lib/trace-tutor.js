// These replies come directly from the interpreter, even while the API starts.
(() => {
  "use strict";
  const { displayCell, hex, typeName } = CScope;
  const explain = "Explain what is happening at the current step.";
  const walkthrough = "Show me an interactive visualisation of how pointers and values change in this program.";
  const hint = "Give me a hint on what the next step will change.";

  function describe(step, before) {
    const cells = step.cells.filter(c => c.region !== "literal" && !c.freed);
    const changes = cells.filter(c => step.changed.includes(c.address));
    const lines = [];
    for (const cell of changes.slice(0, 5)) {
      const old = before?.cells.find(c => c.address === cell.address && c.name === cell.name && !c.freed);
      const value = displayCell(cell);
      const target = cell.type.ptr && cells.find(c => c.address === cell.value);
      const pointer = cells.find(c => c.type.ptr && c.value === cell.address);
      const change = old && displayCell(old) !== value
        ? " changed from `" + displayCell(old) + "` to `" + value + "`"
        : " holds `" + value + "`";
      lines.push(`\`${cell.name}\` at \`${hex(cell.address)}\`${change}.` +
        (target ? ` It points to \`${target.name}\`.` : "") +
        (pointer ? ` Since \`${pointer.name}\` points here, \`*${pointer.name}\` reads this same value.` : ""));
    }
    if (changes.length > 5) lines.push(`See ${changes.length - 5} more highlighted cells in the explorer.`);
    const output = step.output.slice(before?.output.length || 0);
    if (output) lines.push("New console output was `" + JSON.stringify(output.slice(0, 160)) + "`.");
    return [step.message, ...lines].join("\n\n");
  }

  function explainStep(trace, steps, next) {
    if (trace.error) return `Execution stopped on line ${trace.errorLine}. ${trace.error}\n\nFix this diagnostic and click **Visualise** to run again.`;
    if (trace.awaitingInput) return "Execution is paused at `scanf`. Enter a line in the **Output** console and press Enter to continue.";
    if (trace.stepNumber === 1) {
      return "CScope has opened a stack frame for `main()`. No statement in its body has run yet, so its local variables have no values to inspect." +
        (next?.nextCodeLine ? `\n\nStep forward to line ${next.nextLine} (\`${next.nextCodeLine}\`). What do you expect to change?` : "");
    }
    const index = trace.stepNumber - 1;
    return describe(steps[index], steps[index - 1]);
  }

  function nextHint(next, level) {
    if (!next?.available) return next?.detail;
    const line = `Look at line ${next.nextLine} (\`${next.nextCodeLine}\`).`;
    if (level === 3) return [next.nextMessage, ...next.changes.slice(0, 6)].join("\n\n");
    if (level === 2) {
      if (/^\*+\s*\w+\s*=/.test(next.nextCodeLine)) {
        return line + " Trace each star on the left through one pointer. The last cell you reach receives the right-hand value.";
      }
      if (/=\s*&/.test(next.nextCodeLine)) return line + " Find the variable after `&` on the stack. Copy its address into the pointer on the left.";
      if (/\bprintf\s*\(/.test(next.nextCodeLine)) return line + " Match each format specifier to its argument. Look in the console for the result.";
      return line + " Work out the expression using the current values first. Then check where the result goes or which branch it selects.";
    }
    if (/^\*+\s*\w+\s*=/.test(next.nextCodeLine)) {
      return line + " Does the left side name the pointer itself or the cell at the address it holds?";
    }
    if (/=\s*&/.test(next.nextCodeLine)) return line + " Does `&` give you a value or its address?";
    return line + " Which part of the explorer should you watch first — the stack, the heap, or the console?";
  }

  // Only diagram small, complete stack traces with fully resolved targets.
  // Leave complex programs and open-ended requests to Gemini.
  function pointerWalk(steps, code) {
    if (!steps.at(-1)?.done || steps.length > 13) return null;
    const lines = code.split("\n");
    const snapshots = [];
    let hasPointer = false;
    for (const [i, step] of steps.entries()) {
      if (step.frames.length !== 1 || step.allocations.length || step.cells.length > 8) return null;
      if (!step.cells.length) continue;
      const edges = [];
      const nodes = [];
      for (const c of step.cells) {
        if (c.region !== "stack" || c.name.includes("[")) return null;
        const id = hex(c.address);
        const old = steps[i - 1]?.cells.find(p => p.address === c.address && p.name === c.name);
        const changed = step.changed.includes(c.address);
        nodes.push({
          id, name: c.name, address: id, cType: typeName(c.type),
          kind: c.type.ptr ? "pointer" : "variable", changed,
          value: displayCell(c), previousValue: old && displayCell(old)
        });
        if (c.type.ptr) {
          if (!step.cells.some(target => target.address === c.value)) return null;
          hasPointer = true;
          edges.push({ fromId: id, toId: hex(c.value), targetState: "node", changed });
        }
      }
      snapshots.push({
        traceStep: i + 1, stepLabel: `Step ${i + 1}`, line: step.line,
        codeSnippet: lines[step.line - 1]?.trim(), nodes, edges,
        caption: describe(step, steps[i - 1])
      });
    }
    if (!hasPointer) return null;
    return {
      reply: "Follow the arrows to see which cell each pointer refers to. Watch for a value changing while its address stays the same.",
      visualisation: { title: "Pointers and values", source: "live_trace", template: "pointer_flow", steps: snapshots }
    };
  }

  function answer({ text, trace, steps, next, code, hintLevel }) {
    if (!trace || !steps || (!trace.error && !steps[trace.stepNumber - 1])) return null;
    if (text === walkthrough) return pointerWalk(steps, code);
    if (text === explain) return { reply: explainStep(trace, steps, next) };
    if (text === hint || hintLevel) {
      const reply = nextHint(next, hintLevel || 1);
      if (reply) return { reply };
    }
    return null;
  }

  CScope.traceTutor = { answer, explain, walkthrough, hint };
})();
