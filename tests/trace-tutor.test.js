const test = require("node:test");
const assert = require("node:assert/strict");
global.CScope = {};
for (const file of ["terminal-input", "c-engine", "examples", "trace-tutor"]) {
  require("../Post Gemini Sprint/lib/" + file + ".js");
}
const { traceC, examples, traceTutor } = CScope;
const { answer, explain, walkthrough } = traceTutor;
const code = examples[0].code;
const { steps } = traceC(code);
const current = { code, steps, trace: { stepNumber: 1 } };

test("step explanations use the current snapshot, even without the API", () => {
  const first = answer({ ...current, text: explain });
  assert.match(first.reply, /No statement/);
  assert.doesNotMatch(first.reply, /0x1000/);
  const write = answer({ ...current, text: explain, trace: { stepNumber: 5 } });
  assert.match(write.reply, /0x1000.*10.*15/);
  assert.match(write.reply, /\*p/);
  for (const { code } of examples) {
    const { steps } = traceC(code);
    steps.forEach((_, i) => assert.ok(answer({
      text: explain, steps, code, trace: { stepNumber: i + 1 }
    }).reply));
  }
});

test("walkthrough follows p from x to y while retaining previous values", () => {
  const { visualisation } = answer({ ...current, text: walkthrough });
  assert.equal(visualisation.source, "live_trace");
  const write = visualisation.steps.find(s => s.traceStep === 5);
  const move = visualisation.steps.find(s => s.traceStep === 6);
  assert.equal(write.edges[0].toId, "0x1000");
  assert.equal(write.nodes.find(n => n.name === "x").previousValue, "10");
  assert.equal(move.edges[0].toId, "0x1004");
});

test("no inferred answers for missing traces, unresolved pointers or arbitrary questions", () => {
  assert.equal(answer({ ...current, text: explain, trace: null }), null);
  assert.equal(answer({ ...current, text: "What is recursion?" }), null);
  const program = "int main() { int *p = NULL; return 0; }";
  assert.equal(answer({ ...current, text: walkthrough, code: program, steps: traceC(program).steps }), null);
});

test("diagnostics and input pauses take priority over a previous snapshot", () => {
  assert.match(answer({ ...current, text: explain, trace: { error: "bad line", errorLine: 2 } }).reply, /bad line/);
  assert.match(answer({ ...current, text: explain, trace: { stepNumber: 1, awaitingInput: true } }).reply, /scanf/);
});

test("local hints reveal trace values only at level three", () => {
  const next = { available: true, nextLine: 6, nextCodeLine: "int *p = &x;",
    nextMessage: "p stores 0x1000", changes: ["Created p"] };
  const hint = hintLevel => answer({ ...current, next, hintLevel }).reply;
  assert.doesNotMatch(hint(1), /0x1000/);
  assert.doesNotMatch(hint(2), /0x1000/);
  assert.match(hint(3), /0x1000/);
});
