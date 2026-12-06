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
const legacy=normalize.norm({accounts:[{id:"old-cash",name:"Kas",opening:"250000"}],tx:[{id:"old-tx",type:"out",cat:"Harian",amount:"25000"}],debts:[{id:"loan",name:"KPR",remaining:"900000"}],budgets:{"Harian":"100000"}});
assert.equal(legacy.accounts[0].id,"old-cash","Legacy account is retained");
assert.equal(legacy.tx[0].id,"old-tx","Legacy transaction is retained");
assert.equal(legacy.debts[0].id,"loan","Legacy debt is retained");
assert.equal(legacy.savings.length,4,"Missing savings list receives the four default goals");
assert.equal(legacy.budgets.Harian,100000,"Legacy category budget is retained");
assert.equal(legacy.accounts[0].opening,250000,"Legacy string opening balance is converted to a number");
assert.equal(legacy.tx[0].amount,25000,"Legacy string transaction amount is converted to a number");
const legacySavings=normalize.norm({accounts:[],tx:[],savings:[{id:"old-save",name:"Darurat",target:"500000",current:"120000"}]});
assert.equal(legacySavings.savings[0].target,500000,"Legacy string savings target is converted to a number");
assert.equal(legacySavings.savings[0].current,120000,"Legacy string savings balance is converted to a number");
const malformedNumbers=normalize.norm({accounts:[{id:"bad-cash",name:"Kas",opening:"bukan angka"}],tx:[{id:"bad-tx",type:"out",amount:"rusak"}],savings:[{id:"bad-save",name:"Dana",target:"x",current:"y"}],debts:[{id:"bad-debt",name:"Utang",remaining:"z"}],budgets:{Harian:"abc"}});
assert.equal(malformedNumbers.accounts[0].opening,0,"Malformed account opening safely becomes zero");
assert.equal(malformedNumbers.tx[0].amount,0,"Malformed transaction amount safely becomes zero");
assert.equal(malformedNumbers.savings[0].target,0,"Malformed savings target safely becomes zero");
assert.equal(malformedNumbers.savings[0].current,0,"Malformed savings balance safely becomes zero");
assert.equal(malformedNumbers.debts[0].remaining,0,"Malformed debt balance safely becomes zero");
assert.equal(malformedNumbers.budgets.Harian,0,"Malformed budget safely becomes zero");
assert.equal(legacy.debts[0].remaining,900000,"Legacy string debt balance is converted to a number");
assert.equal(legacy.budgets.Harian,100000,"Legacy string budget is converted to a number");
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

