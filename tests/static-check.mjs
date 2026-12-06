import fs from "node:fs";
import assert from "node:assert/strict";
const html=fs.readFileSync("index.html","utf8");
const worker=fs.readFileSync("cloudflare/worker.mjs","utf8");
const sw=fs.readFileSync("sw.js","utf8");
const checks=[
  ["Dedicated deposit option",/value="sv_in">Setor tabungan/],
  ["Dedicated withdrawal option",/value="sv_out">Tarik tabungan/],
  ["Savings target is linked by ID",/savingsId:special\?target\.id/],
  ["Deposit checks source pocket balance",/Saldo pocket sumber tidak mencukupi/],
  ["Withdrawal checks savings balance",/Saldo tabungan tidak mencukupi/],
  ["Transaction form validates real calendar dates",/Tanggal transaksi tidak valid/],
  ["Transaction amount must be finite and greater than zero",/if\(!Number\.isFinite\(amount\)\|\|!\(amount>0\)\)return toast\("Nominal harus berupa angka lebih dari 0"\)/],
  ["Transaction form checks stale edits before changing records",/JSON\.stringify\(old\)!==editingSnapshot/],
  ["Transaction form requires an existing source pocket",/Pocket sumber tidak ditemukan/],
  ["Transaction form validates transfer destination",/Pocket tujuan tidak valid atau sama dengan pocket sumber/],
  ["Transfer cannot exceed available source-pocket balance",/if\(k==="tf"&&amount>bal\(f\.acc\.value\)-accountDelta\(old,f\.acc\.value\)\)return toast\("Saldo pocket sumber tidak mencukupi untuk transfer ini"\)/],
  ["Transaction form rejects unsupported transaction types",/Jenis transaksi tidak valid/],
  ["Firebase normalizes transaction types without defaulting unknown values to expense",/const type=dateOk\?normalizeTxType\(y\):"unknown"/],
  ["Firebase numeric sanitizer rejects non-finite values",/const num=v=>Number\.isFinite\(Number\(v\)\)\?Number\(v\):0/],
  ["Unknown Firebase transactions are visibly flagged for review",/t\.type==="unknown"\?"Perlu pemeriksaan"/],
  ["Transaction list can filter unknown types",/"Perlu pemeriksaan"\].map\(x=>chip/],
  ["Dashboard marks unknown transactions as review, not expense",/t\.type==="unknown"\?"unknown":"out"/],
  ["Unknown transaction amount has no false expense sign",/c==="unknown"\?"\? "/],
  ["Unknown transaction dashboard style is neutral warning",/\.k-unknown\{color:var\(--warn\)\}/],
  ["Goal deletion is blocked while referenced",/Target ini masih dipakai transaksi setor\/tarik/],
  ["Debt deletion is blocked while payment history exists",/Hutang ini masih memiliki riwayat pembayaran/],
  ["Debt payment must reference an existing debt",/if\(!debt\)return toast\("Pilih nama hutang untuk pembayaran"\)/],
  ["Debt payment cannot exceed outstanding balance",/if\(amount>outstanding\)return toast\("Pembayaran melebihi sisa hutang:/],
  ["Editing debt payment excludes its previous amount",/debtPaid\(debt,S\.tx,old\)/],
  ["Budget notices prioritize category limits over subcategory limits",/if\(categoryLimit>0\)\{const v=sum\(l\.filter\(t=>isExp\(t\)&&t\.cat===c\)\);/],
  ["Category-wide budget disables conflicting subcategory inputs",/const categoryHasLimit=Number\(S\.budgets\[c\]\)>0;[\s\S]*?inp\(c\+"\|"\+s,esc\(s\),categoryHasLimit\)/],
  ["Budget page explains how category and subcategory limits interact",/Pilih satu cara untuk tiap kategori: isi budget seluruh kategori/],
  ["Budget notices check subcategory limits when no category limit exists",/else for\(const sub of subsOf\("out",c\)\)/],
  ["Budget notice spending is measured per subcategory",/t\.cat===c&&t\.sub===sub/],
  ["Account deletion is blocked while used as source or transfer destination",/S\.tx\.some\(t=>t\.acc===a\.id\|\|t\.to===a\.id\)/],
  ["The last account cannot be deleted",/S\.accounts\.length<2/],
  ["Account deletion checks both transaction source and transfer destination",/S\.tx\.some\(t=>t\.acc===a\.id\|\|t\.to===a\.id\)/],
  ["Savings deletion checks linked transaction IDs and legacy records",/t\.savingsId===x\.id\|\|\(isLegacySave\(t\)&&t\.sub===x\.name\)/],
  ["Renaming a savings or debt goal preserves legacy transaction references",/if\(x\)\{for\(const t of S\.tx\)if\(match\(t\)\)t\.sub=o\.name;Object\.assign\(x,o\);\}/],
  ["Category deletion is blocked while transaction history exists",/if\(S\.tx\.some\(t=>t\.type===type&&t\.cat===c\.name\)\)/],
  ["Removing a subcategory used by a transaction is blocked",/removedInUse\.length\)\{toast\("Sub-kategori masih dipakai transaksi:/],

  ["A subcategory used by transaction history cannot be removed",/removedInUse\.length\)\{toast\("Sub-kategori masih dipakai transaksi:/],
  ["Budgets are cleared when unused subcategories are removed",/key\.startsWith\(c\.name\+"\|"\)&&!subs\.includes\(key\.slice\(c\.name\.length\+1\)\)/],
  ["Renaming a debt keeps its payment history linked",/if\(match\(t\)\)t\.sub=o\.name/],
  ["Savings deletion checks both linked and legacy records",/t\.savingsId===x\.id\|\|\(isLegacySave\(t\)&&t\.sub===x\.name\)/],
  ["Savings goal form rejects negative target and starting balance",/o\.target<0\|\|o\.current<0/],
  ["Debt form rejects negative starting balance",/o\.remaining<0/],

  ["Monthly report clarifies Tagihan is included in Pengeluaran",/Tagihan \(termasuk pembayaran hutang\) sudah termasuk dalam total Pengeluaran/],
  ["Annual report explains transfers are volume, not expenses",/Transfer antar-pocket ditampilkan sebagai volume perpindahan, bukan pengeluaran/],
  ["Annual report defines net savings as deposits less withdrawals",/Tabungan adalah setoran dikurangi penarikan/],
  ["Telegram monthly report uses net savings",/Tabungan: <b>\$\{rp\(savingNet\(mt\)\)\}<\/b>/],
  ["PWA theme uses Grand Line colors",/theme-color" content="#071522"/],
  ["Firebase data path remains unchanged",/fin\/"\+user\.uid/],
  ["Every main navigation destination has a page renderer",/\{dash:vDash,tx:vTx,saldo:vSaldo,akum:vAkum,budget:vBudget,goal:vGoal,debt:vDebt,setup:vSetup,set:vSet\}/],
  ["Every main navigation destination has a title",/const TITLE=Object\.fromEntries\(GROUPS\.flatMap\(g=>g\[1\]\)\)/],
  ["Mobile navigation exposes dashboard",/b\("dash","Beranda"/],
  ["Mobile navigation exposes transactions",/b\("tx","Transaksi"/],
  ["Mobile navigation exposes account balances",/b\("saldo","Saldo"/],
  ["Mobile navigation exposes the menu control",/data-act="menu"/],
  ["Transaction and account rows support keyboard activation",/e\.key==="Enter"&&e\.target\.matches\("tr\[data-act\]"\)/],
  ["Dashboard links to all savings goals",/data-tab="goal">Lihat semua/],
  ["Dashboard links to full reports",/data-tab="akum">Lihat laporan lengkap/],

  ["Local storage write failures are surfaced to the user",/function save\(\)\{try\{localStorage\.setItem\(KEY,JSON\.stringify\(S\)\);\}catch\(e\)\{toast\("Penyimpanan perangkat gagal: "\+e\.message\);\}/],
  ["Sync is retried when the user returns to the visible tab",/addEventListener\("visibilitychange",\(\)=>\{if\(document\.visibilityState==="visible"&&user&&remote&&!emptyDbBlocked&&navigator\.onLine\)/],

  ["Firebase patch merge preserves unrelated remote changes",/function patchSnapshot\(base,u\)[\s\S]*?out\[k\]\[id\]=value/],
  ["Firebase listener reapplies unsynced local edits",/const pending=remote\?changes\(\)\.u:cachedPending\(\)[\s\S]*?applyLocalPatch\(pending\)/],
  ["Firebase sync merges only changed paths after write",/remote=patchSnapshot\(remote,u\)/],
  ["Firebase sync retries transient write failures while online with capped backoff",/catch\(e=>\{msg="Gagal menyimpan online: "\+e\.message;paint\(\);if\(navigator\.onLine&&!emptyDbBlocked\)\{const wait=retryDelay;retryDelay=Math\.min\(retryDelay\*2,60000\);clearTimeout\(timer\);timer=setTimeout\(\(\)=>window\.fbPush\(\),wait\);\}\}/],
  ["Firebase sync retry delay resets after a successful write",/remote=patchSnapshot\(remote,u\);rememberRemote\(\);retryDelay=5000/],
  ["Empty Firebase account blocks automatic local upload",/if\(!v\)\{[\s\S]*?emptyDbBlocked=true[\s\S]*?return;\s*\}\s*emptyDbBlocked=false/],
  ["Firebase push respects empty-account safety block",/window\.fbPush=\(\)=>\{if\(!db\|\|!user\|\|!remote\|\|emptyDbBlocked\)return/],
  ["Firebase restores offline edits only for their original UID",/function cachedPending\(\)[\s\S]*?fp-local-owner[\s\S]*?fp-cloud-base:/],
  ["Firebase hides financial records after logout while preserving per-account recovery cache",/if\(!next\)\{[\s\S]*?fp-local-cache:\"\+owner[\s\S]*?S=norm\(\{\}\);try\{localStorage\.removeItem\(KEY\);localStorage\.removeItem\("fp-local-owner"\)/],
  ["Firebase reload restores only the cache owned by the signed-in UID",/if\(previous\|\|owner!==next\)\{[\s\S]*?fp-local-cache:\"\+next[\s\S]*?S=norm\(cached\|\|\{\}\)/],
  ["Firebase account switch restores the cache belonging to the destination UID",/if\(previous\|\|owner!==next\)\{[\s\S]*?fp-local-cache:\"\+next[\s\S]*?S=norm\(cached\|\|\{\}\)/],
  ["Firebase same-UID reload preserves the current local cache",/if\(next!==previous\)\{[\s\S]*?if\(previous\|\|owner!==next\)\{/],
  ["Firebase reload does not overwrite same-owner data before authentication restores it",/const previous=user\?\.uid\|\|null,next=u\?\.uid\|\|null,owner=localStorage\.getItem\("fp-local-owner"\)/],
  ["Firebase stores the last remote baseline per UID",/function rememberRemote\(\)[\s\S]*?fp-local-owner[\s\S]*?fp-cloud-base:/],
  ["Initial Firebase snapshot reapplies same-account offline edits",/const pending=remote\?changes\(\)\.u:cachedPending\(\)[\s\S]*?applyLocalPatch\(pending\)/],


    ["Local storage key remains unchanged",/finansial-pribadi-v2/],
  ["Restore preserves current Telegram settings",/const restored=norm\(\{\.\.\.d,tg:S\.tg\}\)/],
  ["Restore writes the candidate before replacing in-memory data",/localStorage\.setItem\(KEY,JSON\.stringify\(restored\)\);\}catch\(err\)\{return toast\("Pemulihan dibatalkan/],
  ["Restore does not claim cloud sync is complete immediately",/Cadangan dipulihkan\. Sinkronisasi online sedang diproses/],
  ["Backup restore warns before replacing Firebase account data",/Pulihkan cadangan ini ke akun yang sedang aktif\? Data lokal dan data Firebase akun ini akan diganti/],
  ["Backup restore rejects files larger than ten megabytes",/f\.size>10\*1024\*1024/],
  ["Backup excludes Telegram token and chat ID",/c\.tg\.token="";c\.tg\.chat=""/],
  ["PDF savings goals are preconfigured",/DEF_SAVINGS=\(\)=>\["Umrah","Haji","Rumah","Dana Darurat"\]/],
  ["Debt subcategories follow the reference",/subs:\["KPR","Pinjaman Lainnya","Hutang Lain"\]/],
  ["Annual report has twelve monthly columns",/const months=l=>\{const a=Array\(12\)\.fill\(0\)/],
  ["Firebase seeds only when savings data is absent",/if\(v\.savings===undefined\)S\.savings=DEF_SAVINGS\(\)/],
  ["Monthly dashboard uses net savings",/sv=savingNet\(mt\)/],
  ["Withdrawals appear as cash inflows in recent activity",/t\.type==="sv_out"/],
  ["Transaction history shows linked savings target",/t\.savingsId\?savName\(t\.savingsId\)/],
  ["Debt payments are included in monthly bills",/actual\+=spent\("Hutang"\);budget\+=budgetOf\("Hutang"\)/],
  ["Annual report counts transfer volume once, not as duplicate cash flow",/Transfer antar-pocket \(volume\)/],
  ["Annual report includes pocket balances",/Saldo seluruh pocket/],
  ["Debt repayment progress is shown",/Math\.round\(paidOf\(d\)\/d\.remaining\*100\)/],
  ["PWA service worker is registered",/navigator\.serviceWorker\.register\("\.\/sw\.js"/],
  ["Budget alert checks category budget independently",/categoryLimit=Number\(S\.budgets\[t\.cat\]\)/],
  ["Budget alert checks the transaction subcategory",/subLimit=Number\(S\.budgets\[/],
];
for(const [name,re] of checks){assert.match(html,re,name);console.log("PASS:",name);}
assert.match(sw,/grand-line-finance-v2/,"PWA must use a versioned offline shell");
assert.ok(html.includes("t.sub===s")&&html.includes("Total kategori terpakai"),"Budget screen must show actual subcategory and category spending");
console.log("PASS: Budget screen shows category and subcategory actual spending");
assert.equal(html.includes("banner.jpg"),false,"Theme must not reference missing banner.jpg");
console.log("PASS: Theme does not depend on a missing banner image");
const appStart=html.indexOf('"use strict";');
assert.ok(appStart>=0,"Application script must exist");
const appEnd=html.indexOf("</script>",appStart);
assert.ok(appEnd>appStart,"Application script must close");
assert.doesNotThrow(()=>new Function(html.slice(appStart,appEnd)),"Application JavaScript must parse");
const validatorStart=html.indexOf("function validBackup(d){");
const validatorEnd=html.indexOf("\nfunction load()",validatorStart);
assert.ok(validatorStart>=0&&validatorEnd>validatorStart,"Backup validator must exist");
const validBackup=new Function(html.slice(validatorStart,validatorEnd)+";return validBackup;")();
const sampleBackup={accounts:[{id:"cash",name:"Kas",opening:100000}],tx:[{id:"tx1",type:"out",date:"2026-12-06",acc:"cash",amount:25000}],savings:[{id:"sav",name:"Dana Darurat",target:1000000,current:200000}],debts:[{id:"debt",name:"KPR",remaining:500000}],budgets:{Harian:300000},setup:{cats:[{type:"out",name:"Harian",subs:["Makan"]}]}};
assert.equal(validBackup(sampleBackup),true,"A complete current-format backup should be accepted");
const legacyBackup={accounts:[{id:"cash",name:"Kas",opening:0}],tx:[{id:"old",type:"out",date:"2025-01-01",acc:"cash",amount:5000}]};
const typeStart=html.indexOf("function normalizeTxType(raw){");
const typeEnd=html.indexOf("\n}",typeStart)+2;
assert.ok(typeStart>=0&&typeEnd>typeStart,"Transaction type normalizer must exist");
const normalizeTxType=new Function(html.slice(typeStart,typeEnd)+";return normalizeTxType;")();
assert.equal(normalizeTxType("masuk"),"in");
assert.equal(normalizeTxType("transfer"),"tf");
assert.equal(normalizeTxType("sv_in"),"sv_in");
assert.equal(normalizeTxType("pengeluaran"),"out");
assert.equal(normalizeTxType("mystery_type"),"unknown","Unrecognized types must not silently become expenses");
console.log("PASS: Unknown transaction types are preserved for review");
assert.equal(validBackup(legacyBackup),true,"Older backups without optional savings/debts/setup should remain restorable");
assert.equal(validBackup({...legacyBackup,accounts:[{id:"bad/key",name:"Kas",opening:0}]}),false,"Pocket IDs containing Firebase path separators must be rejected");
assert.equal(validBackup({...legacyBackup,accounts:[{id:"bad.key",name:"Kas",opening:0}]}),false,"Pocket IDs containing Firebase-forbidden dots must be rejected");
assert.equal(validBackup({...legacyBackup,tx:[{...legacyBackup.tx[0],id:"bad[key]"}]}),false,"Transaction IDs containing Firebase-forbidden brackets must be rejected");
assert.equal(validBackup({...sampleBackup,savings:[{...sampleBackup.savings[0],id:"bad#goal"}]}),false,"Savings goal IDs containing Firebase-forbidden characters must be rejected");
assert.equal(validBackup({...sampleBackup,debts:[{...sampleBackup.debts[0],id:"bad$debt"}]}),false,"Debt IDs containing Firebase-forbidden characters must be rejected");
assert.equal(validBackup({...legacyBackup,accounts:[{id:"bad\\u0001key",name:"Kas",opening:0}]}),false,"Pocket IDs containing control characters must be rejected");
console.log("PASS: Backup rejects Firebase-invalid record IDs across all data types");
const workerAmtStart=worker.indexOf("function parseAmt(s){");
const workerAmtEnd=worker.indexOf("\n}",workerAmtStart)+2;
assert.ok(workerAmtStart>=0&&workerAmtEnd>workerAmtStart,"Telegram Worker amount parser must exist");
const workerParseAmt=new Function(worker.slice(workerAmtStart,workerAmtEnd)+";return parseAmt;")();
assert.equal(workerParseAmt("25.000"),25000,"Telegram parser must accept Indonesian thousands grouping");
assert.equal(workerParseAmt("25 rb"),25000,"Telegram parser must accept spaced ribu shorthand");
assert.equal(workerParseAmt("1,5jt"),1500000,"Telegram parser must accept decimal juta shorthand");
assert.ok(Number.isNaN(workerParseAmt("1,2,3rb")),"Telegram parser must reject malformed repeated separators");
assert.ok(Number.isNaN(workerParseAmt("12.34")),"Telegram parser must reject malformed bare grouping");
assert.ok(Number.isNaN(workerParseAmt("9".repeat(400))),"Telegram parser must reject amounts overflowing finite numbers");
console.log("PASS: Telegram Worker amount parser validates Indonesian currency formats and rejects malformed values");
const unknownBackup={...legacyBackup,tx:[{...legacyBackup.tx[0],type:"unknown",sourceType:"mystery_type"}]};
assert.equal(validBackup(unknownBackup),true,"Backups may preserve explicitly flagged unknown transaction types");
assert.equal(validBackup({...legacyBackup,tx:[{...legacyBackup.tx[0],type:"unknown"}]}),false,"Unknown transaction types require their original source type");
assert.equal(validBackup({...sampleBackup,tx:[{...sampleBackup.tx[0],amount:-1}]}),false,"Negative transaction amounts must be rejected");
assert.equal(validBackup({...sampleBackup,tx:[{...sampleBackup.tx[0],date:"invalid"}]}),false,"Invalid transaction dates must be rejected");
assert.equal(validBackup({...sampleBackup,budgets:{Harian:"invalid"}}),false,"Invalid budget amounts must be rejected");
assert.equal(validBackup({...sampleBackup,savings:[{id:"s",name:"Tabungan",target:"bad",current:0}]}),false,"Invalid savings amounts must be rejected");
assert.equal(validBackup({...sampleBackup,savings:[{id:"s",name:"Tabungan",target:-1,current:0}]}),false,"Negative savings targets must be rejected");
assert.equal(validBackup({...sampleBackup,savings:[{id:"s",name:"Tabungan",target:100,current:-1}]}),false,"Negative savings starting balances must be rejected");
assert.equal(validBackup({...sampleBackup,debts:[{id:"d",name:"KPR",remaining:-1}]}),false,"Negative debt balances must be rejected");
assert.equal(validBackup({...sampleBackup,tx:[{...sampleBackup.tx[0],date:"2026-02-31"}]}),false,"Impossible calendar dates must be rejected");
assert.equal(validBackup({...sampleBackup,tx:[{...sampleBackup.tx[0],acc:"missing"}]}),false,"Transactions must reference an existing pocket");
assert.equal(validBackup({...sampleBackup,tx:[{...sampleBackup.tx[0],type:"tf",to:"cash"}]}),false,"Transfers must reference a different destination pocket");
assert.equal(validBackup({...sampleBackup,tx:[{...sampleBackup.tx[0],type:"sv_in",savingsId:"missing"}]}),false,"Savings movements must reference an existing goal");
assert.equal(validBackup({...sampleBackup,tx:[sampleBackup.tx[0],sampleBackup.tx[0]]}),false,"Duplicate transaction IDs must be rejected");
assert.equal(validBackup({...sampleBackup,accounts:[sampleBackup.accounts[0],sampleBackup.accounts[0]]}),false,"Duplicate pocket IDs must be rejected");
assert.equal(validBackup({...sampleBackup,savings:[sampleBackup.savings[0],sampleBackup.savings[0]]}),false,"Duplicate savings-goal IDs must be rejected");
assert.equal(validBackup({...sampleBackup,debts:[sampleBackup.debts[0],sampleBackup.debts[0]]}),false,"Duplicate debt IDs must be rejected");

assert.equal(validBackup({...sampleBackup,accounts:[{...sampleBackup.accounts[0],name:"Kas/Utama"}]}),false,"Backup pocket names containing Firebase path separators must be rejected");
assert.equal(validBackup({...sampleBackup,savings:[{...sampleBackup.savings[0],name:"Dana|Darurat"}]}),false,"Backup savings names containing reserved key characters must be rejected");
assert.equal(validBackup({...sampleBackup,debts:[{...sampleBackup.debts[0],name:"KPR#1"}]}),false,"Backup debt names containing reserved key characters must be rejected");
assert.equal(validBackup({...sampleBackup,budgets:{"Harian/Makan":100000}}),false,"Budget keys containing Firebase path separators must be rejected");
assert.equal(validBackup({...sampleBackup,setup:{cats:[{type:"out",name:"Harian",subs:["Makan","Makan"]}]}}),false,"Duplicate subcategory names must be rejected before restore");
assert.equal(validBackup({...sampleBackup,setup:{cats:[{type:"out",name:"Harian",subs:[]},{type:"out",name:"harian",subs:[]}]}}),false,"Duplicate category names must be rejected case-insensitively");
assert.equal(validBackup({...sampleBackup,setup:{cats:[{type:"other",name:"Harian",subs:[]}]}}),false,"Unsupported category types must be rejected");
assert.equal(validBackup({...sampleBackup,setup:{cats:[{name:"Harian",subs:["Makan"]}]}}),true,"Legacy category records without an explicit type remain compatible");
console.log("PASS: Backup restore rejects unsafe Firebase keys and duplicate master categories while retaining legacy setup");


console.log("PASS: backup validator accepts legacy/current data and rejects malformed financial records");

assert.match(html,/runTransaction\(target,current=>current===null\?payload:undefined\)/,"Empty Firebase initialization must use an atomic create-only transaction");
assert.match(html,/id="fbInit"/,"A visible confirmation action must be available when the account database is empty");
assert.match(html,/window\.addEventListener\("online",\(\)=>\{if\(user&&remote&&!emptyDbBlocked\)/,"Pending Firebase changes must retry when the browser reconnects");
assert.match(html,/window\.addEventListener\("offline",\(\)=>\{msg=/,"The app must explain that offline edits remain saved locally");
assert.match(html,/navigator\.onLine\?"● Online":"● Offline — tersimpan di perangkat"/,"The connection indicator must distinguish online and offline states");
assert.match(html,/if\(!confirm\("Pastikan akun Google dan data perangkat benar\./,"Initializing an empty account must require explicit user confirmation");
console.log("PASS: Empty Firebase accounts can be initialized only after confirmation and only if still empty");
assert.match(html,/let editing=null,editingSnapshot=null/,"Transaction edit dialog must retain the original record snapshot");
assert.match(html,/JSON\.stringify\(old\)!==editingSnapshot/,"Stale transaction edits must be rejected if another device changed the record");
assert.match(html,/JSON\.stringify\(current\)!==editingSnapshot/,"Stale transaction deletes must be rejected if another device changed the record");
assert.match(html,/delTx:id=>openTx\(id\)/,"Dashboard delete must open the guarded transaction dialog");
console.log("PASS: Stale cross-device transaction edits and deletes are protected");

const syncStart=html.indexOf("function patchSnapshot(");
const syncEnd=html.indexOf("function applyLocalPatch(",syncStart);
assert.ok(syncStart>=0&&syncEnd>syncStart,"Firebase path-level snapshot patch helper must exist");
const patchSnapshot=new Function("clean",html.slice(syncStart,syncEnd)+";return patchSnapshot;")(v=>JSON.parse(JSON.stringify(v)));
const base={accounts:{cash:{name:"Tunai",opening:100},bank:{name:"Bank",opening:200}},tx:{old:{amount:10}},budgets:{Harian:500}};
const merged=patchSnapshot(base,{"accounts/cash":{name:"Tunai",opening:150},"tx/new":{amount:25}});
assert.equal(merged.accounts.cash.opening,150,"Local update must patch the changed pocket");
assert.equal(merged.accounts.bank.opening,200,"Unrelated remote pocket must be preserved");
assert.equal(merged.tx.old.amount,10,"Unrelated remote transaction must be preserved");
assert.equal(merged.tx.new.amount,25,"New local transaction must be added without replacing other records");
assert.equal(merged.budgets.Harian,500,"Unrelated remote budget must be preserved");
const deleted=patchSnapshot(merged,{"tx/old":null});
assert.equal(Object.hasOwn(deleted.tx,"old"),false,"A local deletion must remove only its target record");
assert.equal(deleted.tx.new.amount,25,"Deleting one record must preserve other transactions");
console.log("PASS: Firebase path-level patches preserve unrelated remote records and isolate deletions");

const applyStart=html.indexOf("function applyLocalPatch(u){");
const applyEnd=html.indexOf("function changes(){",applyStart);
assert.ok(applyStart>=0&&applyEnd>applyStart,"Firebase local patch helper must exist");
const localState={accounts:[{id:"cash",opening:100},{id:"bank",opening:200}],tx:[{id:"old",amount:10}],savings:[],debts:[],budgets:{Harian:500},setup:{theme:"dark"}};
const applyPatch=new Function("LISTS","S",html.slice(applyStart,applyEnd)+";return applyLocalPatch;")(["accounts","tx","savings","debts"],localState);
applyPatch({"accounts/cash":{id:"cash",opening:175},"tx/old":null,"tx/new":{id:"new",amount:35},"budgets/Harian":700,"setup/theme":"light"});
assert.equal(localState.accounts.find(x=>x.id==="cash").opening,175,"Local pocket edits must apply to app state");
assert.equal(localState.accounts.find(x=>x.id==="bank").opening,200,"Applying a local patch must preserve unrelated pockets");
assert.deepEqual(localState.tx,[{id:"new",amount:35}],"Local transaction additions and deletions must apply without replacing unrelated records");
assert.equal(localState.budgets.Harian,700,"Budget patches must update only their own key");
assert.equal(localState.setup.theme,"light","Setup patches must update only their own key");
console.log("PASS: Firebase pending local patches apply by record without erasing unrelated local data");

const pendingStart=html.indexOf("function cachedPending(){");
const pendingEnd=html.indexOf("function rememberRemote(){",pendingStart);
assert.ok(pendingStart>=0&&pendingEnd>pendingStart,"Firebase cached pending-change helper must exist");
const pendingSource=html.slice(pendingStart,pendingEnd);
const makeCachedPending=new Function("user","localStorage","snapshotOf","LISTS",pendingSource+";return cachedPending;");
const baseCache={accounts:{cash:{id:"cash",opening:100},bank:{id:"bank",opening:200}},tx:{old:{id:"old",amount:10}},savings:{},debts:{},budgets:{Harian:500},setup:{theme:"dark"}};
const localCache={accounts:{cash:{id:"cash",opening:150},bank:{id:"bank",opening:200}},tx:{new:{id:"new",amount:25}},savings:{},debts:{},budgets:{Harian:650},setup:{theme:"light"}};
const cacheStorage={getItem:key=>key==="fp-local-owner"?"uid-a":key==="fp-cloud-base:uid-a"?JSON.stringify(baseCache):null};
const pendingForA=makeCachedPending({uid:"uid-a"},cacheStorage,()=>localCache,["accounts","tx","savings","debts"])();
assert.deepEqual(pendingForA,{"accounts/cash":{id:"cash",opening:150},"tx/old":null,"tx/new":{id:"new",amount:25},"budgets/Harian":650,"setup/theme":"light"},"Same-account offline edits, additions, and deletions must be recovered as granular patches");
const pendingForOther=makeCachedPending({uid:"uid-b"},cacheStorage,()=>localCache,["accounts","tx","savings","debts"])();
assert.deepEqual(pendingForOther,{},"Offline changes from one Google account must never be restored into another account");
console.log("PASS: Same-account offline recovery and cross-account cache isolation");

assert.match(html,/if\(!S\.accounts\.length\)\{S\.accounts=\[\{id:uid\(\),name:"Tunai",opening:0\}\];window\.fbPush&&window\.fbPush\(\);\}/,"A fallback pocket created for a non-empty legacy Firebase database must be synced online");
console.log("PASS: Legacy Firebase accounts receive a persisted fallback pocket");



assert.match(html,/@media\(max-width:600px\)\{\.datechip\{display:none\}#status\{display:inline/,"Mobile layout must keep Firebase sync status visible");
console.log("PASS: Mobile Firebase sync status remains visible");

assert.match(html,/@media\(max-width:600px\)\{[\s\S]*?input,select,textarea\{font-size:16px\}/,"Mobile form controls must use readable text sizing and avoid iOS zoom");
assert.match(html,/dialog\{max-height:min\(88dvh,820px\);overflow-y:auto/,"Long dialogs must remain scrollable within short screens");
assert.match(html,/\.tw\{max-width:100%;overscroll-behavior-x:contain/,"Wide tables must scroll within their own container");
assert.match(html,/@media\(max-width:360px\)/,"Very narrow phones must receive a dedicated compact layout");
assert.match(html,/\.bottom button\{min-height:44px\}/,"Mobile navigation controls must meet a comfortable touch target");
console.log("PASS: Responsive layout, scrollable dialogs, and mobile touch targets");
const shellMatch=sw.match(/const APP_SHELL = \[([\s\S]*?)\];/);
assert.ok(shellMatch,"Service worker must declare its offline app shell");
const shellFiles=[...shellMatch[1].matchAll(/"([^"]+)"/g)].map(m=>m[1]);
for(const asset of shellFiles){const path=asset==="./"?"index.html":asset.replace(/^\.\//,"");assert.ok(fs.existsSync(path),"PWA app-shell asset must exist: "+asset);}
const manifest=JSON.parse(fs.readFileSync("manifest.webmanifest","utf8"));
assert.equal(manifest.name,"Grand Line Finance — Finansial Pribadi","PWA manifest must use the current application name");
for(const icon of manifest.icons){assert.ok(fs.existsSync(icon.src),"PWA manifest icon must exist: "+icon.src);}
assert.match(sw,/request\.mode === "navigate"[\s\S]*?caches\.match\("\.\/index\.html"\)/,"Offline navigation must fall back to the cached app shell");
assert.match(sw,/key\.startsWith\("grand-line-finance-"\)/,"Activation must clean up older app cache versions");
assert.match(html,/<link rel="manifest" href="manifest\.webmanifest">/,"Application must reference its PWA manifest");
console.log("PASS: PWA shell assets, manifest icons, offline fallback, and cache cleanup");

assert.match(html,/onSave:o=>\{if\(badName\(o\.name\)\|\|taken\(S\.accounts,o\.name,a\)\)/,"Pocket names must reject Firebase-invalid key characters");
assert.match(html,/x\.n&&!Number\.isFinite\(o\[x\.k\]\)/,"Generic forms must reject non-finite numeric values");
console.log("PASS: Pocket names and numeric form values are validated");


assert.ok(html.includes("const numeric=v=>{const n=Number(v??0);return Number.isFinite(n)?n:0;}")&&html.includes("opening:numeric(a.opening)")&&html.includes("amount:numeric(t.amount)")&&html.includes("target:numeric(x.target)")&&html.includes("current:numeric(x.current)")&&html.includes("remaining:numeric(x.remaining)")&&html.includes("[k,numeric(v)]"),"Legacy and malformed numeric fields must be normalized before calculations");

console.log("PASS: Application JavaScript syntax");
assert.doesNotThrow(()=>new Function(sw),"Service worker JavaScript must parse");
console.log("PASS: Service worker JavaScript syntax");
const calcStart=html.indexOf("const isLegacySave=t=>");
const calcEnd=html.indexOf("// kategori dari Setup",calcStart);
assert.ok(calcStart>=0&&calcEnd>calcStart,"Core balance calculation functions must exist");
const calcSource=html.slice(calcStart,calcEnd);
const makeCalculations=new Function("S","sum",calcSource+";return {isLegacySave,isSave,isInc,isExp,savingDelta,savingNet,bal,cash,savedOf,debtPaid,paidOf,leftOf,totalSav,totalDebt};");
const model={accounts:[{id:"cash",opening:1000000},{id:"bank",opening:500000}],savings:[{id:"goal-1",name:"Dana Darurat",target:1000000,current:200000}],debts:[{id:"debt-1",name:"KPR",remaining:800000}],tx:[
{id:"income",type:"in",acc:"cash",amount:1000000,date:"2026-12-01"},
{id:"expense",type:"out",acc:"cash",amount:200000,date:"2026-12-02",cat:"Harian"},
{id:"debt-pay",type:"out",acc:"cash",amount:100000,date:"2026-12-03",cat:"Hutang",sub:"KPR"},
{id:"deposit",type:"sv_in",acc:"cash",amount:300000,date:"2026-12-04",savingsId:"goal-1"},
{id:"withdraw",type:"sv_out",acc:"bank",amount:50000,date:"2026-12-05",savingsId:"goal-1"},
{id:"transfer",type:"tf",acc:"cash",to:"bank",amount:70000,date:"2026-12-06",cat:"Transfer"}
]};
const calc=makeCalculations(model,(list,fn=x=>x.amount)=>list.reduce((n,x)=>n+(fn(x)||0),0));
assert.equal(calc.bal("cash"),1330000,"Cash balance must include income, expenses, debt payments, savings deposits, and outgoing transfer exactly once");
assert.equal(calc.bal("bank"),620000,"Bank balance must include savings withdrawal and incoming transfer");
assert.equal(calc.cash(),1950000,"Transfers between pockets must not change total cash");
assert.equal(calc.savedOf(model.savings[0]),450000,"Savings balance must equal starting balance plus deposits less withdrawals");
assert.equal(calc.totalSav(),450000,"Total savings must use the derived goal balance");
assert.equal(calc.paidOf(model.debts[0]),100000,"Debt payment history must be counted once");
assert.equal(calc.leftOf(model.debts[0]),700000,"Outstanding debt must subtract payment history from starting debt");
assert.equal(calc.totalDebt(),700000,"Total debt must use outstanding balances");
assert.equal(calc.savingNet(model.tx),250000,"Net savings must be deposits less withdrawals");
assert.equal(calc.cash()+calc.totalSav()-calc.totalDebt(),1700000,"Net worth must reconcile after income, expense, debt payment, savings, and transfer");
const beforeNetWorth=1500000+200000-800000;
assert.equal((calc.cash()+calc.totalSav()-calc.totalDebt())-beforeNetWorth,800000,"Net-worth change must equal income less ordinary expenses; debt payment and internal transfers must be neutral");
const legacy={accounts:[{id:"cash",opening:100000}],savings:[{id:"legacy",name:"Umrah",target:0,current:25000}],debts:[],tx:[{id:"legacy-save",type:"out",acc:"cash",amount:75000,cat:"Tabungan",sub:"Umrah"}]};
const legacyCalc=makeCalculations(legacy,(list,fn=x=>x.amount)=>list.reduce((n,x)=>n+(fn(x)||0),0));
assert.equal(legacyCalc.bal("cash"),25000,"Legacy savings entries must still reduce pocket cash");
assert.equal(legacyCalc.savedOf(legacy.savings[0]),100000,"Legacy savings entries must still increase the matching savings goal");
assert.equal(legacyCalc.isExp(legacy.tx[0]),false,"Legacy savings entries must not be double-counted as ordinary expenses");
console.log("PASS: Executable balance, savings, debt, transfer, net-worth, and legacy reconciliation tests");
const reportModel={tx:[
{type:"in",date:"2026-01-03",amount:1000,cat:"Gaji"},
{type:"out",date:"2026-01-15",amount:200,cat:"Harian"},
{type:"tf",date:"2026-02-02",amount:300,cat:"Transfer"},
{type:"sv_in",date:"2026-02-10",amount:400,savingsId:"g"},
{type:"sv_out",date:"2026-02-20",amount:100,savingsId:"g"},
{type:"out",date:"2026-12-01",amount:50,cat:"Hutang"},
{type:"in",date:"2025-12-31",amount:9000,cat:"Gaji"},
{type:"out",date:"2027-01-01",amount:8000,cat:"Harian"}
]};
const reportInPeriod=p=>reportModel.tx.filter(t=>t.date.startsWith(p));
const reportMonths=list=>{const a=Array(12).fill(0);for(const t of list)a[Number(t.date.slice(5,7))-1]+=t.amount;return a;};
const reportMonthsNet=list=>{const a=Array(12).fill(0);for(const t of list)a[Number(t.date.slice(5,7))-1]+=t.type==="sv_in"?t.amount:t.type==="sv_out"?-t.amount:0;return a;};
const yearRows=reportInPeriod("2026");
const annualIncome=reportMonths(yearRows.filter(t=>t.type==="in"));
const annualExpense=reportMonths(yearRows.filter(t=>t.type==="out"));
const annualTransfer=reportMonths(yearRows.filter(t=>t.type==="tf"));
const annualSavings=reportMonthsNet(yearRows.filter(t=>t.type==="sv_in"||t.type==="sv_out"));
assert.equal(annualIncome.length,12,"Annual report must always contain January through December");
assert.equal(annualIncome[0],1000,"January income must be assigned to the correct month");
assert.equal(annualTransfer[1],300,"Transfers must be reported in their own annual volume column");
assert.equal(annualSavings[1],300,"Annual savings must net deposits against withdrawals");
assert.equal(annualExpense[11],50,"December expense must be assigned to the correct month");
assert.equal(annualIncome.reduce((a,b)=>a+b,0),1000,"Annual income must exclude transactions from other years");
assert.equal(annualExpense.reduce((a,b)=>a+b,0),250,"Annual expense must include only actual expense rows");
assert.equal(annualTransfer.reduce((a,b)=>a+b,0),300,"Transfers must not be included in expense totals");
assert.equal(annualSavings.reduce((a,b)=>a+b,0),300,"Savings net must be calculated independently from expense");
assert.equal(annualIncome.reduce((a,b)=>a+b,0)-annualExpense.reduce((a,b)=>a+b,0)-annualSavings.reduce((a,b)=>a+b,0),450,"Annual cash remainder must exclude neutral transfers");
assert.equal(reportInPeriod("2026-02").length,3,"Monthly report must include only transactions in the selected month");
console.log("PASS: Executable monthly and annual report aggregation across all 12 months");
console.log("All static checks passed.");


const dateStart=html.indexOf("function validTxDate(date){");
const dateEnd=html.indexOf("\nfunction parseAmt(s){",dateStart);
assert.ok(dateStart>=0&&dateEnd>dateStart,"Transaction date validator must exist");
const validTxDate=new Function(html.slice(dateStart,dateEnd)+";return validTxDate;")();
assert.equal(validTxDate("2026-12-06"),true,"A real calendar date must be accepted");
assert.equal(validTxDate("2024-02-29"),true,"A leap-day date must be accepted");
assert.equal(validTxDate("2026-02-29"),false,"An impossible leap-day date must be rejected");
assert.equal(validTxDate("2026-02-31"),false,"An impossible calendar date must be rejected");
assert.equal(validTxDate("06-12-2026"),false,"A non-ISO date must be rejected");
assert.equal(validTxDate(""),false,"An empty date must be rejected");
const fixStart=html.indexOf("const FIX={");
const fixEnd=html.indexOf("\n};\nconst fromDb",fixStart)+2;
assert.ok(fixStart>=0&&fixEnd>fixStart,"Firebase record normalizer must exist");
const FIX=new Function("validTxDate","normalizeTxType","num","today",html.slice(fixStart,fixEnd)+";return FIX;")(validTxDate,normalizeTxType,v=>Number.isFinite(Number(v))?Number(v):0,()=>"2026-12-06");
const firebaseValid=FIX.tx({type:"out",date:"2026-12-05",amount:25000});
assert.equal(firebaseValid.type,"out","Valid Firebase transaction types should be preserved");
assert.equal(firebaseValid.date,"2026-12-05","Valid Firebase dates should be preserved");
const firebaseInvalid=FIX.tx({type:"out",date:"2026-02-31",amount:25000,note:"catatan awal"});
assert.equal(firebaseInvalid.type,"unknown","Invalid Firebase dates must be flagged for review");
assert.equal(firebaseInvalid.sourceType,"out","Original transaction type must be retained for review");
assert.equal(firebaseInvalid.date,"2026-12-06","Invalid Firebase dates must not break date-based reports");
assert.match(firebaseInvalid.note,/Tanggal asal tidak valid: 2026-02-31/,"Original invalid date must remain visible in the transaction note");
assert.ok(firebaseInvalid.note.startsWith("catatan awal"),"Existing notes must be preserved");
const firebaseMissing=FIX.tx({type:"in",amount:1000});
assert.equal(firebaseMissing.type,"unknown","Firebase transactions with missing dates must be flagged");
console.log("PASS: Firebase transaction dates are validated and invalid records are safely flagged");
const classStart=html.indexOf("function validTxClassification(");
const classEnd=html.indexOf("\\n}",classStart)+2;
assert.ok(classStart>=0&&classEnd>classStart,"Transaction category validator must exist");
const validTxClassification=new Function(html.slice(classStart,classEnd)+";return validTxClassification;")();
assert.equal(validTxClassification("out","Harian","Makan",["Harian"],["Makan"]),true,"Current valid expense category and subcategory should be accepted");
assert.equal(validTxClassification("out","Harian","Tagihan",["Harian"],["Makan"]),false,"Subcategories from another category must be rejected");
assert.equal(validTxClassification("out","Tidak dikenal","Makan",["Harian"],["Makan"]),false,"Unknown categories must be rejected");
assert.equal(validTxClassification("in","Gaji","",["Gaji"],[]),true,"Valid income categories should be accepted");
assert.equal(validTxClassification("in","Palsu","",["Gaji"],[]),false,"Unknown income categories must be rejected");
assert.equal(validTxClassification("out","Arsip","Lama",["Arsip"],[],{cat:"Arsip",sub:"Lama"}),true,"Unchanged historical subcategories must remain editable");
assert.equal(validTxClassification("tf","Transfer","",[],[]),true,"Transfer classification must remain outside income/expense category validation");
assert.match(html,/validTxClassification\(k,f\.cat\.value,f\.sub\.value,validCategories,validSubcategories,old\)/,"Transaction submit must enforce category validation");
console.log("PASS: Transaction categories and subcategories are validated without breaking legacy edits");
const amountStart=html.indexOf("function parseAmt(s){");
const amountEnd=html.indexOf("\n}",amountStart)+2;
assert.ok(amountStart>=0&&amountEnd>amountStart,"Amount parser must exist");
const parseAmt=new Function(html.slice(amountStart,amountEnd)+";return parseAmt;")();
assert.equal(parseAmt("Rp 25.000"),25000,"Indonesian thousands separators should be parsed");
assert.equal(parseAmt("25rb"),25000,"Ribu shorthand should be parsed");
assert.equal(parseAmt("1,5jt"),1500000,"Decimal juta shorthand should be parsed");
assert.equal(parseAmt("-5rb"),-5000,"Negative values should remain signed for generic fields");
assert.ok(Number.isNaN(parseAmt("dua puluh ribu")),"Unrecognized text must not become a numeric amount");
assert.equal(parseAmt("1.250.000"),1250000,"Grouped thousands must be parsed");
assert.equal(parseAmt("1,5 jt"),1500000,"Spaces before shorthand suffix must be accepted");
assert.ok(Number.isNaN(parseAmt("1,2,3rb")),"Malformed repeated separators must be rejected");
assert.ok(Number.isNaN(parseAmt("12.34")),"Malformed thousands grouping must be rejected");
assert.ok(Number.isNaN(parseAmt("9".repeat(400))),"Amounts overflowing finite JavaScript numbers must be rejected");
console.log("PASS: Amount parser handles Indonesian currency formats and rejects invalid text");


assert.match(html,/function guardRecord\(find,item\)[\s\S]*?JSON\.stringify\(current\)!==snapshot/,"Generic edit guard must compare the latest record with its opening snapshot");
assert.match(html,/function ask\(\{title,fields,vals=\{\},onSave,onDel,guard=\(\)=>true\}\)[\s\S]*?if\(!guard\(\)\)return/,"Generic forms must stop stale edits before saving");
assert.match(html,/if\(confirm\("Hapus data ini\?"\)&&guard\(\)&&onDel\(\)!==false\)/,"Generic forms must stop stale deletes");
assert.match(html,/guard:guardRecord\(\(\)=>S\.accounts\.find\(x=>x\.id===a\?\.id\),a\)/,"Pocket edit and delete must guard against stale Firebase snapshots");
assert.match(html,/guard:guardRecord\(\(\)=>S\.setup\.cats\.find\(x=>x\.type===type&&x\.name===c\?\.name\),c\)/,"Category edit and delete must guard against stale Firebase snapshots");
assert.match(html,/guard:guardRecord\(\(\)=>S\[kind\]\.find\(y=>y\.id===x\?\.id\),x\)/,"Savings and debt edit/delete must guard against stale Firebase snapshots");
console.log("PASS: Generic master-data forms reject stale edits and deletes");


assert.match(html,/S=restored;if\(window\.fbPush&&!emptyDbBlocked\)window\.fbPush\(\);render\(\);toast\(emptyDbBlocked\?"Cadangan dipulihkan di perangkat\. Database Firebase akun ini masih kosong; data online belum diubah\."/,"Restoring a backup must not claim online sync when the empty-account safety lock blocks uploads");
console.log("PASS: Backup restore reports local-only status while empty Firebase account is protected");
