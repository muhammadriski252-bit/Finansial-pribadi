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
  ["Transfers excluded from annual expense totals", /else if\(t\.type==="out"\)yOut\[m\]/],
  ["Savings deposit and withdrawal transaction types", /data-t="sv_in"[\s\S]*data-t="sv_out"/],
  ["Savings movements linked to a target", /savingsId:special\?f\.savings\.value/],
  ["Savings deposits reduce the source account", /t\.type==="sv_in"&&t\.acc===id\)b-=t\.amount/],
  ["Savings withdrawals increase the destination account", /t\.type==="sv_out"&&t\.acc===id\)b\+=t\.amount/],
  ["Savings balance includes linked movements", /const savBalance=x=>x\.current\+S\.tx\.filter/],
  ["Savings movements excluded from expense category report", /!\["tf","sv_in","sv_out"\]\.includes\(t\.type\)/],
  ["Firebase preserves savings movement types", /ty==="sv_in"\?"sv_in":ty==="sv_out"\?"sv_out"/],
  ["Backup restore preserves the linked savings target", /savingsId:\(type==="sv_in"\|\|type==="sv_out"\)\?String\(t\.savingsId\?\?t\.savings_id\?\?""\):""/],
  ["CSV exports the savings target", /"Target tabungan"/],
  ["Savings target cannot be deleted while referenced", /Target ini masih dipakai transaksi setoran\/penarikan/]
];
for (const [label, pattern] of required) {
  assert.match(html, pattern, label);
  console.log(`PASS: ${label}`);
}
console.log("All static safeguards passed.");
