// Scanning C input and handling pending reads.
(() => {
  "use strict";

  class InputRequired extends Error {
  }
  class TerminalInput {
    constructor(lines, echo) {
      this.lines = lines;
      this.echo = echo;
    }
    lines;
    echo;
    buffer = "";
    cursor = 0;
    line = 0;
    available() {
      if (this.cursor < this.buffer.length) return;
      const line = this.lines[this.line];
      if (line === void 0) throw new InputRequired();
      this.line++;
      this.buffer = line + "\n";
      this.cursor = 0;
      this.echo(this.buffer);
    }
    skipWhitespace() {
      this.available();
      while (/\s/.test(this.buffer[this.cursor])) {
        this.cursor++;
        this.available();
      }
    }
    matchLiteral(literal) {
      this.available();
      if (this.buffer[this.cursor] !== literal) return false;
      this.cursor++;
      return true;
    }
    read(specifier, width) {
      if (specifier === "c") {
        let value = "";
        for (let i = 0; i < (width ?? 1); i++) {
          this.available();
          value += this.buffer[this.cursor++];
        }
        return value;
      }
      this.skipWhitespace();
      const remaining = this.buffer.slice(this.cursor, width ? this.cursor + width : void 0);
      const pattern = specifier === "s" ? /^\S+/ : specifier === "i" ? /^[+-]?(?:0[xX][0-9a-fA-F]+|0[0-7]*|[1-9][0-9]*)/ : /^[+-]?\d+/;
      const token = remaining.match(pattern)?.[0];
      if (token) this.cursor += token.length;
      return token;
    }
  }

  Object.assign(CScope, { InputRequired, TerminalInput });
})();
