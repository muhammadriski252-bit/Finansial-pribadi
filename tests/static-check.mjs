import fs from "node:fs";
import assert from "node:assert/strict";

const html = fs.readFileSync("index.html", "utf8");
const scripts = [...html.matchAll(/<script([^>]*)>([\s\S]*?)<\/script>/gi)];
assert.ok(scripts.length >= 2, "Expected application scripts in index.html");

const required = [
  ["Existing local data key", /finansial-pribadi-v2/],
  ["Firebase Realtime Database", /getDatabase\(app\)/],
  ["Google sign-in", /GoogleAuthProvider/],
  ["Realtime Firebase listener", /onValue\(/],
  ["Telegram integration", /Telegram/],
  ["JSON backup", /Unduh cadangan JSON/],
  ["JSON restore", /Pulihkan cadangan JSON/],
  ["Monthly category accumulation", /Akumulasi data total per kategori/],
  ["Pocket balance report", /Saldo seluruh pocket/],
  ["Transfers excluded from daily expense totals", /else if\(t\.type==="out"\)E\[d\]/],
  ["Transfers excluded from annual expense totals", /else if\(t\.type==="out"\)yOut\[m\]/]
];
for (const [label, pattern] of required) {
  assert.match(html, pattern, label);
  console.log(`PASS: ${label}`);
}
console.log("All static safeguards passed.");
