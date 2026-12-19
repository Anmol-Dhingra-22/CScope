// C parser, interpreter, memory model and trace snapshots.
(() => {
  "use strict";
  const { InputRequired, TerminalInput } = CScope;

  const cp = (v) => JSON.parse(JSON.stringify(v));
  const hex = (n) => "0x" + n.toString(16).toUpperCase().padStart(4, "0");
  const typeName = (t) => `${t.base}${"*".repeat(t.ptr)}${t.len !== void 0 ? `[${t.len}]` : ""}`;
  function lex(code) {
    const tokens = [];
    let i = 0, line = 1;
    while (i < code.length) {
      if (code[i] === "\n") {
        line++;
        i++;
        continue;
      }
      if (/\s/.test(code[i])) {
        i++;
        continue;
      }
      if (code[i] === "#") {
        while (i < code.length && code[i] !== "\n") i++;
        continue;
      }
      if (code.slice(i, i + 2) === "//") {
        while (i < code.length && code[i] !== "\n") i++;
        continue;
      }
      if (code.slice(i, i + 2) === "/*") {
        i += 2;
        while (i < code.length && code.slice(i, i + 2) !== "*/") {
          if (code[i] === "\n") line++;
          i++;
        }
        if (i >= code.length) throw Error(`Line ${line}: Unclosed comment.`);
        i += 2;
        continue;
      }
      const m = code.slice(i).match(/^(?:"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'|0x[\da-fA-F]+|\d+|[A-Za-z_]\w*|->|\+\+|--|==|!=|<=|>=|&&|\|\||\+=|-=|\*=|\/=|[{}()[\];,.+\-*/%&!<>=?:])/);
      if (!m) throw Error(`Line ${line}: Unsupported character '${code[i]}'.`);
      tokens.push({ v: m[0], line });
      i += m[0].length;
    }
    tokens.push({ v: "<eof>", line });
    return tokens;
  }
  class Parser {
    t;
    pos = 0;
    functions = new Map();
    structs = {};
    constructor(t) {
      this.t = t;
    }
    get cur() {
      return this.t[this.pos];
    }
    take(v) {
      const t = this.cur;
      if (v && t.v !== v) this.fail(`Expected '${v}', found '${t.v}'.`);
      this.pos++;
      return t;
    }
    match(v) {
      if (this.cur.v === v) {
        this.pos++;
        return true;
      }
      return false;
    }
    fail(s) {
      throw Error(`Line ${this.cur.line}: ${s}`);
    }
    isType(v = this.cur.v) {
      return ["int", "char", "void", "struct", "size_t"].includes(v);
    }
    baseType() {
      const base = this.take().v;
      return base === "struct" ? base + " " + this.take().v : base;
    }
    declaratorType(base) {
      let ptr = 0;
      while (this.match("*")) ptr++;
      return { base, ptr };
    }
    type() {
      return this.declaratorType(this.baseType());
    }
    sizeof(t) {
      const unit = t.ptr || t.base === "size_t" ? 8 : t.base === "char" ? 1 : t.base === "int" ? 4 : this.structs[t.base]?.size;
      if (!unit) this.fail(`Unknown or unsupported type ${t.base}.`);
      return unit * (t.len ?? 1);
    }
    parse() {
      while (this.cur.v === "struct" && this.t[this.pos + 2]?.v === "{") {
        this.take("struct");
        const name = "struct " + this.take().v;
        this.take("{");
        const fields = [];
        let size = 0, alignment = 1;
        while (!this.match("}")) {
          const base = this.baseType();
          do {
            const type = this.declaratorType(base);
            const field = this.take().v;
            if (this.match("[")) {
              type.len = Number(this.take().v);
              this.take("]");
            }
            const align = type.ptr || base === "size_t" ? 8 : base === "char" ? 1 : 4;
            alignment = Math.max(alignment, align);
            size = Math.ceil(size / align) * align;
            fields.push({ name: field, type, offset: size });
            size += this.sizeof(type);
          } while (this.match(","));
          this.take(";");
        }
        this.take(";");
        this.structs[name] = { fields, size: Math.ceil(size / alignment) * alignment };
      }
      while (this.cur.v !== "<eof>") {
        const line = this.cur.line;
        if (!this.isType()) this.fail("Expected a function definition or prototype.");
        const type = this.type(), name = this.take().v;
        if (!/^[A-Za-z_]\w*$/.test(name)) this.fail("Expected a function name.");
        if (["printf", "scanf", "malloc", "calloc", "free", "strlen"].includes(name)) this.fail(`'${name}' is a reserved library function in this playground.`);
        if (!this.match("(")) this.fail("Global variables are outside this version. Declare variables inside a function.");
        const params = [];
        if (this.cur.v === "void" && this.t[this.pos + 1]?.v === ")") this.take();
        else if (this.cur.v !== ")") {
          do {
            if (!this.isType()) this.fail("Expected a parameter type.");
            const paramType = this.type();
            if (paramType.base === "void" && !paramType.ptr) this.fail("Use void alone for an empty parameter list.");
            if (paramType.base.startsWith("struct ") && !paramType.ptr) this.fail("Pass structures by pointer in this version.");
            const paramName = /^[A-Za-z_]\w*$/.test(this.cur.v) ? this.take().v : void 0;
            if (this.match("[")) {
              if (this.cur.v !== "]") this.expr();
              this.take("]");
              paramType.ptr++;
            }
            if (paramName && params.some((p) => p.name === paramName)) this.fail(`Duplicate parameter '${paramName}'.`);
            params.push({ name: paramName, type: paramType });
          } while (this.match(","));
        }
        this.take(")");
        if (type.base.startsWith("struct ") && !type.ptr) this.fail("Returning structures by value is outside this version.");
        const previous = this.functions.get(name);
        if (previous && (typeName(previous.type) !== typeName(type) || previous.params.length !== params.length || params.some((p, i) => typeName(p.type) !== typeName(previous.params[i].type)))) this.fail(`Conflicting declaration of '${name}'.`);
        if (this.match(";")) {
          if (!previous) this.functions.set(name, { name, type, params, line });
          continue;
        }
        if (previous?.body) this.fail(`Function '${name}' is already defined.`);
        if (params.some((p) => !p.name)) this.fail("Function definitions need named parameters.");
        if (this.cur.v !== "{") this.fail("Expected a function body or a prototype ending in semicolon.");
        const body = this.statement();
        this.functions.set(name, { name, type, params, line, body });
      }
      const main = this.functions.get("main");
      if (!main?.body || main.type.base !== "int" || main.type.ptr || main.params.length) this.fail("Define int main() or int main(void) with no parameters.");
      return main.body;
    }
    decl() {
      const line = this.cur.line;
      const base = this.baseType();
      const list = [];
      do {
        const type = this.declaratorType(base);
        const name = this.take().v;
        if (!/^[A-Za-z_]\w*$/.test(name)) this.fail("Expected a variable name.");
        let size;
        if (this.match("[")) {
          if (this.match("]")) type.len = -1;
          else {
            size = this.expr();
            this.take("]");
          }
        }
        const init = this.match("=") ? this.expr() : void 0;
        list.push({ k: "decl", line, type, name, size, init });
      } while (this.match(","));
      this.take(";");
      return list.length === 1 ? list[0] : { k: "decl-group", line, list };
    }
    statement() {
      const line = this.cur.line;
      if (this.match("{")) {
        const list = [];
        while (!this.match("}")) {
          if (this.cur.v === "<eof>") this.fail("Unclosed block.");
          list.push(this.statement());
        }
        return { k: "block", line, list };
      }
      if (this.match("if")) {
        this.take("(");
        const expr2 = this.expr();
        this.take(")");
        const body = this.statement();
        const other = this.match("else") ? this.statement() : void 0;
        return { k: "if", line, expr: expr2, body, other };
      }
      if (this.match("while")) {
        this.take("(");
        const expr2 = this.expr();
        this.take(")");
        return { k: "while", line, expr: expr2, body: this.statement() };
      }
      if (this.match("for")) {
        this.take("(");
        let first;
        if (!this.match(";")) {
          first = this.isType() ? this.decl() : { k: "expr", line, expr: this.expr() };
          if (first.k === "expr") this.take(";");
        }
        const expr2 = this.cur.v !== ";" ? this.expr() : { k: "num", v: "1" };
        this.take(";");
        const update = this.cur.v !== ")" ? this.expr() : void 0;
        this.take(")");
        return { k: "for", line, first, expr: expr2, update, body: this.statement() };
      }
      if (this.match("return")) {
        const expr2 = this.cur.v !== ";" ? this.expr() : void 0;
        this.take(";");
        return { k: "return", line, expr: expr2 };
      }
      if (this.isType()) return this.decl();
      if (this.match(";")) return { k: "empty", line };
      const expr = this.expr();
      this.take(";");
      return { k: "expr", line, expr };
    }
    expr(min = 0) {
      let left;
      const token = this.take();
      if (["*", "&", "!", "-", "+", "++", "--"].includes(token.v)) left = { k: "unary", v: token.v, a: this.expr(12) };
      else if (token.v === "(") {
        if (this.isType()) {
          const t = this.type();
          this.take(")");
          left = { k: "cast", v: JSON.stringify(t), a: this.expr(12) };
        } else {
          left = this.expr();
          this.take(")");
        }
      } else if (token.v === "sizeof") {
        this.take("(");
        if (this.isType()) {
          const t = this.type();
          this.take(")");
          left = { k: "sizeof-type", v: String(this.sizeof(t)) };
        } else {
          left = { k: "sizeof", a: this.expr() };
          this.take(")");
        }
      } else if (token.v === "{") {
        const args = [];
        if (!this.match("}")) {
          do {
            args.push(this.expr());
          } while (this.match(","));
          this.take("}");
        }
        left = { k: "list", args };
      } else if (/^\d/.test(token.v)) left = { k: "num", v: token.v };
      else if (token.v.startsWith('"')) {
        const escapes = { n: "\n", r: "\r", t: "	", "0": "\0", "\\": "\\", '"': '"', "'": "'" };
        const value = token.v.slice(1, -1).replace(/\\(.)/g, (_, c) => escapes[c] ?? this.fail(`Unsupported escape sequence: ${c}.`));
        left = { k: "str", v: value };
      } else if (token.v.startsWith("'")) {
        const raw = token.v.slice(1, -1);
        const chars = { "\\0": 0, "\\n": 10, "\\t": 9, "\\\\": 92, "\\'": 39 };
        left = { k: "num", v: String(chars[raw] ?? raw.charCodeAt(0)) };
      } else if (/^[A-Za-z_]\w*$/.test(token.v)) left = { k: "id", v: token.v };
      else this.fail(`Unexpected '${token.v}'.`);
      while (true) {
        const v = this.cur.v;
        if (v === "[" && 14 >= min) {
          this.take();
          const b = this.expr();
          this.take("]");
          left = { k: "index", a: left, b };
          continue;
        }
        if ([".", "->"].includes(v) && 14 >= min) {
          this.take();
          left = { k: v, a: left, v: this.take().v };
          continue;
        }
        if (v === "(" && 14 >= min) {
          this.take();
          const args = [];
          if (!this.match(")")) {
            do {
              args.push(this.expr());
            } while (this.match(","));
            this.take(")");
          }
          left = { k: "call", a: left, args };
          continue;
        }
        if (["++", "--"].includes(v) && 14 >= min) {
          this.take();
          left = { k: "post", v, a: left };
          continue;
        }
        const prec = {
          "=": 1,
          "+=": 1,
          "-=": 1,
          "*=": 1,
          "/=": 1,
          "||": 2,
          "&&": 3,
          "==": 5,
          "!=": 5,
          "<": 6,
          ">": 6,
          "<=": 6,
          ">=": 6,
          "+": 8,
          "-": 8,
          "*": 9,
          "/": 9,
          "%": 9
        };
        if (prec[v] === void 0 || prec[v] < min) break;
        this.take();
        left = { k: "binary", v, a: left, b: this.expr(prec[v] + (prec[v] === 1 ? 0 : 1)) };
      }
      return left;
    }
  }
  class Machine {
    parser;
    vars = [];
    cells = [];
    allocs = [];
    steps = [];
    output = "";
    scope = 0;
    nextStack = 4096;
    nextHeap = 268435456;
    nextLiteral = 536870912;
    line = 1;
    returned = false;
    returnValue;
    frames = [{ id: 0, name: "main", line: 1 }];
    nextFrame = 1;
    changed = [];
    ops = 0;
    heap = new Map();
    input;
    constructor(parser, input) {
      this.parser = parser;
      this.input = new TerminalInput(input, (text) => {
        this.output += text;
      });
    }
    allocateHeap(kind, count, unit) {
      const size = count * unit;
      if (count < 1 || unit < 1 || !Number.isInteger(size) || size > 4096) {
        this.fail("Allocate between 1 and 4096 bytes in this playground.");
      }
      const address = this.nextHeap;
      this.nextHeap += Math.ceil(size / 8) * 8 + 8;
      const slotWidth = kind === "calloc" && unit <= 8 ? unit : 1;
      const bytes = new Int16Array(size);
      if (kind === "malloc") bytes.fill(-1);
      this.heap.set(address, { bytes, slotWidth });
      this.allocs.push({
        address,
        size,
        freed: false,
        kind,
        preview: [],
        previewUnit: slotWidth === 1 ? "bytes" : slotWidth + "-byte elements",
        hiddenSlots: 0
      });
      return { n: address, type: { base: "void", ptr: 1 }, bounds: { start: address, end: address + size } };
    }
    scan(args) {
      if (args[0]?.k !== "str") this.fail("scanf needs a literal format string.");
      const format = args[0].v;
      const parts = format.match(/%[0-9]*(?:zu|[disc%])|\s+|[\s\S]/g) ?? [];
      if (parts.some((part) => part.startsWith("%") && !/^(?:%%|%[0-9]*(?:zu|[disc]))$/.test(part))) {
        this.fail("Supported scanf formats: %d, %i, %c, %s, %zu and %%, with optional field widths.");
      }
      const conversions = parts.filter((part) => part.startsWith("%") && part !== "%%");
      if (args.length - 1 < conversions.length) this.fail("Missing scanf destination. Pass an address, for example &x for %d.");
      const destinations = args.slice(1).map((arg) => this.eval(arg));
      let assigned = 0;
      for (const part of parts) {
        if (/^\s/.test(part)) {
          this.input.skipWhitespace();
          continue;
        }
        if (!part.startsWith("%") || part === "%%") {
          if (!this.input.matchLiteral(part[0])) break;
          continue;
        }
        const specifier = part.endsWith("zu") ? "zu" : part.at(-1);
        const widthText = part.slice(1, -specifier.length);
        const width = widthText ? Number(widthText) : void 0;
        if (width !== void 0 && (width < 1 || width > 4096)) this.fail("scanf field width must be 1–4096.");
        const target = destinations[assigned];
        const base = specifier === "zu" ? "size_t" : specifier === "d" || specifier === "i" ? "int" : "char";
        if (target.type.ptr !== 1 || target.type.base !== base) this.fail(`scanf ${part} needs a ${base} pointer destination.`);
        const token = this.input.read(specifier, width);
        if (token === void 0) break;
        const type = { base, ptr: 0 };
        if (base !== "char") {
          const radix = specifier !== "i" ? 10 : /^[+-]?0x/i.test(token) ? 16 : /^[+-]?0/.test(token) ? 8 : 10;
          this.validatePointer(target, target.n, this.size(type));
          this.write(target.n, type, parseInt(token, radix));
        } else {
          const text = specifier === "s" ? token + "\0" : token;
          this.validatePointer(target, target.n, text.length);
          for (let i = 0; i < text.length; i++) this.write(target.n + i, type, text.charCodeAt(i));
        }
        assigned++;
      }
      return assigned;
    }
    size(t) {
      return this.parser.sizeof(t);
    }
    fail(message) {
      throw Error(`Line ${this.line}: ${message}`);
    }
    tick() {
      if (++this.ops > 12e3 || this.steps.length > 400) this.fail("Execution limit reached. Use a smaller loop (up to 400 steps).");
    }
    snap(message, done = false) {
      this.tick();
      const allocations = this.allocs.map((allocation) => {
        const { bytes, slotWidth } = this.heap.get(allocation.address);
        const slots = Math.ceil(allocation.size / slotWidth);
        const preview = Array.from({ length: Math.min(slots, 8) }, (_, i) => this.heapNumber(bytes, i * slotWidth, slotWidth, false)?.toString() ?? "?");
        return { ...allocation, preview, hiddenSlots: slots - preview.length };
      });
      this.steps.push({
        line: this.line,
        message,
        frames: cp(this.frames),
        variables: cp(this.vars),
        cells: cp(this.cells),
        allocations,
        output: this.output,
        changed: [...this.changed],
        done
      });
      this.changed = [];
    }
    variable(name) {
      const v = [...this.vars].reverse().find((v2) => v2.name === name && v2.frame === this.frames.at(-1).id);
      if (!v) this.fail(`Unknown variable '${name}'.`);
      return v;
    }
    heapNumber(bytes, offset, size, signed) {
      let value = BigInt(0);
      for (let i = size - 1; i >= 0; i--) {
        const byte = bytes[offset + i];
        if (byte === void 0 || byte < 0) return null;
        value = value << BigInt(8) | BigInt(byte);
      }
      return signed ? BigInt.asIntN(size * 8, value) : value;
    }
    heapValue(bytes, offset, type) {
      const value = this.heapNumber(bytes, offset, this.size(type), type.base === "int" && !type.ptr);
      return value === null ? null : Number(value);
    }
    cell(address, type, trackHeapWrite = false) {
      if (!address) this.fail("NULL pointer dereference. No object lives at address 0.");
      const allocation = this.allocs.find((a) => address >= a.address && address < a.address + a.size);
      if (allocation) {
        if (allocation.freed) this.fail(`Use after free at ${hex(address)}.`);
        if (address + this.size(type) > allocation.address + allocation.size) this.fail(`Out-of-bounds heap access at ${hex(address)}.`);
        const existing = this.cells.find((c) => c.address === address && c.region === "heap" && typeName(c.type) === typeName(type));
        if (existing) return existing;
        const offset = address - allocation.address;
        const bytes = this.heap.get(allocation.address).bytes;
        const view = { name: `heap+${offset}`, address, type, value: this.heapValue(bytes, offset, type), region: "heap" };
        if (!trackHeapWrite) return view;
        this.cells = this.cells.filter((c) => c.address !== address || c.region !== "heap");
        this.cells.push(view);
        return view;
      }
      const cell = this.cells.find((c) => c.address === address && !c.freed);
      if (!cell) this.fail(`Invalid memory access at ${hex(address)} (outside a live object).`);
      if (this.size(type) !== this.size(cell.type)) this.fail("This memory access uses an incompatible type.");
      return cell;
    }
    read(address, type) {
      const cell = this.cell(address, type);
      if (cell.value === null) this.fail(`Reading uninitialised memory at ${hex(address)}.`);
      return { n: cell.value, type, bounds: cell.bounds };
    }
    write(address, type, n, bounds) {
      const cell = this.cell(address, type, true);
      if (!type.ptr && type.base === "int" && (n > 2147483647 || n < -2147483648)) this.fail("Signed integer overflow is undefined behaviour.");
      if (!type.ptr && type.base === "size_t" && (!Number.isSafeInteger(n) || n < 0)) this.fail("This playground supports size_t values from 0 up to the largest safe integer.");
      if (cell.region === "literal") this.fail("String literals are read-only. Use a char array to edit a string.");
      cell.value = type.base === "char" && !type.ptr ? (n % 256 + 256) % 256 : Math.trunc(n);
      if (type.ptr) cell.bounds = bounds;
      this.changed.push(address);
      if (cell.region !== "heap") return;
      const allocation = this.allocs.find((a) => address >= a.address && address < a.address + a.size);
      const bytes = this.heap.get(allocation.address).bytes;
      const offset = address - allocation.address;
      const size = this.size(type);
      const packed = BigInt.asUintN(size * 8, BigInt(cell.value));
      for (let i = 0; i < size; i++) bytes[offset + i] = Number(packed >> BigInt(i * 8) & BigInt(255));
      for (const view of this.cells) {
        if (view === cell || view.region !== "heap" || view.address < allocation.address || view.address >= address + size || view.address + this.size(view.type) <= address) continue;
        view.value = this.heapValue(bytes, view.address - allocation.address, view.type);
        view.bounds = void 0;
        this.changed.push(view.address);
      }
    }
    ref(e) {
      if (e.k === "id") {
        const v = this.variable(e.v);
        return { address: v.address, type: v.type, bounds: { start: v.address, end: v.address + v.size } };
      }
      if (e.k === "unary" && e.v === "*") {
        const v = this.eval(e.a);
        if (!v.type.ptr) this.fail("Only pointers can be dereferenced.");
        const type = { base: v.type.base, ptr: v.type.ptr - 1 };
        this.validatePointer(v, v.n, this.size(type));
        return { address: v.n, type, bounds: v.bounds };
      }
      if (e.k === "index") {
        const a = this.eval(e.a), b = this.eval(e.b);
        if (!a.type.ptr) this.fail("Indexing requires an array or pointer.");
        const type = { base: a.type.base, ptr: a.type.ptr - 1 };
        const address = a.n + b.n * this.size(type);
        this.validatePointer(a, address, this.size(type));
        return { address, type, bounds: a.bounds };
      }
      if (e.k === "." || e.k === "->") {
        let a;
        if (e.k === ".") a = this.ref(e.a);
        else {
          const v = this.eval(e.a);
          if (!v.type.ptr) this.fail("The -> operator needs a pointer.");
          const type = { base: v.type.base, ptr: v.type.ptr - 1 };
          this.validatePointer(v, v.n, this.size(type));
          a = { address: v.n, type };
        }
        const field = this.parser.structs[a.type.base]?.fields.find((f) => f.name === e.v);
        if (!field) this.fail(`Unknown structure member '${e.v}'.`);
        return {
          address: a.address + field.offset,
          type: field.type,
          bounds: { start: a.address + field.offset, end: a.address + field.offset + this.size(field.type) }
        };
      }
      this.fail("The left side must be a variable, dereferenced pointer, or member.");
    }
    validatePointer(v, address, size) {
      if (v.bounds && (address < v.bounds.start || address + size > v.bounds.end)) this.fail(`Out-of-bounds memory access at ${hex(address)}.`);
    }
    stringAt(address, bounds) {
      let s = "";
      for (let i = 0; i < 512; i++) {
        if (bounds && address + i >= bounds.end) this.fail("String has no null terminator within its object.");
        const n = this.read(address + i, { base: "char", ptr: 0 }).n;
        if (!n) return s;
        s += String.fromCharCode(n);
      }
      this.fail("String exceeds 512 characters or lacks a null terminator.");
    }
    eval(e, allowVoid = false) {
      const result = this.evaluate(e);
      if (!allowVoid && result.type.base === "void" && !result.type.ptr) this.fail("A void function does not return a value.");
      return result;
    }
    evaluate(e) {
      this.tick();
      const integer = (n) => ({ n, type: { base: "int", ptr: 0 } });
      if (e.k === "num") return integer(Number(e.v));
      if (e.k === "str") {
        const address = this.nextLiteral;
        [...e.v, "\0"].forEach((c, i) => this.cells.push({
          name: "literal",
          address: address + i,
          type: { base: "char", ptr: 0 },
          value: c.charCodeAt(0),
          region: "literal"
        }));
        this.nextLiteral += e.v.length + 1;
        return { n: address, type: { base: "char", ptr: 1 }, bounds: { start: address, end: address + e.v.length + 1 } };
      }
      if (e.k === "cast") {
        const value = this.eval(e.a);
        return { ...value, type: JSON.parse(e.v) };
      }
      if (e.k === "id" && e.v === "NULL") return { n: 0, type: { base: "void", ptr: 1 } };
      if (e.k === "sizeof" || e.k === "sizeof-type") {
        return { n: e.k === "sizeof-type" ? Number(e.v) : this.size(this.ref(e.a).type), type: { base: "size_t", ptr: 0 } };
      }
      if (e.k === "id" || e.k === "index" || e.k === "." || e.k === "->" || e.k === "unary" && e.v === "*") {
        const r = this.ref(e);
        if (r.type.len !== void 0) return { n: r.address, type: { base: r.type.base, ptr: r.type.ptr + 1 }, bounds: r.bounds };
        if (r.type.base.startsWith("struct ") && !r.type.ptr) this.fail("Use individual structure members in expressions.");
        return this.read(r.address, r.type);
      }
      if (e.k === "unary") {
        if (e.v === "&") {
          const r = this.ref(e.a);
          return { n: r.address, type: { base: r.type.base, ptr: r.type.ptr + 1 }, bounds: r.bounds };
        }
        if (["++", "--"].includes(e.v)) {
          const r = this.ref(e.a), v = this.read(r.address, r.type), n = v.n + (e.v === "++" ? 1 : -1) * (v.type.ptr ? this.size({ base: v.type.base, ptr: v.type.ptr - 1 }) : 1);
          this.write(r.address, r.type, n, v.bounds);
          return { n, type: r.type, bounds: v.bounds };
        }
        const a = this.eval(e.a);
        return integer(e.v === "!" ? Number(!a.n) : e.v === "-" ? -a.n : a.n);
      }
      if (e.k === "post") {
        const r = this.ref(e.a), a = this.read(r.address, r.type);
        this.write(r.address, r.type, a.n + (e.v === "++" ? 1 : -1) * (a.type.ptr ? this.size({ base: a.type.base, ptr: a.type.ptr - 1 }) : 1), a.bounds);
        return a;
      }
      if (e.k === "binary") {
        if (["=", "+=", "-=", "*=", "/="].includes(e.v)) {
          const r = this.ref(e.a);
          if (r.type.len !== void 0) this.fail("An entire array cannot be assigned.");
          const b2 = this.eval(e.b);
          let n = b2.n;
          if (e.v !== "=") {
            const a2 = this.read(r.address, r.type);
            const stride = a2.type.ptr ? this.size({ base: a2.type.base, ptr: a2.type.ptr - 1 }) : 1;
            if (e.v === "+=") n = a2.n + b2.n * stride;
            if (e.v === "-=") n = a2.n - b2.n * stride;
            if (e.v === "*=") n = a2.n * b2.n;
            if (e.v === "/=") {
              if (!b2.n) this.fail("Division by zero.");
              n = Math.trunc(a2.n / b2.n);
            }
          }
          const bounds = e.v === "=" ? b2.bounds : this.read(r.address, r.type).bounds;
          this.write(r.address, r.type, n, bounds);
          return { n, type: r.type, bounds };
        }
        const a = this.eval(e.a);
        if (e.v === "&&" && !a.n) return integer(0);
        if (e.v === "||" && a.n) return integer(1);
        const b = this.eval(e.b);
        if (["+", "-"].includes(e.v)) {
          if (a.type.ptr && b.type.ptr) {
            if (e.v === "+") this.fail("Two pointers cannot be added.");
            return integer((a.n - b.n) / this.size({ base: a.type.base, ptr: a.type.ptr - 1 }));
          }
          const stride = a.type.ptr ? this.size({ base: a.type.base, ptr: a.type.ptr - 1 }) : 1;
          return { n: e.v === "+" ? a.n + b.n * stride : a.n - b.n * stride, type: a.type, bounds: a.bounds };
        }
        if (["/", "%"].includes(e.v) && !b.n) this.fail("Division by zero.");
        const results = {
          "*": () => a.n * b.n,
          "/": () => Math.trunc(a.n / b.n),
          "%": () => a.n % b.n,
          "<": () => Number(a.n < b.n),
          ">": () => Number(a.n > b.n),
          "<=": () => Number(a.n <= b.n),
          ">=": () => Number(a.n >= b.n),
          "==": () => Number(a.n === b.n),
          "!=": () => Number(a.n !== b.n),
          "&&": () => Number(!!a.n && !!b.n),
          "||": () => Number(!!a.n || !!b.n)
        };
        return integer(results[e.v]?.() ?? this.fail("Unsupported operator."));
      }
      if (e.k === "call") {
        if (e.a?.k !== "id") this.fail("Function pointers are outside this version.");
        const name = e.a.v, args = e.args ?? [];
        const arity = { malloc: 1, calloc: 2, free: 1, strlen: 1 };
        if (name in arity && args.length !== arity[name]) this.fail(`${name} expects ${arity[name]} argument(s), received ${args.length}.`);
        const fn = this.parser.functions.get(name);
        if (fn) return this.call(fn, args);
        if (name === "malloc") return this.allocateHeap("malloc", 1, this.eval(args[0]).n);
        if (name === "calloc") return this.allocateHeap("calloc", this.eval(args[0]).n, this.eval(args[1]).n);
        if (name === "scanf") return integer(this.scan(args));
        if (name === "free") {
          const address = this.eval(args[0]).n;
          if (!address) return integer(0);
          const a = this.allocs.find((a2) => a2.address === address);
          if (!a || a.freed) this.fail("Invalid free or double free.");
          a.freed = true;
          this.cells.filter((c) => c.region === "heap" && c.address >= a.address && c.address < a.address + a.size).forEach((c) => c.freed = true);
          return integer(0);
        }
        if (name === "printf") {
          if (args[0]?.k !== "str") this.fail("printf needs a literal format string.");
          const format = args[0].v;
          const specifiers = /%%|%zu|%[dcsp]/g;
          if (format.replace(specifiers, "").includes("%")) this.fail("Supported printf formats: %d, %c, %s, %p, %zu and %%.");
          let i = 1;
          const text = format.replace(specifiers, (spec) => {
            if (spec === "%%") return "%";
            if (!args[i]) this.fail("Missing printf argument.");
            const value = this.eval(args[i++]);
            if (spec === "%zu") return BigInt.asUintN(64, BigInt(Math.trunc(value.n))).toString();
            if (spec === "%s") return this.stringAt(value.n, value.bounds);
            if (spec === "%c") return String.fromCharCode(value.n);
            if (spec === "%p") return hex(value.n);
            return String(value.n);
          });
          this.output += text;
          return integer(text.length);
        }
        if (name === "strlen") {
          const v = this.eval(args[0]);
          return integer(this.stringAt(v.n, v.bounds).length);
        }
        this.fail(`'${name}' is outside the supported subset or has no definition. Define the function before visualising.`);
      }
      this.fail("Unsupported expression.");
    }
    call(fn, args) {
      if (!fn.body) this.fail(`Function '${fn.name}' is declared but has no definition.`);
      if (fn.name === "main") this.fail("Calling main recursively is outside this version.");
      if (args.length !== fn.params.length) this.fail(`${fn.name} expects ${fn.params.length} argument(s), received ${args.length}.`);
      if (this.frames.length >= 64) this.fail("Call depth limit reached (64 frames). Check the recursion base case.");
      const values = args.map((arg) => this.eval(arg));
      const callerLine = this.line, callerScope = this.scope, callerReturned = this.returned, callerValue = this.returnValue;
      const frame = { id: this.nextFrame++, name: fn.name, line: fn.line };
      this.frames.push(frame);
      this.scope++;
      this.returned = false;
      this.returnValue = void 0;
      this.line = fn.line;
      fn.params.forEach((param, i) => {
        const type = cp(param.type), name = param.name, size = this.size(type), alignment = type.ptr ? 8 : type.base === "char" ? 1 : 4;
        this.nextStack = Math.ceil(this.nextStack / alignment) * alignment;
        const address = this.nextStack;
        this.nextStack += size;
        this.vars.push({ name, type, address, size, scope: this.scope, frame: frame.id });
        this.allocate(name, type, address);
        this.write(address, type, values[i].n, values[i].bounds);
      });
      this.snap(`Enter ${fn.name}(). Arguments are copied into a new stack frame.`);
      this.exec(fn.body, true);
      const returnedValue = this.returnValue;
      const isVoid = fn.type.base === "void" && !fn.type.ptr;
      if (!isVoid && !returnedValue) this.fail(`${fn.name} reached the end without returning a value.`);
      const result = { n: isVoid ? 0 : returnedValue.n, type: fn.type, bounds: returnedValue?.bounds };
      const removed = this.vars.filter((v) => v.frame === frame.id);
      this.cells = this.cells.filter((c) => !removed.some((v) => c.region === "stack" && c.address >= v.address && c.address < v.address + v.size));
      this.vars = this.vars.filter((v) => v.frame !== frame.id);
      this.frames.pop();
      this.scope = callerScope;
      this.returned = callerReturned;
      this.returnValue = callerValue;
      this.line = callerLine;
      this.snap(`${fn.name}() returns${isVoid ? "" : ` ${fn.type.ptr ? hex(result.n) : result.n}`} to ${this.frames.at(-1).name}(). Its local variables leave the stack.`);
      return result;
    }
    allocate(name, type, address, region = "stack") {
      if (type.len !== void 0) {
        for (let i = 0; i < type.len; i++) this.allocate(`${name}[${i}]`, { base: type.base, ptr: type.ptr }, address + i * this.size({ base: type.base, ptr: type.ptr }), region);
      } else if (!type.ptr && this.parser.structs[type.base]) {
        for (const f of this.parser.structs[type.base].fields) this.allocate(`${name}.${f.name}`, f.type, address + f.offset, region);
      } else this.cells.push({ name, type, address, value: null, region });
    }
    initialise(type, address, expr) {
      if (type.len !== void 0 && expr.k === "str") {
        if (type.base !== "char" || type.ptr) this.fail("String initialisers require char arrays.");
        if (expr.v.length > type.len) this.fail("String does not fit the array.");
        for (let i = 0; i < type.len; i++) this.write(address + i, { base: "char", ptr: 0 }, i < expr.v.length ? expr.v.charCodeAt(i) : 0);
      } else if (type.len !== void 0) {
        if (expr.k !== "list") this.fail("Array initialisers need braces.");
        if (expr.args.length > type.len) this.fail("Too many array initialisers.");
        for (let i = 0; i < type.len; i++) this.initialise({ base: type.base, ptr: type.ptr }, address + i * this.size({ base: type.base, ptr: type.ptr }), expr.args[i] ?? { k: "num", v: "0" });
      } else if (!type.ptr && this.parser.structs[type.base]) {
        if (expr.k !== "list") this.fail("Structure initialisers need braces.");
        const fields = this.parser.structs[type.base].fields;
        if (expr.args.length > fields.length) this.fail("Too many structure initialisers.");
        fields.forEach((f, i) => this.initialise(f.type, address + f.offset, expr.args[i] ?? { k: "num", v: "0" }));
      } else {
        const v = this.eval(expr);
        this.write(address, type, v.n, v.bounds);
      }
    }
    exec(s, main = false, groupedDeclaration = false) {
      if (this.returned) return;
      this.tick();
      this.line = s.line;
      if (s.k === "block") {
        if (!main) this.scope++;
        for (const child of s.list) {
          this.exec(child);
          if (this.returned) break;
        }
        if (!main) {
          const removed = this.vars.filter((v) => v.scope === this.scope);
          this.cells = this.cells.filter((c) => !removed.some((v) => c.region === "stack" && c.address >= v.address && c.address < v.address + v.size));
          this.vars = this.vars.filter((v) => v.scope !== this.scope);
          this.scope--;
        }
        return;
      }
      if (s.k === "empty") return;
      if (s.k === "decl-group") {
        for (const declaration of s.list) this.exec(declaration, false, true);
        this.snap(`Declared ${s.list.map((declaration) => declaration.name).join(", ")} in the current scope.`);
        return;
      }
      if (s.k === "decl") {
        const type = cp(s.type);
        if (s.size) type.len = this.eval(s.size).n;
        if (type.len === -1) type.len = s.init?.k === "str" ? s.init.v.length + 1 : s.init?.k === "list" ? s.init.args.length : this.fail("Array size cannot be inferred.");
        if (type.len !== void 0 && (!Number.isInteger(type.len) || type.len < 1 || type.len > 256)) this.fail("Array size must be 1–256.");
        if (this.vars.some((v) => v.scope === this.scope && v.frame === this.frames.at(-1).id && v.name === s.name)) this.fail(`'${s.name}' is already declared in this scope.`);
        const size = this.size(type);
        const alignment = type.ptr || type.base === "size_t" ? 8 : type.base === "char" ? 1 : 4;
        this.nextStack = Math.ceil(this.nextStack / alignment) * alignment;
        const address = this.nextStack;
        this.nextStack += size;
        this.vars.push({ name: s.name, type, address, size, scope: this.scope, frame: this.frames.at(-1).id });
        this.allocate(s.name, type, address);
        if (s.init) this.initialise(type, address, s.init);
        if (groupedDeclaration) return;
        this.snap(type.ptr ? `${s.name} stores ${this.cells.find((c) => c.address === address)?.value === null ? "an uninitialised pointer" : hex(this.cells.find((c) => c.address === address).value)}. A pointer holds an address.` : `${s.name} is created on the stack at ${hex(address)}${s.init ? " and initialised" : " (uninitialised)"}.`);
        return;
      }
      if (s.k === "expr") {
        this.eval(s.expr, true);
        this.snap(s.expr?.k === "call" && s.expr.a?.v === "free" ? "The heap allocation is freed. Any pointers to it are now dangling." : s.expr?.k === "call" && s.expr.a?.v === "printf" ? "printf writes to the console. Memory stays the same." : this.changed.length ? `${this.changed.length === 1 ? this.cells.find((c) => c.address === this.changed[0])?.name ?? "Memory" : "Memory"} is updated. Highlighted cells changed in this step.` : "This expression is evaluated.");
        return;
      }
      if (s.k === "return") {
        const fn = this.parser.functions.get(this.frames.at(-1).name);
        const isVoid = fn.type.base === "void" && !fn.type.ptr;
        if (isVoid && s.expr) this.fail(`Void function '${fn.name}' cannot return a value.`);
        if (!isVoid && !s.expr) this.fail(`Function '${fn.name}' must return a value.`);
        this.returnValue = s.expr ? this.eval(s.expr) : void 0;
        this.returned = true;
        this.snap(fn.name === "main" ? "main returns. Execution is complete; final memory is retained for inspection." : `${fn.name} returns${this.returnValue ? ` ${fn.type.ptr ? hex(this.returnValue.n) : this.returnValue.n}` : ""}. Inspect this frame before returning to the caller.`, fn.name === "main");
        return;
      }
      if (s.k === "if") {
        const result = this.eval(s.expr).n;
        this.snap(`The condition is ${result ? "true" : "false"}. ${result ? "Enter the if branch." : s.other ? "Enter the else branch." : "Skip the branch."}`);
        if (result) this.exec(s.body);
        else if (s.other) this.exec(s.other);
        return;
      }
      if (s.k === "for" || s.k === "while") {
        const outerScope = this.scope;
        if (s.k === "for") this.scope++;
        if (s.first) this.exec(s.first);
        while (!this.returned) {
          this.line = s.line;
          const result = this.eval(s.expr).n;
          this.snap(`Loop condition is ${result ? "true: run the body." : "false: leave the loop."}`);
          if (!result) break;
          this.exec(s.body);
          if (s.update && !this.returned) {
            this.line = s.line;
            this.eval(s.update);
            this.snap("Update the loop counter before checking the condition again.");
          }
        }
        if (s.k === "for") {
          const removed = this.vars.filter((v) => v.scope > outerScope);
          this.cells = this.cells.filter((c) => !removed.some((v) => c.region === "stack" && c.address >= v.address && c.address < v.address + v.size));
          this.vars = this.vars.filter((v) => v.scope <= outerScope);
          this.scope = outerScope;
        }
      }
    }
  }
  function traceC(code, input = []) {
    let machine;
    try {
      const parser = new Parser(lex(code));
      const ast = parser.parse();
      machine = new Machine(parser, input);
      machine.line = ast.line;
      machine.frames[0].line = ast.line;
      machine.snap("main is ready. Step forward to create your first variable.");
      machine.exec(ast, true);
      if (!machine.returned) machine.snap("Execution is complete. Final memory is retained for inspection.", true);
      return { steps: machine.steps };
    } catch (error) {
      if (error instanceof InputRequired && machine && machine.steps.length <= 400 && machine.ops < 12e3) {
        machine.snap("Waiting for input. Type a line in the Output console and press Enter.");
        return { steps: machine.steps, awaitingInput: true };
      }
      const message = error instanceof Error ? error.message : String(error);
      return { steps: machine?.steps ?? [], error: message, errorLine: Number(message.match(/^Line (\d+)/)?.[1]) || 1 };
    }
  }
  function displayCell(cell) {
    if (cell.value === null) return "?";
    if (cell.type.ptr) return cell.value === 0 ? "NULL" : hex(cell.value);
    if (cell.type.base === "char") return cell.value === 0 ? "'\\0'" : cell.value === 10 ? "'\\n'" : `'${String.fromCharCode(cell.value)}'`;
    return String(cell.value);
  }

  Object.assign(CScope, { displayCell, hex, traceC, typeName });
})();
