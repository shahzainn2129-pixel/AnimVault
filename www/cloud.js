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
    x.com=+r.com;x.d=r.description;x.status=r.status;x.review=r.status!=='approved';x.note=r.review_note;items.push(x);paths[r.id]=r.asset_path;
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
    const row={creator:who(),title:g('ut'),category:g('uc'),tags:g('ug'),description:g('ud'),price,com:Math.max(price,+g('um')),preview_type:pre.type,preview_path:await up('previews',pre),asset_path:await up('assets',full)};
    const {data:made,error}=await sb.from('animations').insert(row).select().single();if(error)throw error;last=made;
    delete S.draft;await sync();go('Dashboard');result();
  }catch(e){toast(e.message)}
};
const b0=buy;buy=id=>id<1000?b0(id):toast('Payment system is not connected yet');
const d0=dl;dl=async id=>{if(id<1000)return d0(id);const {data,error}=await sb.storage.from('assets').download(paths[id]);if(error)return toast('Download not allowed');save(paths[id].split('/').pop(),data)};
function login(){
  const d=document.createElement('dialog');d.className='p c';d.style.width='min(340px,92vw)';
  d.innerHTML=user?`<h2>Account</h2><span>${esc(user.email)}</span><button class="o" value="out">Sign out</button><button value="tc">License and privacy</button><button value="x">Close</button>`:'<h2>Login</h2><input id="em" type="email" placeholder="Email" aria-label="Email"><input id="pa" type="password" placeholder="Password (6+)" aria-label="Password"><button class="o" value="in">Sign in</button><button value="up">Create account</button><button value="fp">Forgot password</button><button value="tc">License and privacy</button><button value="x">Close</button>';
  d.onclick=async e=>{const v=e.target.value;if(e.target.tagName!=='BUTTON')return;
    if(v==='x')return d.remove();
    if(v==='tc'){d.remove();return go('Legal')}
    if(v==='fp'){const m=$('em').value.trim();if(!m)return toast('Type your email first');const {error}=await sb.auth.resetPasswordForEmail(m,{redirectTo:'https://fabulous-monstera-697297.netlify.app'});return toast(error?error.message:'Reset link sent to your email')}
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
  +`<div class="p c"><h3>Withdraw money</h3><span class="m">Minimum $10. You receive a transaction ID when it is paid.</span><input id="wa" type="number" min="1" placeholder="Amount in USD" aria-label="Amount"><select id="wm" aria-label="Method"><option>Easypaisa</option><option>JazzCash</option><option>Bank account</option></select><input id="wn" placeholder="Account number and name" aria-label="Account"><button class="o" onclick="withdraw()">Request withdrawal</button></div>`
  +`<div class="p"><h3>Earnings by month</h3><div class="r" style="align-items:flex-end;flex-wrap:nowrap;margin-top:12px">${months.map(([n,v])=>`<div class="c" style="flex:1;align-items:center;gap:6px"><div style="width:60%;height:${4+v/max*140}px;border-radius:8px;background:#ea580c"></div><span class="m">${n}</span></div>`).join('')}</div></div>`
  +list('Your animations',mine.map(x=>{const s=sales.filter(y=>y.animation_id===x.id);return [esc(x.t),x.status==='rejected'?'Rejected: '+esc(x.note):x.review?'In review':'Published',amt(total(s)),s.length+' sales']}),'You have not uploaded anything yet.')
  +list('Recent sales',sales.slice(0,10).map(s=>[esc(s.title),esc(s.license)+' license',amt(s.amount),day(s.created_at)]),'No sales yet.')
  +list('Withdrawals',outs.map(o=>[esc(o.method),esc(o.account),amt(o.amount),esc(o.status)+(o.reference?' · Ref '+esc(o.reference):'')+' · '+day(o.created_at)]),'No withdrawal requests yet.');
};
async function withdraw(){
  const {error}=await sb.rpc('request_payout',{amt:+$('wa').value,pay_method:$('wm').value,pay_account:$('wn').value.trim()});
  if(error)return toast(error.message);
  await money$();toast('Request sent');
}

sb.auth.onAuthStateChange(ev=>{if(ev!=='PASSWORD_RECOVERY')return;
  const d=document.createElement('dialog');d.className='p c';d.innerHTML='<h2>New password</h2><input id="np" type="password" placeholder="At least 6 characters" aria-label="New password"><button class="o">Save password</button>';
  d.querySelector('button').onclick=async()=>{const {error}=await sb.auth.updateUser({password:$('np').value});if(error)return toast(error.message);d.remove();toast('Password changed')};
  document.body.append(d);d.showModal()});

// ---- Sign up and admin ----
let isAdmin=false,adm=null;
const who=()=>user?.user_metadata?.name||user?.email.split('@')[0];
function box(html,onClick){const d=document.createElement('dialog');d.className='p c';d.style.width='min(340px,92vw)';d.innerHTML=html;d.onclick=e=>{const b=e.target.closest('button');if(b)onClick(b.value,d)};document.body.append(d);d.showModal();return d}
const inp=(id,ph,type='text')=>`<input id="${id}" type="${type}" placeholder="${ph}" aria-label="${ph}">`;
function signup(){box('<h2>Create account</h2>'+inp('sn','Full name')+inp('se','Email','email')+inp('sp','Password (6+ characters)','password')+inp('sc','Confirm password','password')+'<label class="r"><input id="st" type="checkbox">I accept the license and privacy terms</label><button class="o" value="go">Sign up</button><button value="tc">Read terms</button><button value="x">Close</button>',async(v,d)=>{
  if(v==='x')return d.remove();if(v==='tc'){d.remove();return go('Legal')}
  const name=$('sn').value.trim(),email=$('se').value.trim(),password=$('sp').value;
  if(!name||!email)return toast('Enter your name and email');
  if(password.length<6||password!==$('sc').value)return toast('Passwords must match, 6+ characters');
  if(!$('st').checked)return toast('Please accept the terms');
  const {data,error}=await sb.auth.signUp({email,password,options:{data:{name},emailRedirectTo:'https://fabulous-monstera-697297.netlify.app'}});
  if(error)return toast(error.message);
  d.remove();if(!data.session)return verify(email);await sync();await refresh();toast('Welcome, '+name)})}
async function refresh(){isAdmin=user?!!(await sb.rpc('is_admin')).data:false;await money$()}
login=()=>{
  if(user)return box(`<h2>${esc(who())}</h2><span class="m">${esc(user.email)}</span>${isAdmin?'<button class="o" value="ad">Admin panel</button>':''}<button value="rc">Receipts</button><button value="tc">License and privacy</button><button value="out">Sign out</button><button value="x">Close</button>`,async(v,d)=>{d.remove();if(v==='ad')return openAdmin();if(v==='rc')return openReceipts();if(v==='tc')return go('Legal');if(v==='out'){await sb.auth.signOut();try{localStorage.removeItem('av2')}catch(_){}location.reload()}});
  box('<h2>Login</h2>'+inp('em','Email','email')+inp('pa','Password','password')+'<button class="o" value="in">Sign in</button><button value="su">Create new account</button><button value="fp">Forgot password</button><button value="x">Close</button>',async(v,d)=>{
    if(v==='x')return d.remove();if(v==='su'){d.remove();return signup()}
    const email=$('em').value.trim();
    if(v==='fp'){if(!email)return toast('Type your email first');const {error}=await sb.auth.resetPasswordForEmail(email,{redirectTo:'https://fabulous-monstera-697297.netlify.app'});return toast(error?error.message:'Reset link sent')}
    const {error}=await sb.auth.signInWithPassword({email,password:$('pa').value});
    if(error){if(/not confirmed/i.test(error.message)){d.remove();sb.auth.resend({type:'signup',email});return verify(email)}return toast(error.message)}d.remove();await sync();await refresh()})};
av.onclick=()=>login();
async function openAdmin(){const {data,error}=await sb.rpc('admin_overview');if(error)return toast(error.message);adm=data;go('Admin')}
async function act(fn,args){const {error}=await sb.rpc(fn,args);if(error)return toast(error.message);await openAdmin();await sync();toast('Done')}
const row=(a,b,btns)=>`<div style="padding:11px 0;border-bottom:1px solid #f1f1f3"><b>${a}</b><div class="m">${b}</div><div class="r" style="margin-top:8px">${btns}</div></div>`;
V.Admin=()=>{if(!adm)return head('Admin panel','Admins only');
  return head('Admin panel','Manage sales, withdrawals and animations')
  +`<div class="r">${[['Users',adm.users],['Animations',adm.animations.length],['Sales value',amt(adm.revenue)]].map(([a,b])=>`<div class="p kpi"><div class="m">${a}</div><h2>${b}</h2></div>`).join('')}</div>`
  +`<div class="p"><h3>Withdrawal requests</h3>${adm.payouts.map(o=>row(esc(o.email)+' · '+amt(o.amount),esc(o.method)+' · '+esc(o.account)+' · '+esc(o.status),o.status==='pending'?`<input id="tx${o.id}" placeholder="Transaction ID" aria-label="Transaction ID"><button class="o" onclick="act('admin_set_payout',{pid:${o.id},new_status:'paid',ref:$('tx${o.id}').value})">Mark paid</button><button onclick="act('admin_set_payout',{pid:${o.id},new_status:'rejected'})">Reject</button>`:'')).join('')||'<p class="m">No requests yet.</p>'}</div>`
  +`<div class="p c"><h3>Record a sale</h3><span class="m">Use only after you have received the money.</span>${inp('be','Buyer email','email')}<select id="ba" aria-label="Animation">${adm.animations.map(a=>`<option value="${a.id}">${esc(a.title)}</option>`).join('')}</select><select id="bl" aria-label="License"><option>Personal</option><option>Commercial</option></select><button class="o" onclick="act('admin_record_sale',{buyer_email:$('be').value,aid:+$('ba').value,lic:$('bl').value})">Record sale and unlock</button></div>`
  +`<div class="p"><h3>Animations</h3>${adm.animations.map(a=>row(esc(a.title),esc(a.creator)+' · '+money(a.price)+(a.hidden?' · Hidden':''),`<button onclick="act('admin_set_hidden',{aid:${a.id},hide:${!a.hidden}})">${a.hidden?'Show':'Hide'}</button>`)).join('')||'<p class="m">No uploads yet.</p>'}</div>`};
setTimeout(refresh,1200);

// ---- Review, commission, receipts, checkout ----
const disc=V.Discover;V.Discover=()=>{const all=items;items=all.filter(x=>!x.status||x.status==='approved');try{return disc()}finally{items=all}};
let fee=null,recs=[];
const panel=V.Admin;
openAdmin=async()=>{const a=await sb.rpc('admin_overview'),f=await sb.rpc('admin_commission');if(a.error||f.error)return toast((a.error||f.error).message);adm=a.data;fee=f.data;await sync();go('Admin')};
V.Admin=()=>{if(!adm||!fee)return panel();const wait=items.filter(x=>x.status==='review');
  return panel()+`<div class="p c"><h3>Company commission</h3><span class="m">Earned so far: ${amt(fee.earned)}</span><label>Commission %<input id="cm" type="number" min="0" max="90" value="${fee.rate}"></label><button onclick="act('admin_commission',{pct:+$('cm').value})">Save commission</button></div>`
  +`<div class="p c"><h3>Waiting for review (${wait.length})</h3>${wait.map(x=>`<div class="c" style="border-bottom:1px solid #ececef;padding-bottom:14px">${art(x,190)}<b>${esc(x.t)} · ${esc(x.by)}</b><button onclick="seeFile(${x.id})">Download full file to check</button><label>Personal price $<input id="rp${x.id}" type="number" min="0" value="${x.price}"></label><label>Commercial price $<input id="rc${x.id}" type="number" min="0" value="${x.com}"></label><input id="rn${x.id}" placeholder="Note to creator" aria-label="Note"><div class="r"><button class="o" onclick="review(${x.id},true)">Approve</button><button onclick="review(${x.id},false)">Reject</button></div></div>`).join('')||'<p class="m">Nothing to review.</p>'}</div>`};
const review=(id,ok)=>act('admin_review',{aid:id,approve:ok,p:+$('rp'+id).value,c:+$('rc'+id).value,note:$('rn'+id).value});
async function seeFile(id){const {data,error}=await sb.storage.from('assets').download(paths[id]);if(error)return toast(error.message);save(paths[id].split('/').pop(),data)}
async function openReceipts(){const {data,error}=await sb.rpc('my_receipts');if(error)return toast(error.message);recs=data||[];go('Receipts')}
const no=r=>'AV-'+String(r.receipt_no).padStart(5,'0');
V.Receipts=()=>head('Receipts','Record of every purchase and sale')+(recs.map((r,i)=>`<div class="p c" style="gap:6px"><div class="r" style="justify-content:space-between"><b>${no(r)}</b><span class="tag2">${r.role}</span></div><div>${esc(r.title)} · ${r.license} license</div><div class="m">${new Date(r.created_at).toLocaleString('en-GB')}</div><div class="r" style="justify-content:space-between"><span>Total paid</span><b>${amt(r.amount)}</b></div>${r.commission==null?'':`<div class="r" style="justify-content:space-between"><span>Company commission</span><span>${amt(r.commission)}</span></div><div class="r" style="justify-content:space-between"><span>Creator share</span><span>${amt(r.seller_amount)}</span></div>`}<button onclick="receiptPdf(${i})">Download receipt PDF</button></div>`).join('')||'<div class="p">No receipts yet.</div>');
function receiptPdf(i){if(!window.jspdf)return toast('PDF library did not load');const r=recs[i],d=new jspdf.jsPDF();d.setFontSize(20);d.text('AnimVault - Receipt '+no(r),14,22);d.setFontSize(12);
  const l=['Date: '+new Date(r.created_at).toLocaleString('en-GB'),'Item: '+r.title,'License: '+r.license,'Total paid: '+amt(r.amount)];if(r.commission!=null)l.push('Company commission: '+amt(r.commission),'Creator share: '+amt(r.seller_amount));
  l.forEach((t,n)=>d.text(t,14,40+n*10));save(no(r)+'.pdf',d.output('blob'))}
const demoBuy=buy;buy=id=>{if(id<1000)return demoBuy(id);if(!user)return login();const x=items.find(i=>i.id===id);
  box(`<h2>Checkout</h2><div class="r" style="justify-content:space-between"><span>${esc(x.t)}</span><b>${money(x[lic])}</b></div><span class="m">${lic==='com'?'Commercial':'Personal'} license</span><button class="o" disabled style="opacity:.5">Pay by card</button><span class="m">Card payment is not active yet. No money has been taken.</span><button value="x">Close</button>`,(v,d)=>d.remove())};

// ---- Email code and automatic review result ----
let last=null;
function result(){if(!last)return;box(last.status==='approved'?`<h2>Approved</h2><span>${esc(last.title)} is now live.</span><b>${+last.price?'Personal '+money(+last.price)+' · Commercial '+money(+last.com):'Free'}</b>${+last.price?'<span class="m">Company commission 20% by default. The rest is yours.</span>':''}<button class="o" value="x">OK</button>`:`<h2>Rejected</h2><span>${esc(last.review_note)}</span><button class="o" value="x">OK</button>`,(v,d)=>d.remove())}
function verify(email){box(`<h2>Verify your email</h2><span class="m">We sent a message to ${esc(email)}. Enter the code from it.</span><input id="vc" inputmode="numeric" autocomplete="one-time-code" placeholder="Code" aria-label="Verification code"><button class="o" value="ok">Verify</button><button value="re">Send again</button><button value="x">Close</button>`,async(v,d)=>{
  if(v==='x')return d.remove();
  if(v==='re'){const {error}=await sb.auth.resend({type:'signup',email});return toast(error?error.message:'Sent again')}
  const {error}=await sb.auth.verifyOtp({email,token:$('vc').value.trim(),type:'signup'});
  if(error)return toast(error.message);d.remove();await sync();await refresh();toast('Email verified')})}
const up0=V.Upload;V.Upload=()=>up0().replace(/Personal price in USD \(0 = free\)/,'Enter 0 for free, or 1 for paid (app sets the price)').replace('<label style="flex:1">Commercial price','<label style="display:none">Commercial price').replace('Publish animation</button>','Submit for automatic review</button>');
