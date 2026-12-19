// Bracket pairing, indentation and selection handling.
(() => {
  "use strict";

  const closingBrackets = { "(": ")", "[": "]", "{": "}", '"': '"', "'": "'" };
  function bracketEdit(code, start, end, inputType, data) {
    if (inputType === "deleteContentBackward" && start === end && closingBrackets[code[start - 1]] === code[start] && code[start]) {
      return { start: start - 1, end: start + 1, text: "", selectionStart: start - 1, selectionEnd: start - 1 };
    }
    if ((inputType === "insertLineBreak" || inputType === "insertParagraph") && start === end && code[start - 1] === "{" && code[start] === "}") {
      const lineStart = code.lastIndexOf("\n", start - 1) + 1;
      const indent = code.slice(lineStart, start).match(/^\s*/)?.[0] ?? "";
      const innerLine = "\n" + indent + "    ";
      return {
        start,
        end,
        text: innerLine + "\n" + indent,
        selectionStart: start + innerLine.length,
        selectionEnd: start + innerLine.length
      };
    }
    if (inputType !== "insertText" || !data || data.length !== 1 || !Object.keys(closingBrackets).concat(Object.values(closingBrackets)).includes(data)) return;
    if (start === end) {
      const contexts = code.slice(0, start).matchAll(/\/\/[^\n]*|\/\*[\s\S]*?(?:\*\/|$)|"(?:\\[\s\S]|[^"\\\n])*(?:"|(?=\n|$))|'(?:\\[\s\S]|[^'\\\n])*(?:'|(?=\n|$))/g);
      const last = Array.from(contexts).at(-1);
      if (last && last.index + last[0].length === start) {
        const token = last[0];
        const complete = token.startsWith("/*") ? token.length >= 4 && token.endsWith("*/") : !token.startsWith("//") && token.length > 1 && /(?<!\\)(?:\\\\)*["']$/.test(token) && token.at(-1) === token[0];
        if (!complete) {
          const trailingBackslashes = token.match(/\\+$/)?.[0].length ?? 0;
          if ((data === '"' || data === "'") && token[0] === data && code[start] === data && trailingBackslashes % 2 === 0) {
            return { start, end, text: "", selectionStart: start + 1, selectionEnd: start + 1 };
          }
          return;
        }
      }
      if (Object.values(closingBrackets).includes(data) && code[start] === data) {
        return { start, end, text: "", selectionStart: start + 1, selectionEnd: start + 1 };
      }
    }
    const closing = closingBrackets[data];
    if (closing) {
      return { start, end, text: data + code.slice(start, end) + closing, selectionStart: start + 1, selectionEnd: end + 1 };
    }
  }

  Object.assign(CScope, { bracketEdit });
})();
