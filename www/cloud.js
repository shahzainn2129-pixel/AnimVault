const sb=supabase.createClient('https://jhjidbbrkdmwffihtppv.supabase.co','sb_publishable_HSvDCKVWe4E1XWWaEgemkw_Q_NEXW-A');
let user=null;const paths={};
async function sync(){
  user=(await sb.auth.getSession()).data.session?.user||null;
  document.querySelector('.av').textContent=user?user.email[0].toUpperCase():'Login';
  items=items.filter(x=>x.id<1000&&x.by!=='You');
  if(user)items.forEach(x=>x.mine=false);
  for(const k in S.owned)if(k>=1000)delete S.owned[k];
  const {data,error}=await sb.from('animations').select('*').order('id',{ascending:false});
  if(error)return toast('Database: '+error.message);
  const buys=user?(await sb.from('purchases').select('*')).data||[]:[];
  for(const r of data){
    const x=mk(r.id,r.title,r.creator,r.category,r.tags,+r.price,'o',270,200,r.owner===user?.id);
    x.com=+r.com;x.d=r.description;items.push(x);paths[r.id]=r.asset_path;
    files[r.id]={url:sb.storage.from('previews').getPublicUrl(r.preview_path).data.publicUrl,type:r.preview_type};
    const b=buys.find(p=>p.animation_id===r.id);if(b||x.mine)S.owned[r.id]=b?b.license:'Commercial';
  }
  if(user){const st=(await sb.from('user_state').select('data').maybeSingle()).data;if(st)S.boards=st.data}
  keep();render();
}
const push=()=>user&&sb.from('user_state').upsert({user_id:user.id,data:S.boards}).then(({error})=>error&&toast(error.message));
const t0=toggle;toggle=id=>{t0(id);push()};const a0=addBoard;addBoard=()=>{a0();push()};
const u0=V.Upload;V.Upload=()=>u0().replace('<label style="flex:1">Title','<label>Full asset file (required if paid, max 50 MB)<input id="af" type="file"></label><label style="flex:1">Title');
publish=async()=>{
  if(!user)return login();
  const g=i=>$(i).value.trim(),pre=$('uf').files[0],price=Math.max(0,+g('up')),full=$('af').files[0]||(price?null:pre);
  if(!g('ut')||!pre)return toast('Add a title and a preview file');
  if(!full)return toast('Paid items need a separate full file');
  toast('Uploading…');
  const up=async(bucket,f)=>{const p=user.id+'/'+crypto.randomUUID()+'.'+f.name.split('.').pop().replace(/\W/g,'');const {error}=await sb.storage.from(bucket).upload(p,f);if(error)throw error;return p};
  try{
    const row={creator:user.email.split('@')[0],title:g('ut'),category:g('uc'),tags:g('ug'),description:g('ud'),price,com:Math.max(price,+g('um')),preview_type:pre.type,preview_path:await up('previews',pre),asset_path:await up('assets',full)};
    const {error}=await sb.from('animations').insert(row);if(error)throw error;
    delete S.draft;await sync();go('Discover');toast('Published');
  }catch(e){toast(e.message)}
};
const b0=buy;buy=id=>id<1000?b0(id):toast('Payment system is not connected yet');
const d0=dl;dl=async id=>{if(id<1000)return d0(id);const {data,error}=await sb.storage.from('assets').download(paths[id]);if(error)return toast('Download not allowed');save(paths[id].split('/').pop(),data)};
function login(){
  const d=document.createElement('dialog');d.className='p c';d.style.width='min(340px,92vw)';
  d.innerHTML=user?`<h2>Account</h2><span>${esc(user.email)}</span><button class="o" value="out">Sign out</button><button value="x">Close</button>`:'<h2>Login</h2><input id="em" type="email" placeholder="Email" aria-label="Email"><input id="pa" type="password" placeholder="Password (6+)" aria-label="Password"><button class="o" value="in">Sign in</button><button value="up">Create account</button><button value="x">Close</button>';
  d.onclick=async e=>{const v=e.target.value;if(e.target.tagName!=='BUTTON')return;
    if(v==='x')return d.remove();
    if(v==='out'){await sb.auth.signOut();try{localStorage.removeItem('av2')}catch(_){}return location.reload()}
    const c={email:$('em').value,password:$('pa').value};
    const {data,error}=v==='in'?await sb.auth.signInWithPassword(c):await sb.auth.signUp(c);
    if(error)return toast(error.message);
    if(!data.session)return toast('Check your email to confirm, then sign in');
    d.remove();sync()};
  document.body.append(d);d.showModal();
}
const av=document.querySelector('.av');av.style.cursor='pointer';av.style.minWidth='40px';av.style.width='auto';av.style.padding='0 10px';av.onclick=login;
sync();

