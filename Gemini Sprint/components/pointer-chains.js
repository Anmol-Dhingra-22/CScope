// Pointer relationships and the pointer diagram.
// h(tag, properties, ...children) creates a React element.
(() => {
  "use strict";
  const { React } = CScope;
  const h = React.createElement;
  const { Fragment } = CScope.React;
  const { displayCell, hex, typeName } = CScope;

  function buildPointerChains({ cells, allocations }) {
    const live = new Map(cells.filter((cell) => !cell.freed).map((cell) => [cell.address, cell]));
    const pointers = [...live.values()].filter((cell) => cell.type.ptr && cell.region !== "literal");
    const incoming = new Set(pointers.map((pointer) => pointer.value));
    const covered = new Set();
    const chains = [];
    function addChain(root) {
      const nodes = [];
      const visited = new Set();
      let current = root;
      let endpoint;
      while (true) {
        nodes.push(current);
        visited.add(current.address);
        covered.add(current.address);
        if (!current.type.ptr) break;
        const { value } = current;
        const next = value ? live.get(value) : void 0;
        if (!next) {
          const allocation = value === null ? void 0 : allocations.find((a) => value >= a.address && value < a.address + a.size);
          const dangling = allocation?.freed;
          endpoint = {
            label: value === null ? "uninitialised" : value === 0 ? "NULL" : dangling ? "freed memory" : allocation ? "allocated heap" : "no live cell",
            dangling
          };
          break;
        }
        if (visited.has(next.address)) {
          endpoint = { label: "back to " + next.name, cycle: true };
          break;
        }
        current = next;
      }
      chains.push({ nodes, endpoint });
    }
    for (const pointer of pointers) {
      if (!incoming.has(pointer.address)) addChain(pointer);
    }
    for (const pointer of pointers) {
      if (!covered.has(pointer.address)) addChain(pointer);
    }
    return chains;
  }
  function PointerArrow({ dashed, label }) {
    return h("div", { className: `pointer-wire ${dashed ? "dashed" : ""}`, "aria-hidden": "true" },
      h("span", null, label),
      h("svg", { viewBox: "0 0 100 20", preserveAspectRatio: "none" }, h("path", { d: "M0 10 H96 M89 5 L96 10 L89 15" }))
    );
  }
  function PointerChains({ chains, selectAddress }) {
    return chains.map(({ nodes, endpoint }) => h("div", { className: "pointer-chain", key: nodes[0].address },
      nodes.map((cell, i) => h(Fragment, { key: cell.address },
        i > 0 && h(PointerArrow, { label: "points to" }),
        h("button", {
          className: `pointer-node ${cell.type.ptr ? "source" : "target"}`,
          "data-trace-cell": cell.address,
          onClick: () => selectAddress(cell.address)
        },
          h("span", null, cell.name, h("small", null, i === 0 ? typeName(cell.type) : hex(cell.address))),
          h("strong", null, displayCell(cell))
        )
      )),
      endpoint && h(React.Fragment, null,
        h(PointerArrow,
          {
            dashed: !endpoint.cycle,
            label: endpoint.cycle ? "cycle" : endpoint.dangling ? "dangling" : endpoint.label === "NULL" ? "no target" : "address"
          }
        ),
        h("div", { className: `pointer-node target ${endpoint.dangling ? "freed-node" : ""}` },
          h("span", null, endpoint.label)
        )
      )
    ));
  }

  Object.assign(CScope, { PointerChains, buildPointerChains });
})();
