import fs from "node:fs";
import assert from "node:assert/strict";

const html=fs.readFileSync("index.html","utf8");
const start=html.indexOf("const isLegacySave=");
const end=html.indexOf("// kategori dari Setup",start);
assert.ok(start>=0&&end>start,"Savings calculation helpers must exist in the app");
const modelSource=html.slice(start,end);
const sum=(list,fn=x=>x)=>list.reduce((n,x)=>n+fn(x),0);
const build=new Function("S","sum",modelSource+";return {bal,savedOf,savingNet,isSave,isExp,totalSav};");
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