// ---- Earnings and withdrawals ----
let sales=[],outs=[];
const amt=n=>'$'+(+n).toFixed(2),total=l=>l.reduce((t,x)=>t+Number(x.amount),0),day=d=>new Date(d).toLocaleDateString('en-GB',{day:'numeric',month:'short'});
async function money$(){
  sales=[];outs=[];if(!user)return render();
  const a=await sb.rpc('my_sales'),b=await sb.from('payouts').select('*').order('id',{ascending:false});
  if(a.error||b.error)toast((a.error||b.error).message);
  sales=a.data||[];outs=b.data||[];render();
}
sb.auth.onAuthStateChange(()=>setTimeout(money$,800));
function wallet(earned,paid,wait){
  return `<div class="c" style="background:linear-gradient(135deg,#ea580c,#9a3412);color:#fff;border-radius:18px;padding:20px;gap:12px"><div><div style="opacity:.85;font-size:12.5px">Available balance</div><div style="font-size:34px;font-weight:800">${amt(earned-paid-wait)}</div></div><div class="r" style="justify-content:space-between">${[['Total earned',earned],['Pending',wait],['Withdrawn',paid]].map(([n,v])=>`<div><div style="opacity:.8;font-size:11.5px">${n}</div><b>${amt(v)}</b></div>`).join('')}</div></div>`;
}
const list=(title,rows,empty)=>`<div class="p"><h3>${title}</h3>${rows.length?rows.map(([a,b,c,d])=>`<div class="r" style="justify-content:space-between;flex-wrap:nowrap;padding:11px 0;border-bottom:1px solid #f1f1f3"><div><b>${a}</b><div class="m">${b}</div></div><div style="text-align:right"><b>${c}</b><div class="m">${d}</div></div></div>`).join(''):`<p class="m">${empty}</p>`}</div>`;
const sample=V.Dashboard;
V.Dashboard=()=>{
  const title='<div><h1>Creator dashboard</h1><div class="m">';
  if(!user)return sample().replace('</div></div>','</div></div>'+wallet(637.02,0,0)+'<button class="o" onclick="login()">Login to see your own earnings</button>');
  const mine=items.filter(x=>x.mine),earned=total(sales),paid=total(outs.filter(o=>o.status==='paid')),wait=total(outs.filter(o=>o.status==='pending'));
  const months=[...Array(6)].map((_,i)=>{const d=new Date();d.setDate(1);d.setMonth(d.getMonth()-5+i);return [d.toLocaleString('en',{month:'short'}),total(sales.filter(s=>{const x=new Date(s.created_at);return x.getMonth()===d.getMonth()&&x.getFullYear()===d.getFullYear()}))]});
  const max=Math.max(1,...months.map(m=>m[1]));
  return title+'Your listings, sales and earnings</div></div>'+wallet(earned,paid,wait)
  +`<div class="p c"><h3>Withdraw money</h3><input id="wa" type="number" min="1" placeholder="Amount in USD" aria-label="Amount"><select id="wm" aria-label="Method"><option>Easypaisa</option><option>JazzCash</option><option>Bank account</option></select><input id="wn" placeholder="Account number and name" aria-label="Account"><button class="o" onclick="withdraw()">Request withdrawal</button></div>`
  +`<div class="p"><h3>Earnings by month</h3><div class="r" style="align-items:flex-end;flex-wrap:nowrap;margin-top:12px">${months.map(([n,v])=>`<div class="c" style="flex:1;align-items:center;gap:6px"><div style="width:60%;height:${4+v/max*140}px;border-radius:8px;background:#ea580c"></div><span class="m">${n}</span></div>`).join('')}</div></div>`
  +list('Your animations',mine.map(x=>{const s=sales.filter(y=>y.animation_id===x.id);return [esc(x.t),'Published',amt(total(s)),s.length+' sales']}),'You have not uploaded anything yet.')
  +list('Recent sales',sales.slice(0,10).map(s=>[esc(s.title),esc(s.license)+' license',amt(s.amount),day(s.created_at)]),'No sales yet.')
  +list('Withdrawals',outs.map(o=>[esc(o.method),esc(o.account),amt(o.amount),esc(o.status)+' · '+day(o.created_at)]),'No withdrawal requests yet.');
};
async function withdraw(){
  const {error}=await sb.rpc('request_payout',{amt:+$('wa').value,pay_method:$('wm').value,pay_account:$('wn').value.trim()});
  if(error)return toast(error.message);
  await money$();toast('Request sent');
}
