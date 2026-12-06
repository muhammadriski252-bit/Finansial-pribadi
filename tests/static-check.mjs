import fs from "node:fs";
import assert from "node:assert/strict";
const html=fs.readFileSync("index.html","utf8");
const checks=[
  ["Dedicated deposit option",/value="sv_in">Setor tabungan/],
  ["Dedicated withdrawal option",/value="sv_out">Tarik tabungan/],
  ["Savings target is linked by ID",/savingsId:special\?target\.id/],
  ["Deposit checks source pocket balance",/Saldo pocket sumber tidak mencukupi/],
  ["Withdrawal checks savings balance",/Saldo tabungan tidak mencukupi/],
  ["Firebase retains savings movement types",/y==="sv_in"\?"sv_in":y==="sv_out"\?"sv_out"/],
  ["Goal deletion is blocked while referenced",/Target ini masih dipakai transaksi setor\/tarik/],
  ["Telegram monthly report uses net savings",/Tabungan: <b>\$\{rp\(savingNet\(mt\)\)\}<\/b>/],
  ["PWA theme uses Grand Line colors",/theme-color" content="#071522"/],
  ["Firebase data path remains unchanged",/fin\/"\+user\.uid/],
  ["Local storage key remains unchanged",/finansial-pribadi-v2/]
];
for(const [name,re] of checks){assert.match(html,re,name);console.log("PASS:",name);}
const appStart=html.indexOf('"use strict";');
assert.ok(appStart>=0,"Application script must exist");
const appEnd=html.indexOf("</script>",appStart);
assert.ok(appEnd>appStart,"Application script must close");
assert.doesNotThrow(()=>new Function(html.slice(appStart,appEnd)),"Application JavaScript must parse");
console.log("PASS: Application JavaScript syntax");
console.log("All static checks passed.");
