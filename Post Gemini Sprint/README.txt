CScope • Editable offline edition

Extract the ZIP, then double-click index.html in Finder. Keep the files in
this folder together. The app runs in a browser without an installation,
a server or a build step. No project account or ChatGPT connection is needed.

Editing on your Mac
Open this folder in Codex or your editor. Change the JavaScript or CSS,
save the files and press Command + R in the browser. Save or export any
C code you are working on before reloading.

File guide
  index.html                  Page shell and script order
  app.js                      Editor, playback, controls, memory panels and saving
  styles.css                  Layout, colours, typography and responsive styles
  lib/examples.js             Guided C programs and practice questions
  lib/c-engine.js             Parser, interpreter, trace and memory model
  lib/terminal-input.js       Input and scanf handling
  lib/editor-input.js         Bracket pairing and indentation
  components/                 Highlighting, pointers, themes and trace animation
  assets/                     Offline dependencies, fonts, icon and licences

The scripts load in order using standard script tags. They share the CScope
namespace. In the UI code, h(tag, properties, ...children) makes a React
element. For any new script, load it before the first file that uses it.

Local saves
The browser controls local storage. Saved programs may be unavailable if you
move the folder, change browsers, use private browsing or clear browser data.
Use the export button to keep a separate .c file. Nothing syncs to the hosted
site or to another copy of the app.

This edition is independent of the original TypeScript project. Edits here
apply directly to this folder. No other download is needed.
