import fs from "node:fs";
import vm from "node:vm";
import assert from "node:assert/strict";

const source = fs.readFileSync("cloudflare/worker.mjs", "utf8");
const exposed = source.replace(
  /export default\s*\{[\s\S]*?\n\s*\};\s*$/,
  "globalThis.__test={bal,savBalance,totalSav,line,saldoText,sum,spent,parseTx,budgetRows,budLines,alertFor,latestTelegramTx,recentTransactions};"
);
assert.notEqual(exposed, source, "Worker exports should be isolated for helper tests");
assert.ok(source.includes('Authorization:"Bearer "+tok'), "Firebase access token is sent in the Authorization header");
assert.ok(!source.includes("?access_token="), "Firebase access token is not placed in the request URL");
assert.ok(source.includes("if(!r.ok||!data.access_token)"), "OAuth failures are surfaced instead of returning an empty token");
assert.ok(source.includes("Firebase Realtime Database gagal:"), "Firebase HTTP errors are surfaced instead of appearing as empty account data");
assert.ok(source.includes('!env.WEBHOOK_SECRET||req.headers.get("X-Telegram-Bot-Api-Secret-Token")!==env.WEBHOOK_SECRET'), "Telegram webhook rejects requests when the secret is missing or mismatched");
assert.ok(source.includes('try{up=await req.json();}catch{return new Response("bad request",{status:400});}'), "Malformed Telegram webhook JSON is rejected cleanly");



const context = { console, Intl, Date, Math, JSON, String, Number, Object, Array };
vm.createContext(context);
vm.runInContext(exposed, context);
const { bal, savBalance, totalSav, line, saldoText, sum, spent, parseTx, budgetRows, budLines, alertFor, latestTelegramTx, recentTransactions } = context.__test;

const data = {
  accs: [
    { id: "cash", name: "Tunai", opening: 1_000_000 },
    { id: "bank", name: "Bank", opening: 0 }
  ],
  savings: [{ id: "emergency", name: "Dana Darurat", current: 200_000 }],
  debts: [],
  bud: {},
  tx: [
    { id: "deposit", date: "2026-12-01", type: "sv_in", acc: "cash", savingsId: "emergency", amount: 500_000, desc: "Setor rutin" },
    { id: "withdrawal", date: "2026-12-02", type: "sv_out", acc: "bank", savingsId: "emergency", amount: 100_000, desc: "Tarik dana" },
    { id: "expense", date: "2026-12-03", type: "out", acc: "cash", cat: "Harian", amount: 25_000, desc: "Makan" },
    { id: "income", date: "2026-12-04", type: "in", acc: "bank", cat: "Gaji", amount: 2_000_000, desc: "Gaji" },
    { id: "legacy", date: "2026-12-05", type: "out", acc: "cash", cat: "Tabungan", sub: "Dana Darurat", amount: 50_000, desc: "Setor lama" }
  ]
};

assert.equal(bal(data, "cash"), 425_000, "Deposit and expense reduce source account");
assert.equal(bal(data, "bank"), 2_100_000, "Withdrawal and income increase destination account");
assert.equal(savBalance(data, data.savings[0]), 650_000, "Savings target includes linked deposits and withdrawals");
assert.equal(totalSav(data), 650_000, "Total savings uses derived balances");
assert.equal(sum(data.tx, "in"), 2_000_000, "Savings movements are not income");
assert.equal(sum(data.tx, "out"), 25_000, "Savings movements are not expenses");
assert.equal(spent(data, "2026-12").Harian, 25_000, "Expense report excludes savings movements");
assert.equal(spent(data, "2026-12").Tabungan, undefined, "Legacy savings are excluded from expense categories");
assert.equal(sum(data.tx, "out"), 25_000, "Legacy savings are excluded from expense totals");
assert.match(line(data, data.tx[4]), /Setor tabungan/, "Legacy savings entries are labeled as savings");
assert.match(line(data, data.tx[0]), /Setor tabungan/, "Deposit is labeled correctly");
assert.match(line(data, data.tx[1]), /Tarik tabungan/, "Withdrawal is labeled correctly");
assert.match(line(data,{type:"unknown",amount:12000,desc:"Data lama",cat:"Lainnya",acc:"cash"}), /Perlu pemeriksaan/, "Unknown transaction types are clearly marked for review, not mislabeled as savings withdrawals");
assert.match(saldoText(data), /Total tabungan/, "Telegram balance summary includes savings");


const undoData={tx:[{id:"old",src:"telegram",date:"2026-12-06",createdAt:100},{id:"new",src:"telegram",date:"2026-12-06",createdAt:200},{id:"web",src:"web",date:"2026-12-07",createdAt:300}]};
assert.equal(latestTelegramTx(undoData).id,"new","Telegram undo selects the most recently recorded Telegram transaction, not array insertion order");
assert.equal(latestTelegramTx({tx:[{id:"legacy-first",src:"telegram",date:"2026-12-06"},{id:"legacy-last",src:"telegram",date:"2026-12-06"}]}).id,"legacy-last","Legacy Telegram entries with equal dates retain last-inserted undo behavior");
const recentData={tx:[{id:"same-day-old",date:"2026-12-06",createdAt:100},{id:"previous-day",date:"2026-12-05",createdAt:300},{id:"same-day-new",date:"2026-12-06",createdAt:500}]};
assert.deepEqual(Array.from(recentTransactions(recentData,3),t=>t.id),["same-day-new","previous-day","same-day-old"],"Recent transaction list sorts by actual creation time, including same-day entries");
const helpAt=source.indexOf('if(first==="/start"||first==="/bantuan"||first==="/help")');
const loadAt=source.indexOf("const d=await load(env)",helpAt);
assert.ok(helpAt>=0&&loadAt>helpAt,"Telegram help is answered before connecting to Firebase");