const lifecycleState={
 accounts:[{id:"p1",opening:800_000},{id:"p2",opening:200_000}],
 savings:[{id:"goal",name:"Rumah",current:100_000}],
 tx:[]
};
const lifecycle=build(lifecycleState,sum);
const initialCash=lifecycle.bal("p1")+lifecycle.bal("p2");
const initialWorth=initialCash+lifecycle.totalSav();
lifecycleState.tx.push({id:"income",type:"in",acc:"p1",amount:300_000});
assert.equal(lifecycle.bal("p1"),1_100_000,"Income increases the selected pocket");
lifecycleState.tx.find(t=>t.id==="income").amount=250_000;
assert.equal(lifecycle.bal("p1"),1_050_000,"Editing income recalculates pocket balance");
lifecycleState.tx=lifecycleState.tx.filter(t=>t.id!=="income");
assert.equal(lifecycle.bal("p1"),800_000,"Deleting income restores the opening balance");
lifecycleState.tx.push({id:"expense",type:"out",acc:"p2",amount:50_000});
assert.equal(lifecycle.bal("p2"),150_000,"Expense decreases the selected pocket");
lifecycleState.tx.find(t=>t.id==="expense").amount=25_000;
assert.equal(lifecycle.bal("p2"),175_000,"Editing expense recalculates pocket balance");
lifecycleState.tx=lifecycleState.tx.filter(t=>t.id!=="expense");
assert.equal(lifecycle.bal("p2"),200_000,"Deleting expense restores the previous balance");
lifecycleState.tx.push({id:"transfer",type:"tf",acc:"p1",to:"p2",amount:100_000});
assert.equal(lifecycle.bal("p1"),700_000,"Transfer debits source");
assert.equal(lifecycle.bal("p2"),300_000,"Transfer credits destination");
lifecycleState.tx.find(t=>t.id==="transfer").amount=40_000;
assert.equal(lifecycle.bal("p1"),760_000,"Editing transfer restores source debit difference");
assert.equal(lifecycle.bal("p2"),240_000,"Editing transfer restores destination credit difference");
lifecycleState.tx=lifecycleState.tx.filter(t=>t.id!=="transfer");
assert.equal(lifecycle.bal("p1"),800_000,"Deleting transfer restores source pocket");
assert.equal(lifecycle.bal("p2"),200_000,"Deleting transfer restores destination pocket");
lifecycleState.tx.push({id:"deposit",type:"sv_in",acc:"p1",savingsId:"goal",amount:200_000});
assert.equal(lifecycle.bal("p1"),600_000,"Savings deposit debits source pocket");
assert.equal(lifecycle.savedOf(lifecycleState.savings[0]),300_000,"Savings deposit credits target balance");
lifecycleState.tx.find(t=>t.id==="deposit").amount=150_000;
assert.equal(lifecycle.bal("p1"),650_000,"Editing deposit recalculates source pocket");
assert.equal(lifecycle.savedOf(lifecycleState.savings[0]),250_000,"Editing deposit recalculates target balance");
lifecycleState.tx=lifecycleState.tx.filter(t=>t.id!=="deposit");
assert.equal(lifecycle.bal("p1"),800_000,"Deleting deposit restores source pocket");
assert.equal(lifecycle.savedOf(lifecycleState.savings[0]),100_000,"Deleting deposit restores target balance");
lifecycleState.tx.push({id:"withdraw",type:"sv_out",acc:"p2",savingsId:"goal",amount:60_000});
assert.equal(lifecycle.bal("p2"),260_000,"Savings withdrawal credits destination pocket");
assert.equal(lifecycle.savedOf(lifecycleState.savings[0]),40_000,"Savings withdrawal debits target balance");
lifecycleState.tx.find(t=>t.id==="withdraw").amount=20_000;
assert.equal(lifecycle.bal("p2"),220_000,"Editing withdrawal recalculates destination pocket");
assert.equal(lifecycle.savedOf(lifecycleState.savings[0]),80_000,"Editing withdrawal recalculates target balance");
lifecycleState.tx=lifecycleState.tx.filter(t=>t.id!=="withdraw");
assert.equal(lifecycle.bal("p2"),200_000,"Deleting withdrawal restores destination pocket");
assert.equal(lifecycle.savedOf(lifecycleState.savings[0]),100_000,"Deleting withdrawal restores target balance");
assert.equal(lifecycle.bal("p1")+lifecycle.bal("p2")+lifecycle.totalSav(),initialWorth,"All tested transaction lifecycles preserve net worth when appropriate");
assert.equal(initialCash,1_000_000,"Opening balances aggregate correctly");
console.log("PASS: opening balances and income, expense, transfer, deposit, withdrawal edit/delete lifecycle");

const accountAudit={accounts:[{id:"stable-id",name:"Tunai",opening:400_000}],savings:[],tx:[]};
const accountModel=build(accountAudit,sum);
assert.equal(accountModel.bal("stable-id"),400_000,"Pocket starts with its opening balance");
accountAudit.accounts[0].opening=650_000;
assert.equal(accountModel.bal("stable-id"),650_000,"Editing opening balance changes pocket balance by the opening-balance difference");
accountAudit.accounts[0].name="Kas Utama";
assert.equal(accountModel.bal("stable-id"),650_000,"Renaming a pocket preserves its balance because transactions reference stable IDs");
accountAudit.tx.push({id:"old-entry",type:"out",acc:"stable-id",amount:50_000});
assert.equal(accountModel.bal("stable-id"),600_000,"Existing transactions remain attached after pocket rename");
console.log("PASS: pocket opening-balance edits and renames preserve transaction linkage");

