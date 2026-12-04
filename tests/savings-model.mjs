import fs from "node:fs";
import assert from "node:assert/strict";

const html = fs.readFileSync("index.html", "utf8");
const balMatch = html.match(/function bal\(id\)\{[\s\S]*?\n\}/);
const savingsMatch = html.match(/const savBalance=([^;]+);/);
assert.ok(balMatch, "Application balance function must exist");
assert.ok(savingsMatch, "Application savings balance function must exist");

function modelFor(state) {
  return new Function("S", `${balMatch[0]}\nconst savBalance=${savingsMatch[1]};\nreturn {bal,savBalance};`)(state);
}

const state = {
  accounts: [
    { id: "cash", name: "Tunai", opening: 1_000_000 },
    { id: "bank", name: "Bank", opening: 0 }
  ],
  savings: [{ id: "emergency", name: "Dana Darurat", current: 200_000 }],
  tx: []
};
let { bal, savBalance } = modelFor(state);
const netWorth = () => state.accounts.reduce((n, a) => n + bal(a.id), 0)
  + state.savings.reduce((n, x) => n + savBalance(x), 0);

const before = netWorth();
state.tx.push({ id: "deposit", type: "sv_in", acc: "cash", savingsId: "emergency", amount: 500_000 });
assert.equal(bal("cash"), 500_000, "Deposit reduces the source account");
assert.equal(savBalance(state.savings[0]), 700_000, "Deposit increases linked savings");
assert.equal(netWorth(), before, "Deposit does not change net worth");

state.tx.push({ id: "withdrawal", type: "sv_out", acc: "cash", savingsId: "emergency", amount: 100_000 });
assert.equal(bal("cash"), 600_000, "Withdrawal increases the destination account");
assert.equal(savBalance(state.savings[0]), 600_000, "Withdrawal reduces linked savings");
assert.equal(netWorth(), before, "Withdrawal does not change net worth");
assert.equal(state.tx.filter(t => t.type === "out").reduce((n, t) => n + t.amount, 0), 0,
  "Savings movements are not ordinary expenses");

state.tx.find(t => t.id === "deposit").amount = 400_000;
assert.equal(bal("cash"), 700_000, "Editing a deposit recalculates account balance once");
assert.equal(savBalance(state.savings[0]), 500_000, "Editing a deposit recalculates savings once");
assert.equal(netWorth(), before, "Editing a deposit preserves net worth");

state.tx.find(t => t.id === "withdrawal").amount = 50_000;
assert.equal(bal("cash"), 650_000, "Editing a withdrawal recalculates account balance once");
assert.equal(savBalance(state.savings[0]), 550_000, "Editing a withdrawal recalculates savings once");
assert.equal(netWorth(), before, "Editing a withdrawal preserves net worth");
state.tx.find(t => t.id === "withdrawal").amount = 100_000;

state.tx = state.tx.filter(t => t.id !== "deposit");
assert.equal(bal("cash"), 1_100_000, "Deleting a deposit reverses its account effect");
assert.equal(savBalance(state.savings[0]), 100_000, "Deleting a deposit reverses its savings effect");
assert.equal(netWorth(), before, "Deleting a deposit preserves net worth");

state.tx.push({ id: "transfer", type: "tf", acc: "cash", to: "bank", amount: 50_000 });
assert.equal(bal("cash") + bal("bank"), 1_100_000, "Transfer preserves total cash across accounts");
assert.equal(netWorth(), before, "Transfer does not change net worth");

console.log("PASS: savings movement accounting, edit/delete, and transfer invariants");
