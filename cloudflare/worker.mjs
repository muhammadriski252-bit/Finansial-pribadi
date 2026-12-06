// Bot Telegram 24 jam untuk Finansial Pribadi (Cloudflare Worker + Firebase Realtime Database)
const CO=["Harian","Tagihan","Hutang","Lain-lain"],CI=["Gaji Pokok","Bisnis","Freelance","Lain-lain"];
const KW={"Harian":["makan","kopi","minum","bakso","nasi","sarapan","lunch","snack","warung","resto","jajan","bensin","ojek","grab","gojek","parkir","tol","bus","kereta","angkot","taksi","belanja","baju","sepatu","shopee","tokopedia","indomaret","alfamart","nonton","game","netflix","spotify","bioskop","wisata","buku","kursus","spp","kuliah","les"],"Tagihan":["listrik","pulsa","internet","wifi","token","cicilan","sewa","kos","pdam","air","obat","dokter","apotek","klinik","vitamin"],"Hutang":["pinjam","hutang","utang","kredit","angsuran"],"Gaji Pokok":["gaji","payroll"],"Bisnis":["jual","usaha","omzet","bisnis"],"Freelance":["freelance","proyek","project","jasa"]};
const rp=n=>(n<0?"-":"")+"Rp "+Math.round(Math.abs(n)).toLocaleString("id-ID");
const esc=s=>String(s??"").replace(/[&<>]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;"}[c]));
const today=env=>new Date(Date.now()+(+env.TZ_OFFSET||8)*36e5).toISOString().slice(0,10);
const uid=()=>Math.random().toString(36).slice(2,9)+Date.now().toString(36).slice(-4);
const b64u=s=>s.replace(/=/g,"").replace(/\+/g,"-").replace(/\//g,"_");

function parseAmt(s){
  s=String(s).trim().toLowerCase().replace(/\s+/g,"");
  const m=s.match(/^(\d+(?:[.,]\d+)*)(rb|ribu|k|jt|juta)?$/);
  if(!m)return NaN;
  let amount;
  if(m[2]){
    if(!/^\d+(?:[.,]\d+)?$/.test(m[1]))return NaN;
    amount=Number(m[1].replace(",", "."))*(/^(jt|juta)$/.test(m[2])?1e6:1e3);
  }else{
    if(!/^\d+$/.test(m[1])&&!/^\d{1,3}(?:[.,]\d{3})+$/.test(m[1]))return NaN;
    amount=Number(m[1].replace(/[.,]/g,""));
  }
  return Number.isFinite(amount)?Math.round(amount):NaN;
}
function guessCat(text,type){const low=" "+text.toLowerCase()+" ";for(const c of type==="in"?CI:CO)if((KW[c]||[]).some(k=>low.includes(k)))return c;return "Lainnya";}
        function parseTx(t,accs){
          const transfer=t.match(/^\/?transfer\s+(\d[\d.,]*\s*(?:rb|ribu|k|jt|juta)?)\s+dari\s+@(\S+)\s+ke\s+@(\S+)(?:\s+(.+))?$/i);
          if(transfer){
            const amount=parseAmt(transfer[1]);if(!(amount>0))return{err:"Nominal transfer tidak valid."};
            const find=name=>accs.find(a=>a.name.toLowerCase().replace(/[^a-z0-9]/g,"").startsWith(name.toLowerCase().replace(/[^a-z0-9]/g,"")));
            const from=find(transfer[2]),to=find(transfer[3]);
            if(!from||!to)return{err:"Pocket asal atau tujuan tidak ditemukan. Periksa nama setelah tanda @."};
            if(from.id===to.id)return{err:"Pocket asal dan tujuan harus berbeda."};
            return{type:"tf",amount,acc:from.id,to:to.id,desc:(transfer[4]||"Transfer antar pocket").trim(),cat:"Transfer"};
          }
          const m=t.match(/^\/?(keluar|masuk|beli|\+|-)\s*(.+)$/is);if(!m)return null;
            const type=(m[1].toLowerCase()==="masuk"||m[1]==="+")?"in":"out";let rest=m[2].trim();
              const am=rest.match(/^(\d[\d.,]*\s*(?:rb|ribu|k|jt|juta)?)(?=\s|$)/i);
                if(!am)return{err:"Nominal tidak terbaca. Contoh: keluar 25rb makan siang"};
                  const amount=parseAmt(am[1]);if(!(amount>0))return{err:"Nominal tidak valid."};
                    rest=rest.slice(am[0].length);let acc=accs[0];
                      const at=rest.match(/(^|\s)@(\S+)/);
                        if(at){const k=at[2].toLowerCase().replace(/[^a-z0-9]/g,"");
                            const f=accs.find(a=>a.name.toLowerCase().replace(/[^a-z0-9]/g,"").startsWith(k));
                                if(!f)return{err:"Akun tidak ditemukan. Akun yang ada: "+accs.map(a=>esc(a.name)).join(", ")};
                                    acc=f;rest=rest.replace(at[0],"");}
                                      let cat=null;const ht=rest.match(/(^|\s)#(\S+)/);
                                        if(ht){cat=(type==="in"?CI:CO).find(c=>c.toLowerCase().startsWith(ht[2].toLowerCase()))||null;rest=rest.replace(ht[0],"");}
                                          rest=rest.trim();return{type,amount,acc:acc.id,desc:rest,cat:cat||guessCat(rest,type)};
                                          }

                                          // --- akses Firebase Realtime Database dengan service account ---
                                          async function token(env){
  const sa=JSON.parse(env.SERVICE_ACCOUNT||"{}");
  if(!sa.client_email||!sa.private_key)throw new Error("SERVICE_ACCOUNT belum lengkap.");
  const now=Math.floor(Date.now()/1000),b=o=>b64u(btoa(JSON.stringify(o)));
  const head=b({alg:"RS256",typ:"JWT"}),claim=b({iss:sa.client_email,scope:"https://www.googleapis.com/auth/firebase.database https://www.googleapis.com/auth/userinfo.email",aud:"https://oauth2.googleapis.com/token",iat:now,exp:now+3600});
  const pem=sa.private_key.replace(/-----[^-]+-----|\s/g,"");
  const key=await crypto.subtle.importKey("pkcs8",Uint8Array.from(atob(pem),c=>c.charCodeAt(0)),{name:"RSASSA-PKCS1-v1_5",hash:"SHA-256"},false,["sign"]);
  const sig=new Uint8Array(await crypto.subtle.sign("RSASSA-PKCS1-v1_5",key,new TextEncoder().encode(head+"."+claim)));
  const jwt=head+"."+claim+"."+b64u(btoa(String.fromCharCode(...sig)));
  const r=await fetch("https://oauth2.googleapis.com/token",{method:"POST",headers:{"Content-Type":"application/x-www-form-urlencoded"},body:"grant_type=urn:ietf:params:oauth:grant-type:jwt-bearer&assertion="+jwt});
  const data=await r.json();
  if(!r.ok||!data.access_token)throw new Error("Google OAuth gagal: "+(data.error_description||data.error||r.status));
  return data.access_token;
}
async function load(env){
  if(!env.DB_URL||!env.OWNER_UID)throw new Error("DB_URL atau OWNER_UID belum diatur.");
  const tok=await token(env),base=env.DB_URL.replace(/\/+$/,"");
  const db=async(p,method="GET",body)=>{
    const hasBody=body!==undefined,r=await fetch(`${base}/fin/${encodeURIComponent(env.OWNER_UID)}${p}.json`,{
      method,headers:{Authorization:"Bearer "+tok,...(hasBody?{"Content-Type":"application/json"}:{})},
      body:hasBody?JSON.stringify(body):undefined
    });
    const raw=await r.text();let data=null;
    if(raw){try{data=JSON.parse(raw);}catch{throw new Error("Respons Firebase tidak valid.");}}
    if(!r.ok||(data&&typeof data==="object"&&data.error))throw new Error("Firebase Realtime Database gagal: "+(data?.error||r.status));
    return data;
  };
  const v=(await db(""))||{},arr=o=>Object.values(o||{});
  return{db,accs:arr(v.accounts),tx:arr(v.tx),savings:arr(v.savings),debts:arr(v.debts),bud:v.budgets||{}};
}

// --- perhitungan ---
                                                                    function bal(d,id){const a=d.accs.find(x=>x.id===id);let b=a?+a.opening||0:0;
                                                                      for(const t of d.tx){if(t.type==="in"&&t.acc===id)b+=t.amount;else if(t.type==="out"&&t.acc===id)b-=t.amount;else if(t.type==="tf"){if(t.acc===id)b-=t.amount;if(t.to===id)b+=t.amount;}else if(t.type==="sv_in"&&t.acc===id)b-=t.amount;else if(t.type==="sv_out"&&t.acc===id)b+=t.amount;}return b;}
                                                                      const accName=(d,id)=>(d.accs.find(a=>a.id===id)||{name:"?"}).name;
                                                                      const savName=(d,id)=>(d.savings.find(a=>a.id===id)||{name:"Tabungan"}).name;
                                                                      const savBalance=(d,s)=>((+s.current||0)+d.tx.filter(t=>t.type==="out"&&t.cat==="Tabungan"&&t.sub===s.name).reduce((n,t)=>n+(+t.amount||0),0)+d.tx.filter(t=>t.savingsId===s.id).reduce((n,t)=>n+(t.type==="sv_in"?(+t.amount||0):t.type==="sv_out"?-(+t.amount||0):0),0));
                                                                      const totalSav=d=>d.savings.reduce((n,s)=>n+savBalance(d,s),0);
                                                                      const sum=(l,ty)=>l.filter(t=>t.type===ty&&!(ty==="out"&&t.cat==="Tabungan")).reduce((s,t)=>s+t.amount,0);
                                                                      function spent(d,ym){const o={};for(const t of d.tx)if(t.type==="out"&&t.cat!=="Tabungan"&&t.date.startsWith(ym))o[t.cat]=(o[t.cat]||0)+t.amount;return o;}
                                                                      const saldoText=d=>d.accs.map(a=>`${esc(a.name)}: <b>${rp(bal(d,a.id))}</b>`).join("\n")+`\nTotal akun: <b>${rp(d.accs.reduce((s,a)=>s+bal(d,a.id),0))}</b>\nTotal tabungan: <b>${rp(totalSav(d))}</b>`;
                                                                      function recentTransactions(d,n=5){return [...(d.tx||[])].map((t,i)=>({t,i})).sort((a,b)=>(Number(b.t.createdAt)||Date.parse(b.t.date)||0)-(Number(a.t.createdAt)||Date.parse(a.t.date)||0)||b.i-a.i).slice(0,n).map(x=>x.t);}
const line=(d,t)=>`${t.type==="unknown"?"⚠️ Perlu pemeriksaan":t.type==="in"?"🟢 Masuk":t.type==="out"&&t.cat==="Tabungan"?"🏦 Setor tabungan":t.type==="out"?"🔴 Keluar":t.type==="tf"?"🔁 Transfer":t.type==="sv_in"?"🏦 Setor tabungan":t.type==="sv_out"?"🏦 Tarik tabungan":"⚠️ Perlu pemeriksaan"} <b>${rp(t.amount)}</b>, ${esc(t.desc||t.cat)} (${esc(t.cat||"Tanpa kategori")}, ${esc(accName(d,t.acc))}${t.savingsId?" • "+esc(savName(d,t.savingsId)):""}${t.type==="tf"?" ke "+esc(accName(d,t.to)):""})`;
                                                                      function latestTelegramTx(d){return d.tx.map((t,i)=>({t,i})).filter(x=>x.t.src==="telegram").sort((a,b)=>(Number(b.t.createdAt)||Date.parse(b.t.date)||0)-(Number(a.t.createdAt)||Date.parse(a.t.date)||0)||b.i-a.i)[0]?.t||null;}
                                                                      function budgetRows(d,ym){
                                                                        const budgets=d.bud||{};
                                                                        return Object.entries(budgets).filter(([key,limit])=>{
                                                                          const [cat,sub]=key.split("|");
                                                                          return +limit>0&&cat!=="Tabungan"&&(!sub||!(+budgets[cat]>0));
                                                                        }).map(([key,limit])=>{
                                                                          const [cat,sub]=key.split("|"),rows=d.tx.filter(t=>t.type==="out"&&t.cat===cat&&t.cat!=="Tabungan"&&t.date.startsWith(ym)&&(!sub||t.sub===sub));
                                                                          const actual=rows.reduce((n,t)=>n+(+t.amount||0),0);
                                                                          return{key,cat,sub,limit:+limit,actual,label:sub?cat+" · "+sub:cat};
                                                                        });
                                                                      }
                                                                      function budLines(d,ym){return budgetRows(d,ym).filter(x=>x.actual>=.8*x.limit).map(x=>`${x.actual>=x.limit?"🔴":"🟠"} ${esc(x.label)}: ${rp(x.actual)} dari ${rp(x.limit)} (${Math.round(x.actual/x.limit*100)}%)`);}
                                                                      function alertFor(d,t){
                                                                        if(t.type!=="out"||t.cat==="Tabungan")return"";
                                                                        const budgets=d.bud||{},month=t.date.slice(0,7),catLimit=+(budgets[t.cat]||0),subKey=t.cat+"|"+(t.sub||""),subLimit=+(budgets[subKey]||0);
                                                                        const sub=catLimit>0?"":t.sub,limit=catLimit||subLimit;if(!(limit>0))return"";
                                                                        const rows=d.tx.filter(x=>x.type==="out"&&x.cat===t.cat&&x.date.startsWith(month)&&(!sub||x.sub===sub));
                                                                        const after=rows.reduce((n,x)=>n+(+x.amount||0),0),before=after-t.amount,label=sub?t.cat+" · "+sub:t.cat;
                                                                        if(after>=limit&&before<limit)return `🔴 Anggaran <b>${esc(label)}</b> terlampaui: ${rp(after)} dari ${rp(limit)}.`;
                                                                        if(after>=.8*limit&&before<.8*limit)return `🟠 Anggaran <b>${esc(label)}</b> sudah ${Math.round(after/limit*100)}%: ${rp(after)} dari ${rp(limit)}.`;
                                                                        return"";
                                                                      }
                                                                      function summaryMonth(d,env){
                                                                              const ym=today(env).slice(0,7),mt=d.tx.filter(t=>t.date.startsWith(ym)),inc=sum(mt,"in"),out=sum(mt,"out");
                                                                                const top=Object.entries(spent(d,ym)).sort((a,b)=>b[1]-a[1]).slice(0,3),bl=budLines(d,ym);
                                                                                  const name=new Date(ym+"-01T00:00:00Z").toLocaleDateString("id-ID",{month:"long",year:"numeric",timeZone:"UTC"});
                                                                                    return `📊 <b>Ringkasan ${name}</b>\nPemasukan: <b>${rp(inc)}</b>\nPengeluaran: <b>${rp(out)}</b>\nSelisih: <b>${rp(inc-out)}</b>`+
                                                                                        (top.length?"\n\n<b>Pengeluaran terbesar</b>\n"+top.map(([c,v])=>`${esc(c)}: ${rp(v)}`).join("\n"):"")+(bl.length?"\n\n<b>Anggaran</b>\n"+bl.join("\n"):"")+"\n\n<b>Saldo akun dan tabungan</b>\n"+saldoText(d)+"\n\n<b>Rincian tabungan</b>\n"+(d.savings.length?d.savings.map(s=>`${esc(s.name)}: <b>${rp(savBalance(d,s))}</b>`).join("\n"):"Belum ada target tabungan");
                                                                                        }
                                                                                        function summaryToday(d,env){
                                                                                          const dt=today(env),l=d.tx.filter(t=>t.date===dt);
                                                                                            return `📅 <b>Ringkasan hari ini</b>\n${l.length} transaksi\nPemasukan: <b>${rp(sum(l,"in"))}</b>\nPengeluaran: <b>${rp(sum(l,"out"))}</b>`+(l.length?"\n\n"+l.map(t=>line(d,t)).join("\n"):"")+"\n\n<b>Saldo akun dan tabungan</b>\n"+saldoText(d)+"\n\n<b>Rincian tabungan</b>\n"+(d.savings.length?d.savings.map(s=>`${esc(s.name)}: <b>${rp(savBalance(d,s))}</b>`).join("\n"):"Belum ada target tabungan");
                                                                                            }
                                                                                            const HELP=`<b>Catat cepat</b>\nkeluar 25rb makan siang\nmasuk 5jt gaji @BCA\n-15000 parkir #Transportasi\n\n<b>Perintah</b>\n/saldo, /hariini, /ringkasan, /terakhir, /undo\n\nNominal: 25000, 25.000, 25rb, atau 1,5jt. @akun memilih akun, #kategori memilih kategori.\nTransfer: transfer 50rb dari @Tunai ke @BCA pindah saldo antar pocket.`;

                                                                                            const send=(env,chat,text)=>fetch(`https://api.telegram.org/bot${env.BOT_TOKEN}/sendMessage`,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({chat_id:chat,text,parse_mode:"HTML",disable_web_page_preview:true})});

                                                                                            async function handle(env,up){
                                                                                              const m=up.message;if(!m||!m.text)return;
                                                                                                const id=m.chat.id,text=m.text.trim(),first=text.toLowerCase().split(/\s+/)[0].replace(/@\w+$/,"");
                                                                                                  if(!env.CHAT_ID){if(first==="/start")await send(env,id,`Halo! Chat ID Anda: <code>${id}</code>\nSimpan sebagai secret CHAT_ID di Worker, lalu deploy ulang.`);return;}
                                                                                                    if(String(id)!==String(env.CHAT_ID))return;
                                                                                                      const say=t=>send(env,id,t);
                                                                                                        if(first==="/start"||first==="/bantuan"||first==="/help")return say("Halo! Saya mencatat keuangan Anda.\n\n"+HELP);
                                                                                                        const d=await load(env);
                                                                                                        switch(first){
                                                                                                            case "/saldo":return say("💰 <b>Saldo akun</b>\n"+saldoText(d));
                                                                                                                    case "/hariini":return say(summaryToday(d,env));
                                                                                                                        case "/ringkasan":return say(summaryMonth(d,env));
                                                                                                                            case "/terakhir":{const l=recentTransactions(d,5);return say(l.length?"🧾 <b>5 transaksi terakhir</b>\n"+l.map(t=>line(d,t)).join("\n"):"Belum ada transaksi.");}
                                                                                                                                case "/undo":{const l=latestTelegramTx(d);if(!l)return say("Tidak ada catatan dari Telegram yang bisa dibatalkan.");
                                                                                                                                      await d.db("/tx/"+l.id,"DELETE");return say("↩️ Dibatalkan: "+line(d,l));}
                                                                                                                                        }
                                                                                                                                          if(!d.accs.length)return say("Belum ada akun. Buat akun dulu di aplikasi web.");
                                                                                                                                            const p=parseTx(text,d.accs);
                                                                                                                                              if(!p)return say("Pesan tidak dikenali. Coba: <code>keluar 25rb makan siang</code>\nKetik /bantuan untuk daftar perintah.");
                                                                                                                                                if(p.err)return say("⚠️ "+p.err);
                                                                                                                                                  const t={id:uid(),date:today(env),type:p.type,acc:p.acc,to:p.to||"",cat:p.cat,desc:p.desc||p.cat,amount:p.amount,note:"",src:"telegram",createdAt:Date.now()};
                                                                                                                                                    await d.db("/tx/"+t.id,"PUT",t);d.tx.push(t);
                                                                                                                                                      const al=alertFor(d,t);
                                                                                                                                                        return say("✅ Tercatat\n"+line(d,t)+`\nSaldo ${esc(accName(d,t.acc))}: <b>${rp(bal(d,t.acc))}</b>`+(al?"\n\n"+al:""));
                                                                                                                                                        }

                                                                                                                                                        export default{
                                                                                                                                                          async fetch(req,env,ctx){
                                                                                                                                                              if(new URL(req.url).pathname!=="/telegram"||req.method!=="POST")return new Response("ok");
                                                                                                                                                                  if(!env.WEBHOOK_SECRET||req.headers.get("X-Telegram-Bot-Api-Secret-Token")!==env.WEBHOOK_SECRET)return new Response("forbidden",{status:403});
                                                                                                                                                                      let up;try{up=await req.json();}catch{return new Response("bad request",{status:400});}
                                                                                                                                                                      ctx.waitUntil(handle(env,up).catch(e=>console.error(e)));
                                                                                                                                                                          return new Response("ok");
                                                                                                                                                                            },
                                                                                                                                                                              async scheduled(ev,env,ctx){
                                                                                                                                                                                  if(!env.CHAT_ID)return;
                                                                                                                                                                                      ctx.waitUntil((async()=>{const d=await load(env);await send(env,env.CHAT_ID,summaryToday(d,env));})().catch(e=>console.error(e)));
                                                                                                                                                                                        }
                                                                                                                                                                                        };