const budgetStart=html.indexOf("const budgetOf=");
const budgetEnd=html.indexOf("const sorted=",budgetStart);
assert.ok(budgetStart>=0&&budgetEnd>budgetStart,"Budget calculation helpers must exist");
const budgetState={budgets:{"Harian|Makan":100_000,"Harian|Transportasi":50_000},tx:[]};
const budgetHelpers=new Function("S","sum","isExp","subsOf",html.slice(budgetStart,budgetEnd)+";return {budgetOf,budgetSpent};");
const budgetModel=budgetHelpers(budgetState,sum,t=>t.type==="out",()=>["Makan","Transportasi"]);
budgetState.tx=[
 {type:"out",cat:"Harian",sub:"Makan",amount:90_000},
 {type:"out",cat:"Harian",sub:"Transportasi",amount:80_000},
 {type:"out",cat:"Harian",sub:"Lain-lain",amount:100_000}
];
assert.equal(budgetModel.budgetOf("Harian"),150_000,"Subcategory limits sum when no category limit exists");
assert.equal(budgetModel.budgetSpent("Harian"),170_000,"Budget usage includes only spending in subcategories that have limits");
budgetState.budgets.Harian=200_000;
assert.equal(budgetModel.budgetSpent("Harian"),270_000,"A category-wide limit takes priority and tracks all category spending");
console.log("PASS: monthly budget usage respects subcategory limits and category-wide priority");

const reconciliationState={
 accounts:[{id:"cash",opening:2_000_000},{id:"bank",opening:500_000}],
 savings:[{id:"goal",name:"Dana Darurat",current:300_000}],
 debts:[{id:"loan",name:"KPR",remaining:1_000_000}],
 tx:[]
};
const reconciliation=build(reconciliationState,sum);
const debtTotal=()=>sum(reconciliationState.debts,d=>reconciliation.leftOf(d));
const netWorth=()=>reconciliation.bal("cash")+reconciliation.bal("bank")+reconciliation.totalSav()-debtTotal();
const debtWorthStart=netWorth();
reconciliationState.tx.push({id:"repay",type:"out",cat:"Hutang",sub:"KPR",acc:"cash",amount:125_000});
assert.equal(reconciliation.bal("cash"),1_875_000,"Debt repayment decreases cash once");
assert.equal(debtTotal(),875_000,"Debt repayment decreases outstanding debt by the same amount");
assert.equal(netWorth(),debtWorthStart,"Debt repayment alone does not create a second net-worth loss");
assert.equal(reconciliation.isExp(reconciliationState.tx[0]),true,"Debt repayment remains visible as an expense in cash-flow reporting");
reconciliationState.tx[0].amount=75_000;
assert.equal(reconciliation.bal("cash"),1_925_000,"Editing debt repayment restores the changed cash amount");
assert.equal(debtTotal(),925_000,"Editing debt repayment recalculates outstanding debt");
assert.equal(netWorth(),debtWorthStart,"Editing debt repayment preserves net worth");
reconciliationState.tx=[];
assert.equal(debtTotal(),1_000_000,"Deleting debt repayment restores original outstanding debt");
assert.equal(netWorth(),debtWorthStart,"Deleting debt repayment restores cash and debt consistently");
console.log("PASS: debt repayment cash-flow, outstanding balance, edit/delete, and net-worth reconciliation");

const reportState={
 accounts:[{id:"cash",opening:1_000_000},{id:"bank",opening:500_000}],
 savings:[{id:"goal",name:"Dana Darurat",current:200_000}],
 debts:[{id:"loan",name:"KPR",remaining:800_000}],
 tx:[
  {id:"income",type:"in",date:"2026-12-01",acc:"cash",amount:1_000_000},
  {id:"expense",type:"out",date:"2026-12-02",acc:"cash",cat:"Harian",amount:200_000},
  {id:"repayment",type:"out",date:"2026-12-03",acc:"cash",cat:"Hutang",sub:"KPR",amount:100_000},
  {id:"deposit",type:"sv_in",date:"2026-12-04",acc:"cash",savingsId:"goal",amount:300_000},
  {id:"withdrawal",type:"sv_out",date:"2026-12-05",acc:"bank",savingsId:"goal",amount:50_000},
  {id:"transfer",type:"tf",date:"2026-12-06",acc:"cash",to:"bank",amount:70_000}
 ]
};
const report=build(reportState,sum);
const month=reportState.tx;
const monthIncome=sum(month.filter(report.isInc));
const monthExpense=sum(month.filter(report.isExp));
const monthSaving=report.savingNet(month);
const transferVolume=sum(month.filter(t=>t.type==="tf"));
assert.equal(monthIncome,1_000_000,"Monthly and annual income total includes income only");
assert.equal(monthExpense,300_000,"Monthly and annual expense total includes ordinary and debt expenses only");
assert.equal(monthSaving,250_000,"Monthly and annual savings total is deposits less withdrawals");
assert.equal(transferVolume,70_000,"Annual transfer volume is displayed separately");
assert.equal(monthIncome-monthExpense-monthSaving,450_000,"Cash-flow remainder excludes transfer volume");
assert.equal(report.bal("cash"),1_330_000,"Cash pocket reflects income, expenses, debt payment, deposit and transfer");
assert.equal(report.bal("bank"),620_000,"Destination pocket reflects transfer and withdrawal");
assert.equal(report.savedOf(reportState.savings[0]),450_000,"Savings report reflects base balance and net movements");
assert.equal(report.leftOf(reportState.debts[0]),700_000,"Debt report reflects recorded repayment");
console.log("PASS: monthly/yearly report totals reconcile income, expenses, savings, transfers, pocket balances, and debt");

