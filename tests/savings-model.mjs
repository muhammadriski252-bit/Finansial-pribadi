import fs from "node:fs";
import assert from "node:assert/strict";

const html=fs.readFileSync("index.html","utf8");
const start=html.indexOf("const isLegacySave=");
const end=html.indexOf("// kategori dari Setup",start);
assert.ok(start>=0&&end>start,"Savings calculation helpers must exist in the app");
const modelSource=html.slice(start,end);
const sum=(list,fn=x=>x.amount)=>list.reduce((n,x)=>n+(fn(x)||0),0);
const build=new Function("S","sum",modelSource+";return {bal,savedOf,savingNet,isSave,isInc,isExp,totalSav,debtProgress,debtPaid,paidOf,leftOf};");
const state={
  accounts:[{id:"cash",opening:1_000_000},{id:"bank",opening:0}],
  savings:[{id:"emergency",name:"Dana Darurat",current:200_000}],
  tx:[]
};
const m=build(state,sum);
const net=()=>m.bal("cash")+m.bal("bank")+m.totalSav();
const before=net();

state.tx.push({id:"deposit",type:"sv_in",acc:"cash",savingsId:"emergency",amount:500_000,cat:"Setor Tabungan"});
assert.equal(m.bal("cash"),500_000,"Deposit reduces source pocket");
assert.equal(m.savedOf(state.savings[0]),700_000,"Deposit increases linked savings");
assert.equal(net(),before,"Deposit preserves net worth");
assert.equal(m.isExp(state.tx[0]),false,"Deposit is not an expense");

state.tx.push({id:"withdrawal",type:"sv_out",acc:"bank",savingsId:"emergency",amount:100_000,cat:"Tarik Tabungan"});
assert.equal(m.bal("bank"),100_000,"Withdrawal increases destination pocket");
assert.equal(m.savedOf(state.savings[0]),600_000,"Withdrawal reduces linked savings");
assert.equal(net(),before,"Withdrawal preserves net worth");
assert.equal(m.savingNet(state.tx),400_000,"Net savings is deposit less withdrawal");
assert.equal(state.tx.filter(m.isExp).length,0,"Savings movements are excluded from expenses");

state.tx.find(t=>t.id==="deposit").amount=400_000;
assert.equal(m.bal("cash"),600_000,"Editing deposit recalculates pocket balance");
assert.equal(m.savedOf(state.savings[0]),500_000,"Editing deposit recalculates goal balance");
assert.equal(net(),before,"Editing deposit preserves net worth");

state.tx.push({id:"legacy",type:"out",cat:"Tabungan",sub:"Dana Darurat",acc:"cash",amount:50_000});
assert.equal(m.savedOf(state.savings[0]),550_000,"Legacy savings transactions remain included");
assert.equal(m.isExp(state.tx.at(-1)),false,"Legacy savings are not expenses");

console.log("PASS: linked savings deposit, withdrawal, edits, net worth, and legacy compatibility");
const cashBeforeTransfer=m.bal("cash"),bankBeforeTransfer=m.bal("bank"),worthBeforeTransfer=net();
state.tx.push({id:"transfer",type:"tf",acc:"cash",to:"bank",amount:75_000});
assert.equal(m.bal("cash"),cashBeforeTransfer-75_000,"Transfer debits its source pocket");
assert.equal(m.bal("bank"),bankBeforeTransfer+75_000,"Transfer credits its destination pocket");
assert.equal(m.bal("cash")+m.bal("bank"),cashBeforeTransfer+bankBeforeTransfer,"Transfer preserves total pocket cash");
assert.equal(net(),worthBeforeTransfer,"Transfer preserves net worth");
assert.equal(m.isExp(state.tx.at(-1)),false,"Transfer is not counted as an expense");
console.log("PASS: transfer debits source, credits destination, and preserves total cash and net worth");
const beforeUnknownCash=m.bal("cash"),beforeUnknownSavings=m.totalSav(),beforeUnknownNet=net();
state.tx.push({id:"unknown",type:"unknown",sourceType:"mystery_type",acc:"cash",amount:123_000,cat:"Data lama"});
assert.equal(m.bal("cash"),beforeUnknownCash,"Unknown transaction type must not change pocket balance");
assert.equal(m.totalSav(),beforeUnknownSavings,"Unknown transaction type must not change savings");
assert.equal(net(),beforeUnknownNet,"Unknown transaction type must not change net worth");
assert.equal(m.isExp(state.tx.at(-1)),false,"Unknown transaction type must not count as expense");
assert.equal(m.isInc(state.tx.at(-1)),false,"Unknown transaction type must not count as income");
console.log("PASS: unknown transaction types are excluded from financial totals until reviewed");

