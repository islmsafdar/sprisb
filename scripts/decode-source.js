// One-time repair: decode files that were committed as base64 text.
// Run from the repo root: node scripts/decode-source.js
import fs from "node:fs";
import path from "node:path";

const root = process.cwd();
const textExt = new Set([".html", ".css", ".js", ".txt"]);
const imageExt = new Set([".png", ".webp", ".svg", ".jpg", ".jpeg", ".gif", ".ico"]);

function isImageBytes(ext, bytes) {
  const ascii = bytes.subarray(0, 16).toString("ascii");
  switch (ext) {
    case ".png": return bytes.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]));
    case ".webp": return ascii.startsWith("RIFF") && ascii.slice(8, 12) === "WEBP";
    case ".svg": return /^\s*(<svg|<\?xml|<!DOCTYPE svg)/i.test(bytes.subarray(0, 64).toString("utf8"));
    case ".jpg": case ".jpeg": return bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff;
    case ".gif": return ascii.startsWith("GIF8");
    case ".ico": return bytes[0] === 0 && bytes[1] === 0 && bytes[2] === 1 && bytes[3] === 0;
    default: return false;
  }
}

function walk(dir) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (entry.name === ".git" || entry.name === "node_modules" || entry.name === "dist") continue;
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) walk(full);
    else check(full);
  }
}

let count = 0;
function check(file) {
  const ext = path.extname(file).toLowerCase();
  if (!textExt.has(ext) && !imageExt.has(ext)) return;
  const raw = fs.readFileSync(file, "utf8").trim();
  if (!/^[A-Za-z0-9+/=]+$/.test(raw) || raw.length % 4 !== 0) return;
  const bytes = Buffer.from(raw, "base64");
  if (bytes.toString("base64") !== raw) return;

  if (imageExt.has(ext)) {
    if (!isImageBytes(ext, bytes)) return;
    fs.writeFileSync(file, bytes);
  } else {
    const text = bytes.toString("utf8");
    // Verify round-trip and that the decoded text is real source, not binary.
    if (Buffer.from(text, "utf8").toString("base64") !== raw) return;
    if (/[\u0000-\u0008\u000e-\u001f]/.test(text)) return;
    fs.writeFileSync(file, text, "utf8");
  }
  console.log("Decoded", path.relative(root, file));
  count++;
}

walk(root);
console.log(`Done. Decoded ${count} files.`);
