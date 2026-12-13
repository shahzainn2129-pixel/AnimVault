const sb=supabase.createClient('https://jhjidbbrkdmwffihtppv.supabase.co','sb_publishable_qYBxsLrpVkRCs7learwgRA_0S1WSw4V');
let user=null;const paths={};
async function sync(){
  user=(await sb.auth.getSession()).data.session?.user||null;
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
  document.querySelector('.av').textContent=user?user.email[0].toUpperCase():'Login';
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
