// Highlight changes to memory and the current line.
(() => {
  "use strict";
  const { useEffect, useRef } = CScope.React;

  function useTraceChanges(step, workspace) {
    const previous = useRef(step);
    useEffect(() => {
      const before = previous.current;
      previous.current = step;
      const root = workspace.current;
      if (!root || !step || step === before || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
      const oldCells = new Map(before?.cells.map((cell) => [cell.address, cell]));
      const changed = new Set(step.cells.filter((cell) => {
        const old = oldCells.get(cell.address);
        return !old || old.value !== cell.value || old.freed !== cell.freed || old.name !== cell.name;
      }).map((cell) => cell.address));
      const oldFrames = new Set(before?.frames.map((frame) => frame.id));
      const newFrames = new Set(step.frames.filter((frame) => !oldFrames.has(frame.id)).map((frame) => frame.id));
      const oldAllocations = new Map(before?.allocations.map((allocation) => [allocation.address, allocation]));
      const updatedAllocations = new Set(step.allocations.filter((allocation) => {
        const old = oldAllocations.get(allocation.address);
        return !old || old.freed !== allocation.freed || old.preview.some((value, i) => value !== allocation.preview[i]) || step.changed.some((address) => address >= allocation.address && address < allocation.address + allocation.size);
      }).map((allocation) => allocation.address));
      const elements = [...root.querySelectorAll("[data-trace-cell], [data-trace-frame], [data-trace-allocation], [data-trace-always], [data-trace-output]")];
      const animations = elements.filter((element) => {
        const { traceCell, traceFrame, traceAllocation, traceAlways, traceOutput } = element.dataset;
        if (traceCell !== void 0) return changed.has(Number(traceCell));
        if (traceFrame !== void 0) return newFrames.has(Number(traceFrame));
        if (traceAllocation !== void 0) return updatedAllocations.has(Number(traceAllocation));
        if (traceOutput !== void 0) return step.output !== (before?.output ?? "");
        return traceAlways !== void 0;
      }).map((element) => element.animate([
        { backgroundColor: getComputedStyle(element).getPropertyValue("--trace-flash").trim() },
        { backgroundColor: getComputedStyle(element).backgroundColor }
      ], { duration: 260, easing: "ease-out" }));
      return () => animations.forEach((animation) => animation.cancel());
    }, [step, workspace]);
  }

  Object.assign(CScope, { useTraceChanges });
})();
