// Dedicated Paddle destination on the approved store domain. No account data,
// preview URLs, or credentials belong here. A URL alone never opens a sale.
export const config = { path: ["/products/little-labels-checkout", "/products/little-labels-checkout/"] }
const store='https://onelittleteacher.com'
// Only a Paddle transaction or campaign attribution is meaningful at checkout.
// A query string cannot choose a price, an environment, or an account.
function checkoutLink(url){
 const seen=new Set()
 let transaction=''
 for(const [key,value] of url.searchParams){
  if(seen.has(key))return null
  seen.add(key)
  if(key==='_ptxn'){
   if(!/^txn_[0-9a-hjkmnp-tv-z]{26}$/.test(value))return null
   transaction=value
  }else if(!/^utm_(source|medium|campaign|term|content|id)$/.test(key)||value.length>250)return null
 }
 return transaction
}

// Read the selected offer from the customer service. URL parameters, checkout
// callbacks and the test service are never sources of access or a payment price.
const customerPayments='https://ctmqvbsjliinlddfolti.supabase.co/functions/v1/little-labels-paddle'
export async function liveOffer(read,transaction=''){
 try{
  const response=await read(customerPayments+(transaction?'?_ptxn='+encodeURIComponent(transaction):''),{method:'GET'})
  if(!response.ok)return null
  const info=await response.json()
  if((transaction && info?.transaction!==transaction) || info?.ready!==true || !['intro','regular'].includes(info.offer) ||
     typeof info.token!=='string'||!/^live_[a-zA-Z0-9_-]{10,}$/.test(info.token) ||
     typeof info.price!=='string'||!/^pri_[0-9a-hjkmnp-tv-z]{26}$/.test(info.price))return null
  return {price:info.price,token:info.token,offer:info.offer,linked:!!transaction}
 }catch{return null}
}


