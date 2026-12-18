// Theme family and light or dark appearance.
// h(tag, properties, ...children) creates a React element.
(() => {
  "use strict";
  const { React } = CScope;
  const h = React.createElement;
  const { Moon, Sun } = CScope.icons;
  const { useEffect, useState } = CScope.React;

  function ThemeToggle() {
    const [theme, setTheme] = useState("vscode");
    const green = theme === "light" || theme === "dark";
    const dark = theme === "dark" || theme === "vscode";
    const modeLabel = dark ? "Switch to light mode" : "Switch to dark mode";
    useEffect(() => {
      const selected = document.documentElement.dataset.theme;
      if (selected === "light" || selected === "dark" || selected === "vscode-light" || selected === "vscode") {
        setTheme(selected);
      }
    }, []);
    function choose(next) {
      document.documentElement.dataset.theme = next;
      setTheme(next);
      try {
        localStorage.setItem("cscope-colour-scheme", next);
      } catch {
      }
    }
    function changeTheme() {
      if (green) choose(dark ? "vscode" : "vscode-light");
      else choose(dark ? "dark" : "light");
    }
    function changeMode() {
      if (green) choose(dark ? "light" : "dark");
      else choose(dark ? "vscode-light" : "vscode");
    }
    return h("div", { className: "theme-options", role: "group", "aria-label": "Appearance" },
      h("div", { className: "theme-family" },
        h("button", { type: "button", className: "theme-toggle theme-family-button", onClick: changeTheme },
          "Change theme"
        ),
        h("span", { className: "current-theme", "aria-live": "polite" }, green ? "Green" : "VS Code")
      ),
      h("button", {
        type: "button",
        className: "theme-toggle theme-mode-button",
        onClick: changeMode,
        title: modeLabel,
        "aria-label": modeLabel
      },
        dark ? h(Moon, { size: 16, "aria-hidden": "true" }) : h(Sun, { size: 16, "aria-hidden": "true" })
      )
    );
  }

  Object.assign(CScope, { ThemeToggle });
})();
