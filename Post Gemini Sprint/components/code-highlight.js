// C syntax highlighting and bracket colours.
// h(tag, properties, ...children) creates a React element.
(() => {
  "use strict";
  const { React } = CScope;
  const h = React.createElement;

  const tokenPattern = /\/\/[^\n]*|\/\*[\s\S]*?(?:\*\/|$)|"(?:\\.|[^"\\\n])*"|'(?:\\.|[^'\\\n])*'|#\s*[a-z]+|<[^>\n]+\.h>|\b(?:int|char|void|struct|size_t|return|for|while|if|else|sizeof|NULL)\b|\b(?:0x[\da-fA-F]+|\d+)\b|\b[A-Za-z_]\w*(?=[ \t]*\()|[()[\]{}]/g;
  function highlightLines(code) {
    const lines = [[]];
    const brackets = [];
    const closingPairs = { ")": "(", "]": "[", "}": "{" };
    let cursor = 0;
    function append(text, className) {
      text.split("\n").forEach((part, i) => {
        if (i > 0) lines.push([]);
        if (part) lines.at(-1).push({ text: part, className });
      });
    }
    for (const match of code.matchAll(tokenPattern)) {
      append(code.slice(cursor, match.index));
      const text = match[0];
      let className = "syn-function";
      if (text.startsWith("//") || text.startsWith("/*")) className = "syn-comment";
      else if (text.startsWith("#")) className = "syn-pre";
      else if (/^['"]/.test(text)) {
        const stringTokens = text.split(/(\\.|%%|%[0-9]*(?:zu|[dicsp]))/g);
        stringTokens.forEach((part, i) => {
          const special = i % 2 === 1;
          append(part, special ? part.startsWith("\\") ? "syn-escape" : "syn-format" : "syn-string");
        });
        cursor = match.index + text.length;
        continue;
      } else if (text.startsWith("<")) className = "syn-header";
      else if (/^\d/.test(text)) className = "syn-number";
      else if (/^(int|char|void|struct|size_t|return|for|while|if|else|sizeof|NULL)$/.test(text)) className = "syn-keyword";
      else if ("()[]{}".includes(text)) {
        const opening = "([{".includes(text);
        if (!opening && brackets.at(-1) === closingPairs[text]) brackets.pop();
        className = "syn-bracket-" + brackets.length % 3;
        if (opening) brackets.push(text);
      }
      append(text, className);
      cursor = match.index + text.length;
    }
    append(code.slice(cursor));
    return lines;
  }
  function HighlightLine({ tokens }) {
    return tokens.length ? tokens.map(({ text, className }, i) => h("span", { key: i, className }, text)) : " ";
  }
  function Highlight({ code }) {
    return highlightLines(code).map((tokens, i) => h("span", { key: i }, i > 0 && "\n", h(HighlightLine, { tokens })));
  }

  Object.assign(CScope, { Highlight, HighlightLine, highlightLines });
})();
