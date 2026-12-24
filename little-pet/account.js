(() => {
  'use strict';
  const $ = id => document.getElementById(id);
  const message = text => { $('message').textContent=text; };
  const show = ids => {
    for (const id of ['emailForm','codeForm','check','leave','buy','tax']) $(id).hidden=!ids.includes(id);
  };
  let teacher='',account='',busy=false;
  const url=new URL(location.href);
  const link=url.searchParams.get('_ptxn');
  if(url.search)history.replaceState(null,'','/little-pet/');
  let resume=link&&/^txn_[a-z0-9]{26}$/.test(link)&&url.searchParams.size===1?link:null;
  function locked(messageText='Use your teacher email to open your classroom on this device.') {
    account='';message(messageText);show(['emailForm']);
    $('codeForm').reset();
  }
  const request=(data,signal)=>fetch('/little-pet/api',{method:'POST',cache:'no-store',redirect:'error',
    headers:{'Content-Type':'application/json','X-Little-Pet':'1',...(account?{'X-Pet-Account':account}:{})},
    body:JSON.stringify(data),signal:signal||AbortSignal.timeout(32000)});
  async function command(data) {
    const r=await request(data);
    const info=await r.json();
    if(!r.ok)throw Object.assign(Error(info.error||'Please try again.'),{status:r.status});
    return info;
  }
  async function run(fn) {
    if(busy)return;
    busy=true;
    const controls=[...document.querySelectorAll('#gate button,#gate input')];
    controls.forEach(elem=>elem.disabled=true);
    try { await fn(); }
    catch(e) {
      if(e.status===401)locked();
      else {
        message(e.status?e.message:'The connection was interrupted. Please try again.');
        if($('emailForm').hidden&&$('codeForm').hidden)show(account?['check','leave']:['check']);
      }
    } finally {
      controls.forEach(elem=>elem.disabled=false);
      busy=false;
    }
  }
  async function logout() {
    await command({action:'logout'});
    location.replace('/little-pet/');
  }
  async function loadBoard() {
    message('Opening your classroom…');show(['leave']);
    const data=await command({action:'open'});
    if(!data.script||!data.css)throw Error();
    const style=document.createElement('style');
    window.petMedia=path=>{
      const link=Object.hasOwn(data.media,path)&&data.media[path];
      if(!link)throw Error('Missing Little Pet artwork');
      return link;
    };
    style.textContent=data.css.replace(/\/little-pet\/media\/([a-zA-Z0-9_./-]+)/g,(_,path)=>window.petMedia(path));
    document.head.append(style);
    window.littlePetPond=async options=>{
      const op=options.method==='POST'?{action:'save',...JSON.parse(options.body)}:{action:'read'};
      const r=await request(op,options.signal);
      if(r.status===401||r.status===403){
        location.replace('/little-pet/');
        throw Error('Please sign in again.');
      }
      return r;
    };
    window.littlePetExit=async()=>{
      try {await logout()}catch{alert('Sign-out could not finish. Reconnect and try again before leaving the board.')}
    };
    const scriptURL=URL.createObjectURL(new Blob([data.script],{type:'text/javascript'}));
    try {
      $('gate').hidden=true;$('display').hidden=false;
      await import(scriptURL);
      $('emailForm').reset();$('codeForm').reset();teacher='';
    } catch(e) {
      style.remove();$('gate').hidden=false;$('display').hidden=true;throw e;
    } finally {URL.revokeObjectURL(scriptURL)}
  }
  async function restore(){
    const v=await command({action:'restore'});
    account=v.account;
    if(v.owned){await loadBoard();return}
    const buy=v.sales&&(!v.pending||v.resumable===true)&&[699,999].includes(v.cents);
    show(buy?['buy','tax','check','leave']:['check','leave']);
    $('buy').textContent=(v.sandbox?'Sandbox test purchase':v.pending?'Resume checkout':'Buy Little Pet')+' · $'+(v.cents/100).toFixed(2)+' USD';
    message(v.pending?(buy?'You have an unfinished order. If you just paid, check your purchase again in a moment.':
      'We’re confirming your existing order. Check again shortly or contact support with your order number. No additional payment is needed.'):
      buy?'Your teacher account is ready. Already purchased? Check that you used the same email.':
      'Little Pet is coming soon. Sales are closed. If you already own it, check that you used the same email.');
    if(resume&&v.pending&&buy){const txn=resume;resume=null;await checkout(txn)}
  }
  let initialized=false;
  async function checkout(txn) {
    message('Checking your order…');
    const v=await command({action:'begin',...(txn?{txn}:{})});
    if(!window.Paddle){
      await new Promise((resolve,reject)=>{
        const s=document.createElement('script');
        s.src='https://cdn.paddle.com/paddle/v2/paddle.js';
        s.onload=resolve;s.onerror=reject;document.head.append(s);
      });
    }
    if(!initialized){
      if(v.token.startsWith('test_'))window.Paddle.Environment.set('sandbox');
      window.Paddle.Initialize({token:v.token,eventCallback:event=>{
        if(event.name==='checkout.completed'||event.name==='checkout.closed')location.replace('/little-pet/');
        if(event.name==='checkout.error')message('Please check your purchase before trying again.');
      }});
      initialized=true;
    }
    window.Paddle.Checkout.open({transactionId:v.txn,settings:{displayMode:'overlay',showAddDiscounts:false,
      successUrl:location.origin+'/little-pet/'}});
    message('Finish your purchase with Paddle. We’ll confirm your order before opening the classroom.');
  }
  $('emailForm').onsubmit=e=>{
    e.preventDefault();teacher=$('emailForm').elements.email.value.trim().toLowerCase();
    run(async()=>{await command({action:'email',email:teacher});show(['codeForm']);
      message('Enter the code from your latest One Little Teacher email. If it’s missing, check your spam folder.');
      setTimeout(()=>$('codeForm').elements.code.focus(),0)});
  };
  $('codeForm').onsubmit=e=>{
    e.preventDefault();const code=$('codeForm').elements.code.value;
    run(async()=>{await command({action:'verify',email:teacher,code});show(['check','leave']);await restore()});
  };
  $('back').onclick=()=>locked();
  $('leave').onclick=()=>run(logout);
  $('check').onclick=()=>run(restore);
  $('buy').onclick=()=>run(()=>checkout());
  window.addEventListener('pageshow',e=>{if(e.persisted)location.reload()});
  run(restore);
})();