const accounts = [{ id: "cash", name: "Tunai", opening: 0 }];
assert.equal(parseTx("keluar 25rb makan siang", accounts).cat, "Harian", "Telegram food entries use the app Harian category");
assert.equal(parseTx("keluar 80rb listrik", accounts).cat, "Tagihan", "Telegram bill entries use the app Tagihan category");
assert.equal(parseTx("masuk 5jt gaji", accounts).cat, "Gaji Pokok", "Telegram salary entries use the app Gaji Pokok category");
assert.equal(parseTx("masuk 2jt jasa freelance", accounts).cat, "Freelance", "Telegram freelance entries use the app Freelance category");
const overflowAmount="9".repeat(400);
assert.ok(parseTx("keluar "+overflowAmount+" makan",accounts).err,"Telegram expense parser rejects amounts that overflow JavaScript numbers");
assert.ok(parseTx("masuk "+overflowAmount+" gaji",accounts).err,"Telegram income parser rejects amounts that overflow JavaScript numbers");
const transferAccounts = [
  { id: "cash", name: "Tunai", opening: 500_000 },
  { id: "bank", name: "BCA", opening: 100_000 }
];
const parsedTransfer = parseTx("transfer 50rb dari @Tunai ke @BCA biaya sekolah", transferAccounts);
assert.equal(parsedTransfer.type, "tf", "Telegram transfer uses the app transfer type");
assert.equal(parsedTransfer.acc, "cash", "Telegram transfer debits the source pocket");
assert.equal(parsedTransfer.to, "bank", "Telegram transfer credits the destination pocket");
assert.equal(parsedTransfer.amount, 50_000, "Telegram transfer parses amount suffixes");
assert.equal(parseTx("transfer 50rb dari @Tunai ke @Tunai", transferAccounts).err !== undefined, true, "Telegram rejects transfer to the same pocket");
const transferData = {
  accs: transferAccounts,
  tx: [{ id: "tf", type: parsedTransfer.type, acc: parsedTransfer.acc, to: parsedTransfer.to, amount: parsedTransfer.amount }]
};
assert.equal(bal(transferData, "cash"), 450_000, "Transfer reduces source pocket balance");
assert.equal(bal(transferData, "bank"), 150_000, "Transfer increases destination pocket balance");
const budgetData = {
  bud: { "Harian|Makan": 100_000 },
  tx: [{ type: "out", cat: "Harian", sub: "Makan", date: "2026-12-06", amount: 80_000 }]
};
assert.equal(budgetRows(budgetData, "2026-12")[0].actual, 80_000, "Telegram calculates actual spend for subcategory budgets");
assert.match(budLines(budgetData, "2026-12").join(" "), /Harian · Makan/, "Telegram monthly summary shows subcategory budget usage");
assert.match(alertFor(budgetData, budgetData.tx[0]), /80%/, "Telegram alerts at the same 80% subcategory threshold as the app");
const categoryBudgetData = {
  bud: { "Harian": 50_000, "Harian|Makan": 100_000 },
  tx: [{ type: "out", cat: "Harian", sub: "Makan", date: "2026-12-06", amount: 80_000 }]
};
assert.match(alertFor(categoryBudgetData, categoryBudgetData.tx[0]), /terlampaui/, "Category budget takes priority over subcategory budget, matching the app");

const categoryPriorityRows=budgetRows(categoryBudgetData,"2026-12");
assert.equal(categoryPriorityRows.length,1,"Telegram summary shows only the category budget when category-wide budget is active");
assert.equal(categoryPriorityRows[0].key,"Harian","Telegram category-wide budget suppresses retained subcategory budget rows");
const legacySavingsBudgetData={
  bud:{"Tabungan|Dana Darurat":100_000,"Harian|Makan":50_000},
  tx:[
    {type:"out",cat:"Tabungan",sub:"Dana Darurat",date:"2026-12-06",amount:80_000},
    {type:"out",cat:"Harian",sub:"Makan",date:"2026-12-06",amount:40_000}
  ]
};
assert.deepEqual(budgetRows(legacySavingsBudgetData,"2026-12").map(x=>x.key),["Harian|Makan"],"Legacy savings records are never presented as expense budget usage");
assert.doesNotMatch(budLines(legacySavingsBudgetData,"2026-12").join(" "),/Dana Darurat|Tabungan/,"Legacy savings do not trigger Telegram expense budget alerts");

assert.deepEqual(budgetRows({tx:[]},"2026-12"),[],"Legacy Firebase data without a budget object does not crash Telegram summaries");
assert.equal(alertFor({tx:[]} ,{type:"out",cat:"Harian",sub:"Makan",date:"2026-12-06",amount:100}),"","Legacy Firebase data without budget settings does not crash transaction alerts");





console.log("PASS: Telegram Worker categories match the finance app");
console.log("PASS: Telegram Worker reads savings movements without counting them as income/expense");
console.log("PASS: Telegram transfers debit and credit the same pockets as the finance app");
console.log("PASS: Telegram category and subcategory budget alerts match the finance app");