const normStart=html.indexOf("const DEF_CATS=");
const normEnd=html.indexOf("function load(){",normStart);
assert.ok(normStart>=0&&normEnd>normStart,"Data normalization helpers must exist");
const normalize=new Function("uid",html.slice(normStart,normEnd)+";return {norm,DEF_SAVINGS};")(()=> "generated-id");
const legacy=normalize.norm({accounts:[{id:"old-cash",name:"Kas",opening:250000}],tx:[{id:"old-tx",type:"out",cat:"Harian",amount:25000}],debts:[{id:"loan",name:"KPR",remaining:900000}],budgets:{"Harian":100000}});
assert.equal(legacy.accounts[0].id,"old-cash","Legacy account is retained");
assert.equal(legacy.tx[0].id,"old-tx","Legacy transaction is retained");
assert.equal(legacy.debts[0].id,"loan","Legacy debt is retained");
assert.equal(legacy.savings.length,4,"Missing savings list receives the four default goals");
assert.equal(legacy.budgets.Harian,100000,"Legacy category budget is retained");
const malformed=normalize.norm({accounts:null,tx:"broken",savings:null,debts:{bad:true},budgets:[],setup:null,tg:"broken"});
assert.equal(malformed.accounts.length,11,"Invalid account list falls back to standard pockets");
assert.deepEqual(malformed.tx,[],"Invalid transaction container is safely normalized");
assert.deepEqual(malformed.savings,[],"Explicit empty or invalid savings data is not replaced with new goals");
assert.deepEqual(malformed.debts,[],"Invalid debt container is safely normalized");
assert.deepEqual(malformed.budgets,{},"Invalid budgets are safely normalized");
assert.deepEqual(normalize.norm(null).tx,[],"Null database snapshot is safely normalized");
console.log("PASS: legacy migration and malformed database data normalization");


const debtState={accounts:[],savings:[],tx:[{type:"out",cat:"Hutang",sub:"KPR",amount:1200000}],debts:[]};
const debtModel=build(debtState,sum);
assert.equal(debtModel.debtProgress({name:"KPR",remaining:1000000}),100,"Debt progress must cap at 100 percent when payments exceed original debt");
assert.equal(debtModel.debtProgress({name:"KPR",remaining:0}),0,"Debt with zero original balance must not show an infinite progress value");
console.log("PASS: debt progress is capped and handles zero-value debt");
const repaymentState={accounts:[],savings:[],tx:[
 {id:"p1",type:"out",cat:"Hutang",sub:"KPR",amount:300_000},
 {id:"p2",type:"out",cat:"Hutang",sub:"KPR",amount:100_000},
 {id:"other",type:"out",cat:"Hutang",sub:"Pinjaman Lainnya",amount:900_000}
]};
const repayment=build(repaymentState,sum),kpr={name:"KPR",remaining:1_000_000};
assert.equal(repayment.debtPaid(kpr),400_000,"Debt paid total includes only matching debt payments");
assert.equal(repayment.debtPaid(kpr,repaymentState.tx,repaymentState.tx[0]),100_000,"Editing excludes the previous version of the payment");
assert.equal(repayment.leftOf(kpr),600_000,"Outstanding debt reflects recorded payments");
repaymentState.tx[0].amount=250_000;
assert.equal(repayment.leftOf(kpr),650_000,"Editing a payment recalculates remaining debt");
repaymentState.tx=repaymentState.tx.filter(t=>t.id!=="p2");
assert.equal(repayment.leftOf(kpr),750_000,"Deleting a payment restores the outstanding debt");
console.log("PASS: debt repayment edits and deletions recalculate outstanding balances");
