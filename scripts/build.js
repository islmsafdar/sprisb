import fs from "node:fs";
import path from "node:path";
import { build } from "esbuild";

const root = process.cwd();
const dist = path.join(root, "dist");
fs.rmSync(dist, { recursive: true, force: true });
fs.cpSync(path.join(root, "public"), dist, { recursive: true });

// Bundle the Worker into a single file so server modules are never served as static assets.
await build({
  stdin: {
    contents:
      'import { handleRequest } from "./server/router.js";\n' +
      'export default { async fetch(request, env, ctx) { return handleRequest(request, env, ctx); } };\n',
    resolveDir: root,
    sourcefile: "_worker.js",
    loader: "js",
  },
  bundle: true,
  format: "esm",
  platform: "browser",
  target: "es2022",
  outfile: path.join(dist, "_worker.js"),
});
fs.writeFileSync(path.join(dist, ".assetsignore"), "_worker.js\n");

console.log("Built dist/ (static files + bundled _worker.js)");
