// One-time repair: decode source files that were committed as base64 text.
// Run from the repo root: node scripts/decode-source.js
import fs from "node:fs";
import path from "node:path";

const root = process.cwd();
const binaryExt = new Set([".png", ".webp", ".svg", ".jpg", ".jpeg", ".gif", ".ico"]);
const textExt = new Set([".html", ".css", ".js", ".txt"]);

function walk(dir) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (entry.name === ".git" || entry.name === "node_modules" || entry.name === "dist") continue;
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) walk(full);
    else if (textExt.has(path.extname(entry.name).toLowerCase())) check(full);
  }
}

let count = 0;
function check(file) {
  if (binaryExt.has(path.extname(file).toLowerCase())) return;
  const raw = fs.readFileSync(file, "utf8").trim();
  if (!/^[A-Za-z0-9+/=]+$/.test(raw) || raw.length % 4 !== 0) return;
  let bytes;
  try { bytes = Buffer.from(raw, "base64"); } catch { return; }
  const text = bytes.toString("utf8");
  // Verify round-trip and that the decoded text is real source, not binary.
  if (Buffer.from(text, "utf8").toString("base64") !== raw) return;
  if (/[\u0000-\u0008\u000e-\u001f]/.test(text)) return;
  fs.writeFileSync(file, text, "utf8");
  console.log("Decoded", path.relative(root, file));
  count++;
}

walk(root);
console.log(`Done. Decoded ${count} files.`);
