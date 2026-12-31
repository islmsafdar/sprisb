import fs from "node:fs";
import path from "node:path";

const root = process.cwd();
const dist = path.join(root, "dist");
fs.rmSync(dist, { recursive: true, force: true });
fs.cpSync(path.join(root, "public"), dist, { recursive: true });
fs.cpSync(path.join(root, "server"), path.join(dist, "server"), { recursive: true });
fs.writeFileSync(path.join(dist, "_worker.js"),
  'import { handleRequest } from "./server/router.js";\n' +
  'export default { async fetch(request, env, ctx) { return handleRequest(request, env, ctx); } };\n'
);
console.log("Built dist/ (static files + _worker.js)");