const parseStart=html.indexOf("function parseAmt(s){");
const parseEnd=html.indexOf("\nlet toastT;",parseStart);
assert.ok(parseStart>=0&&parseEnd>parseStart,"Transaction amount parser must exist");
const parseAmount=new Function(html.slice(parseStart,parseEnd)+";return parseAmt;")();
assert.equal(parseAmount("25.000"),25_000,"Indonesian thousands separators parse correctly");
assert.equal(parseAmount("Rp 25.000"),25_000,"Rupiah-prefixed amount parses correctly");
assert.equal(parseAmount("25rb"),25_000,"Ribu shorthand parses correctly");
assert.equal(parseAmount("1,5jt"),1_500_000,"Decimal juta shorthand parses correctly");
assert.equal(parseAmount("2 juta"),2_000_000,"Juta word shorthand parses correctly");
assert.equal(parseAmount("-5rb"),-5_000,"Negative amount is parsed for later validation");
assert.equal(Number.isNaN(parseAmount("angka")),true,"Invalid amount text is rejected");
assert.equal(Number.isNaN(parseAmount("")),true,"Empty amount is rejected");
console.log("PASS: Indonesian rupiah amount formats and shorthand parsing");

const worthState={
 accounts:[{id:"cash",opening:1_000_000},{id:"bank",opening:500_000}],
 savings:[{id:"goal",name:"Dana Darurat",current:250_000}],
 debts:[{id:"loan",name:"KPR",remaining:600_000}],
 tx:[]
};
const worthModel=build(worthState,sum);
const worth=()=>worthModel.bal("cash")+worthModel.bal("bank")+worthModel.totalSav()-sum(worthState.debts,d=>worthModel.leftOf(d));
const startWorth=worth();
worthState.tx.push({id:"income",type:"in",acc:"cash",amount:200_000});
assert.equal(worth(),startWorth+200_000,"Income increases net worth by the received amount");
worthState.tx.push({id:"expense",type:"out",cat:"Harian",acc:"cash",amount:75_000});
assert.equal(worth(),startWorth+125_000,"Ordinary expenses reduce net worth exactly once");
worthState.tx.push({id:"move",type:"tf",acc:"cash",to:"bank",amount:50_000});
assert.equal(worth(),startWorth+125_000,"Transfers between pockets do not change net worth");
worthState.tx.push({id:"save",type:"sv_in",acc:"cash",savingsId:"goal",amount:80_000});
assert.equal(worth(),startWorth+125_000,"Moving money into savings does not change net worth");
worthState.tx.push({id:"debt",type:"out",cat:"Hutang",sub:"KPR",acc:"cash",amount:100_000});
assert.equal(worth(),startWorth+125_000,"Debt repayment reduces cash and debt together");
worthState.tx.push({id:"unknown",type:"unknown",sourceType:"legacy_unknown",acc:"cash",amount:900_000});
assert.equal(worth(),startWorth+125_000,"Unreviewed transactions cannot silently alter net worth");
console.log("PASS: net-worth movement across income, expenses, transfers, savings, debt, and unknown records");

