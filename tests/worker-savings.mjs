import fs from "node:fs";
import vm from "node:vm";
import assert from "node:assert/strict";

const source = fs.readFileSync("cloudflare/worker.mjs", "utf8");
const exposed = source.replace(
  /export default\s*\{[\s\S]*?\n\s*\};\s*$/,
  "globalThis.__test={bal,savBalance,totalSav,line,saldoText,sum,spent,parseTx};"
);
assert.notEqual(exposed, source, "Worker exports should be isolated for helper tests");

const context = { console, Intl, Date, Math, JSON, String, Number, Object, Array };
vm.createContext(context);
vm.runInContext(exposed, context);
const { bal, savBalance, totalSav, line, saldoText, sum, spent, parseTx } = context.__test;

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
assert.match(saldoText(data), /Total tabungan/, "Telegram balance summary includes savings");


const accounts = [{ id: "cash", name: "Tunai", opening: 0 }];
assert.equal(parseTx("keluar 25rb makan siang", accounts).cat, "Harian", "Telegram food entries use the app Harian category");
assert.equal(parseTx("keluar 80rb listrik", accounts).cat, "Tagihan", "Telegram bill entries use the app Tagihan category");
assert.equal(parseTx("masuk 5jt gaji", accounts).cat, "Gaji Pokok", "Telegram salary entries use the app Gaji Pokok category");
assert.equal(parseTx("masuk 2jt jasa freelance", accounts).cat, "Freelance", "Telegram freelance entries use the app Freelance category");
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


console.log("PASS: Telegram Worker categories match the finance app");
console.log("PASS: Telegram Worker reads savings movements without counting them as income/expense");
console.log("PASS: Telegram transfers debit and credit the same pockets as the finance app");
