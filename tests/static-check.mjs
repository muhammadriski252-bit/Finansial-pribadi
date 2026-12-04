import fs from "node:fs";
import assert from "node:assert/strict";

const html = fs.readFileSync("index.html", "utf8");
const scripts = [...html.matchAll(/<script([^>]*)>([\\s\\S]*?)<\\/script>/gi)];
assert.ok(scripts.length >= 2, "Expected application scripts in index.html");

for (let i = 0; i < scripts.length; i++) {
  const isModule = /type=["']module["']/i.test(scripts[i][1]);
  const ext = isModule ? "mjs" : "js";
  const file = `/tmp/finansial-script-${i}.${ext}`;
  fs.writeFileSync(file, scripts[i][2]);
  console.log(`Syntax check: script ${i + 1} (${ext})`);
  // Syntax validation is performed by the workflow shell with node --check.
}

const required = [
  ['Existing local data key', /finansial-pribadi-v2/],
  ['Firebase Realtime Database', /getDatabase\\(app\\)/],
  ['Google sign-in', /GoogleAuthProvider/],
  ['Realtime Firebase listener', /onValue\\(/],
  ['Telegram integration', /Telegram/],
  ['JSON backup', /Unduh cadangan JSON/],
  ['JSON restore', /Pulihkan cadangan JSON/],
  ['Monthly category accumulation', /Akumulasi data total per kategori/],
  ['Pocket balance report', /Saldo seluruh pocket/],
  ['Transfers excluded from expense totals', /else if\\(t\\.type===["']out["']\\)E\\[d\\]/],
  ['Transfers excluded from annual expense totals', /else if\\(t\\.type===["']out["']\\)yOut\\[m\\]/]
];
for (const [label, pattern] of required) {
  assert.match(html, pattern, label);
  console.log(`PASS: ${label}`);
}
console.log("All static safeguards passed.");