const periodState=[
 {type:"in",date:"2026-01-02",amount:100},
 {type:"out",date:"2026-01-03",amount:30},
 {type:"in",date:"2026-02-02",amount:200},
 {type:"out",date:"2026-12-30",amount:70},
 {type:"tf",date:"2026-02-03",amount:40},
 {type:"sv_in",date:"2026-12-04",amount:20}
];
const periodTotals=ym=>periodState.filter(t=>t.date.startsWith(ym));
assert.equal(sum(periodTotals("2026-01").filter(t=>t.type==="in")),100,"January report only includes January income");
assert.equal(sum(periodTotals("2026-02").filter(t=>t.type==="in")),200,"February report only includes February income");
assert.equal(sum(periodTotals("2026").filter(t=>t.type==="out")),100,"Annual expense source includes recorded expenses only");
assert.equal(sum(periodTotals("2026").filter(t=>t.type==="tf")),40,"Annual transfer volume remains separate");
assert.equal(sum(periodTotals("2026").filter(t=>t.type==="sv_in")),20,"Annual savings movements remain separate from expenses");
console.log("PASS: month and year period filters separate income, expenses, transfers, and savings");


const annualStart=html.indexOf("const months=l=>",html.indexOf("function vAkum"));
const annualEnd=html.indexOf("const monthsNet=",annualStart);
assert.ok(annualStart>=0&&annualEnd>annualStart,"Annual report month aggregation must exist");
const aggregateMonths=new Function("MN",html.slice(annualStart,annualEnd)+";return months;")([]);
const annualRows=[
 {date:"2026-01-02",amount:100,type:"in"},
 {date:"2026-01-20",amount:40,type:"out"},
 {date:"2026-06-12",amount:300,type:"in"},
 {date:"2026-12-30",amount:70,type:"out"},
 {date:"2025-12-30",amount:999,type:"in"}
];
const annualIncome=aggregateMonths(annualRows.filter(x=>x.type==="in"&&x.date.startsWith("2026")));
const annualExpense=aggregateMonths(annualRows.filter(x=>x.type==="out"&&x.date.startsWith("2026")));
assert.equal(annualIncome.length,12,"Annual report always has twelve month columns");
assert.equal(annualIncome[0],100,"January income is assigned to January");
assert.equal(annualIncome[5],300,"June income is assigned to June");
assert.equal(annualIncome.reduce((a,b)=>a+b,0),400,"Annual income total equals the sum of its monthly columns");
assert.equal(annualExpense[0],40,"January expense is assigned to January");
assert.equal(annualExpense[11],70,"December expense is assigned to December");
assert.equal(annualExpense.reduce((a,b)=>a+b,0),110,"Annual expense total equals the sum of its monthly columns");
console.log("PASS: annual report month columns reconcile to yearly totals and exclude other years");


const alertStart=html.indexOf("function budgetAlert(t){");
const alertEnd=html.indexOf("function afterAdd(t){",alertStart);
assert.ok(alertStart>=0&&alertEnd>alertStart,"App budget alert helper must exist");
const makeBudgetAlert=new Function("S","isExp","inPeriod","sum","rp","esc",html.slice(alertStart,alertEnd)+";return budgetAlert;");
const budgetAlertState={budgets:{Harian:50_000,"Harian|Makan":100_000},tx:[
 {type:"out",cat:"Harian",sub:"Makan",date:"2026-12-06",amount:80_000}
]};
const appBudgetAlert=makeBudgetAlert(budgetAlertState,x=>x.type==="out",ym=>budgetAlertState.tx.filter(x=>x.date.startsWith(ym)),sum,n=>String(n),x=>String(x));
assert.match(appBudgetAlert(budgetAlertState.tx[0]),/Budget <b>Harian<\/b>/,"App uses category-wide budget when both category and subcategory limits are stored");
assert.doesNotMatch(appBudgetAlert(budgetAlertState.tx[0]),/Makan/,"App does not duplicate a subcategory alert under a category-wide budget");
budgetAlertState.budgets={ "Harian|Makan":100_000 };
assert.match(appBudgetAlert(budgetAlertState.tx[0]),/80%/,"App warns at the 80 percent subcategory threshold");
budgetAlertState.tx[0].amount=100_000;
assert.match(appBudgetAlert(budgetAlertState.tx[0]),/terlampaui/,"App warns when a subcategory budget is crossed");
console.log("PASS: app budget alerts enforce category priority and 80/100 percent thresholds");