function paymentPage(offer,signIn,nonce,unavailable){
 const ready=!!offer, intro=offer?.offer==='intro'
 const amount=intro?'$6.99':'$9.99'
 return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex,nofollow">
<title>Little Labels checkout | One Little Teacher</title>
<link rel="stylesheet" href="/assets/little-labels.css">
<style>
#buy,.resume{display:flex;justify-content:space-between;width:100%;gap:10px;margin:14px 0 10px;padding:15px 18px;border:none;border-radius:13px;background:#265e4f;color:white;text-decoration:none;font:inherit;font-weight:700;cursor:pointer}
#buy:disabled{opacity:.6}#buy[hidden],.resume[hidden]{display:none}
#buy:focus-visible{outline:3px solid #a66220;outline-offset:4px}#buy:hover,.resume:hover{background:#144439;color:white}
</style>
</head>
<body>
<header>
  <a href="/"><img src="/assets/homepage/olt-logo.png" width="205" height="46" alt="One Little Teacher"></a>
  <nav aria-label="Main"><a href="/">Home</a><a href="mailto:support@onelittleteacher.com">Get help</a></nav>
</header>
<main>
<section>
  <p class="tag">Classroom tools · ${ready?"Lifetime access":unavailable?"Purchase help":"Coming soon"}</p>
  <h1>Little Labels</h1>
  <p class="lead">Turn a photo of what’s in the bin into a label children can recognize.</p>
  <p class="detail">Snap a picture or paste one from your computer. Let Little Labels suggest a name, remove the background and add Spanish. Edit either line right on the label before you print.</p>
  <figure><img src="/assets/little-labels-blocks.jpg" alt="Colorful classroom building blocks"><figcaption>Blocks<span lang="es">Bloques</span></figcaption></figure>
</section>
<aside aria-labelledby="pricing">
  ${!ready?`<h2 id="pricing">Little Labels checkout</h2>
  <p class="note" role="status">${unavailable?'This checkout link is unavailable. Check your receipt before trying again.':'The new edition isn’t on sale yet. No payment can be taken on this page.'}</p>
  ${signIn?`<p><a href="${signIn}">Sign in with your receipt email</a></p>`:''}
  <p>Already have a receipt? Please don’t pay again. <a href="mailto:support@onelittleteacher.com">Get help with your purchase</a>.</p>
  <p><a href="/products/little-labels">See pricing and what’s included</a></p>`:
  `<h2 id="pricing">Lifetime access</h2>
  <p class="offer">${intro?'Introductory price':'One-time purchase'}</p>
  <strong>${amount}</strong> USD
  <p class="reg">Applicable tax is added at checkout. No subscription.</p>
  <p>One educator and classroom helpers. Sign in after checkout with the email on your receipt.</p>
  ${offer.linked?'':`<button type="button" id="buy" disabled>Buy Little Labels <b>${amount}</b></button>`}
  <p role="status" class="note" id="status">${offer.linked?'Opening your Paddle checkout…':'Secure checkout through Paddle.'}</p>
  <a id="continue" href="${signIn}">Sign in with your purchase email</a>
  <noscript>Turn on JavaScript to open checkout.</noscript>`}
 </aside>
</main>
<footer>
  <p><b>Already have the original edition?</b> <a href="https://melinahargrove-droid.github.io/Early-eagle-label-maker/">Open Little Labels</a> and sign in with your purchase email.</p>
  <nav aria-label="Little Labels information">
    <a href="/products/little-labels">Pricing</a>
    <a href="/products/little-labels-terms">Terms of Service</a>
    <a href="/products/little-labels-privacy">Privacy Policy</a>
    <a href="/products/little-labels-refunds">Refund Policy</a>
  </nav>
  <p>One Little Teacher · <a href="mailto:support@onelittleteacher.com">support@onelittleteacher.com</a></p>
</footer>
${ready?script(offer,nonce):''}</body>
</html>`
}

function script({token,price,linked},nonce){
 // Paddle.js opens the existing transaction on initialization for _ptxn.
 // Never open an additional cart, expose a secret, or grant access in this callback.
 return `<script nonce="${nonce}">
 const buy=document.getElementById('buy'), next=document.getElementById('continue')
 const note=document.getElementById('status')
 const options={displayMode:'overlay',locale:'en',showAddDiscounts:false,allowLogout:true}
 let done=false, error=false
 const stop=()=>{
   if(done)return
   error=true
   if(buy)buy.disabled=true
   note.textContent='Checkout is unavailable. If you received a receipt, sign in before trying again.'
 }
 const sdk=document.createElement('script')
 sdk.src='https://cdn.paddle.com/paddle/v2/paddle.js'
 sdk.onerror=stop
 sdk.onload=()=>{
   try{
    Paddle.Initialize({token:${JSON.stringify(token)},checkout:{settings:options},eventCallback:event=>{
      if(event.name==='checkout.completed'){
        done=true
        if(buy){buy.disabled=true;buy.hidden=true}
        note.textContent='Payment received. Close checkout and sign in using the email on your receipt. Your purchase may take a minute to appear.'
        next.className='resume'
      }else if(event.name==='checkout.closed'){
        if(done){next.focus();return}
        if(error)return
        if(buy)buy.disabled=false
        note.textContent='Checkout closed. If you received a receipt, sign in to check your purchase. Otherwise, reopen checkout to try again.'
      }else if(event.name==='checkout.error')stop()
    }})
    ${linked?'':`buy.disabled=error||done
    buy.addEventListener('click',()=>{
      if(done||error||buy.disabled)return
      buy.disabled=true
      try{Paddle.Checkout.open({items:[{priceId:${JSON.stringify(price)},quantity:1}],settings:options})}catch{stop()}
    })`}
   }catch{stop()}
 }
 document.head.appendChild(sdk)
 </script>`
}

export default async function checkout(req){
 if(!['GET','HEAD'].includes(req.method))return new Response(null,{status:405,headers:{Allow:'GET, HEAD'}})
 const url=new URL(req.url), tx=checkoutLink(url)
 // No public account URL is configured during the private customer test.
 // At release configure the approved purchase-email page and the server's selected offer.
 const account=Netlify.env.get('LITTLE_LABELS_ACCOUNT_URL')||''
 const signIn=/^https:\/\/onelittleteacher\.com\/little-labels\/account\/?$/.test(account)?account+'?code=1':''
 const enabled=url.origin===store&&tx!==null&&!!signIn
 const offer=enabled?await liveOffer(endpoint=>fetch(endpoint,{redirect:'error',cache:'no-store',signal:AbortSignal.timeout(8500)}),tx):null
 const nonce=crypto.randomUUID().replaceAll('-','')
 const policy="default-src 'none'; img-src 'self' data:; style-src 'self' 'unsafe-inline'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'"+
   (offer?"; script-src 'nonce-"+nonce+"' https://cdn.paddle.com; frame-src https://*.paddle.com; connect-src https://*.paddle.com https://*.paddle.io":"")
 const headers={'Content-Type':'text/html; charset=utf-8','Cache-Control':'private, no-store','X-Robots-Tag':'noindex, nofollow','Content-Security-Policy':policy,'Referrer-Policy':'no-referrer','X-Content-Type-Options':'nosniff'}
 return new Response(req.method==='HEAD'?null:paymentPage(offer,signIn,nonce,!!signIn||url.searchParams.has('_ptxn')),{headers})
}
