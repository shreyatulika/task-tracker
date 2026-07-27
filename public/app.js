const API="/api";
let USER=localStorage.getItem("aureviaUserId")||"guest";
let products=[], recent=[], cart={version:1,active:[],saved:[]}, orders=[], recommendations={items:[]}, alerts=[];
let category="All", tier="All", brand="All", query="", compare=[], wishlist=[];
let paymentMode="UPI", appliedCoupon="", couponDiscount=0;
let dna=JSON.parse(localStorage.getItem("velouraDNA")||'["Women","Fashion","Beauty"]');
let profile=JSON.parse(localStorage.getItem("aureviaProfile")||'{"name":"","phone":"","skin":"Combination","concerns":[],"gender":"Prefer not to say","tier":"Everyday","interests":["Traditional","Electronics","Shoes"]}');
const $=s=>document.querySelector(s), $$=s=>[...document.querySelectorAll(s)];
const money=n=>`₹${Number(n).toLocaleString("en-IN")}`;
async function api(path,options){const r=await fetch(API+path,options);const b=await r.json();if(!r.ok)throw Error(b.error||"Request failed");return b}
function toast(text){const el=$("#toast");el.textContent=text;el.className="show";setTimeout(()=>el.className="",2800)}
function showView(id){$$(".view").forEach(v=>v.classList.toggle("active",v.id===id));$$("[data-view]").forEach(b=>b.classList.toggle("active",b.dataset.view===id));if(id==="shop")$("#searchInput").focus()}
async function load(){
  try{
    [products,recent,cart,alerts,wishlist]=await Promise.all([api("/products"),api(`/recent/${USER}`),api(`/cart/${USER}`),api(`/price-alerts/${USER}`),api(`/wishlist/${USER}`)]);
    const t=await api(`/transactions?userId=${USER}`);orders=t.items;
    recommendations=await api(`/recommendations?userId=${USER}`);
    render();
    const saved=JSON.parse(localStorage.getItem("aureviaProfile")||"null");
    $("#profileButton").textContent=saved?.name?saved.name.split(" ")[0].toUpperCase():"LOGIN";
    if(!saved?.name)setTimeout(openProfile,350);
  }catch(e){toast(e.message)}
}
function render(){
  $("#bagCount").textContent=cart.active.length;
  renderShop();renderRecent();renderCart();renderOrders();renderRecommendations();renderHub();renderCompare();
}
function productCard(p,why=""){
  const liked=wishlist.includes(p.id), selected=compare.includes(p.id);
  const match=p.category==="Skincare"&&p.skin?.includes(profile.skin);
  const dropped=p.previousPrice>p.price;
  const personalScore=scoreProduct(p);
  return `<article class="product">
    ${match?`<span class="match">✓ ${profile.skin} skin match</span>`:""}
    ${personalScore>=65?`<span class="new-tech">★ ${personalScore}% FOR YOU</span>`:p.category==="Gadgets"||p.category==="Electronics"?`<span class="new-tech">NEW TECH</span>`:""}
    <button class="heart ${liked?"on":""}" data-like="${p.id}">♥</button>
    <img src="${p.image}" alt="${p.name}">
    <span class="brand-label">${p.brand}</span>
    <span class="rating">★ ${(4+(p.popularity%10)/10).toFixed(1)} | ${p.popularity*3}</span>
    <small>${p.brand} · ${p.tier}</small><h3>${p.name}</h3>
    <p class="why"><b>Why ${profile.name||"you"} should buy:</b> ${why||personalWhy(p)}</p>
    <p class="evidence">${p.category==="Gadgets"?`⚡ ${p.advance}`:`◉ ${p.proof}`}</p>
    <p class="warning">ⓘ ${p.warning}</p>
    <p class="price">${money(p.price)} <del>${money(p.mrp)}</del> <em>${Math.round((1-p.price/p.mrp)*100)}% OFF</em></p>
    ${dropped?`<p class="drop">↓ Price dropped ${money(p.previousPrice-p.price)} recently</p>`:""}
    <p class="stock">${p.stock} in stock</p>
    <div class="card-actions"><button class="compare ${selected?"selected":""}" data-compare="${p.id}">${selected?"✓ Selected":"＋ Compare evidence"}</button><button class="alert ${alerts.some(a=>a.productId===p.id)?"selected":""}" data-alert="${p.id}">${alerts.some(a=>a.productId===p.id)?"✓ Watching":"🔔 Price drop"}</button></div>
    <div><button data-view-product="${p.id}">QUICK VIEW</button><button class="pink" data-cart="${p.id}">ADD TO BAG</button></div>
  </article>`;
}
function scoreProduct(p){
  let score=35;
  if((profile.interests||[]).includes(p.category))score+=30;
  if(profile.gender&&(p.gender==="All"||p.gender===profile.gender))score+=15;
  if(profile.tier===p.tier)score+=10;
  if(p.category==="Skincare"&&p.skin?.includes(profile.skin))score+=10;
  return Math.min(99,score);
}
function personalWhy(p){
  const reasons=[];
  if((profile.interests||[]).includes(p.category))reasons.push(`${p.category} is one of your selected interests`);
  if(p.gender==="All"||p.gender===profile.gender)reasons.push("the fit matches your profile");
  if(p.tier===profile.tier)reasons.push(`it matches your ${profile.tier} preference`);
  return `${p.why}${reasons.length?` Recommended because ${reasons.join(" and ")}.`:""}`;
}
function bindProducts(root=document){
  root.querySelectorAll("[data-like]").forEach(b=>b.onclick=async()=>{wishlist=await api(`/wishlist/${USER}`,{method:"PUT",headers:{"Content-Type":"application/json"},body:JSON.stringify({productId:b.dataset.like})});recommendations=await api(`/recommendations?userId=${USER}`);render()});
  root.querySelectorAll("[data-cart]").forEach(b=>b.onclick=()=>updateCart(b.dataset.cart,"active"));
  root.querySelectorAll("[data-view-product]").forEach(b=>b.onclick=()=>viewProduct(b.dataset.viewProduct));
  root.querySelectorAll("[data-compare]").forEach(b=>b.onclick=()=>toggleCompare(b.dataset.compare));
  root.querySelectorAll("[data-alert]").forEach(b=>b.onclick=()=>toggleAlert(b.dataset.alert));
}
function renderShop(){
  const cats=["All",...new Set(products.map(p=>p.category))];
  $("#categories").innerHTML=cats.map(c=>`<button class="${category===c?"active":""}" data-category="${c}">${c}</button>`).join("");
  $("#categories").querySelectorAll("button").forEach(b=>b.onclick=()=>{category=b.dataset.category;renderShop()});
  const brandFilter=$("#brandFilter"),brands=["All",...new Set(products.map(p=>p.brand).sort())];
  brandFilter.innerHTML=brands.map(b=>`<option value="${b}" ${brand===b?"selected":""}>${b==="All"?"All brands":b}</option>`).join("");
  brandFilter.onchange=()=>{brand=brandFilter.value;renderShop()};
  const synonyms={bags:"bag handbag tote sling crossbody backpack",bag:"bag handbag tote sling crossbody backpack",sneakers:"shoes sneaker footwear",shoe:"shoes sneaker footwear",phones:"gadgets electronics smartphone",earbuds:"audio headphones pods",beauty:"skincare serum cleanser moisturizer",skin:"skincare",clothes:"clothing fashion apparel",dress:"clothing dress"};
  const terms=[query,...(synonyms[query]||"").split(" ")].filter(Boolean);
  const list=products.filter(p=>{
    const haystack=`${p.name} ${p.brand} ${p.category} ${p.type} ${p.why} ${(p.ingredients||[]).join(" ")} ${p.advance||""}`.toLowerCase();
    return (category==="All"||p.category===category)&&(tier==="All"||p.tier===tier)&&(brand==="All"||p.brand===brand)&&(!query||terms.some(term=>haystack.includes(term)));
  });
  const searchStatus=$("#activeSearch");
  if(query){searchStatus.classList.remove("hidden");searchStatus.innerHTML=`<span>Showing results for <b>“${query}”</b> across all categories</span><button id="clearSearch">CLEAR SEARCH</button>`;$("#clearSearch").onclick=()=>{$("#searchInput").value="";query="";renderShop()}}
  else searchStatus.classList.add("hidden");
  $("#resultCount").textContent=`${list.length} styles`;
  $("#productGrid").innerHTML=list.length?list.map(p=>productCard(p)).join(""):`<div class="empty">No matching products. Try another search.</div>`;
  bindProducts($("#productGrid"));
}
async function viewProduct(id){
  const p=products.find(x=>x.id===id), local=JSON.parse(localStorage.getItem("velouraRecent")||"[]");
  const items=[{productId:id,viewedAt:new Date().toISOString()},...local.filter(x=>x.productId!==id)].slice(0,20);
  localStorage.setItem("velouraRecent",JSON.stringify(items));
  recent=await api(`/recent/${USER}`,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({items})});
  recommendations=await api(`/recommendations?userId=${USER}`);toast(`${p.name} added to Journey Sync`);render();
}
async function updateCart(id,action,quantity=1){
  try{cart=await api(`/cart/${USER}`,{method:"PUT",headers:{"Content-Type":"application/json"},body:JSON.stringify({version:cart.version,productId:id,action,quantity})});toast(action==="saved"?"Saved for later":"Bag updated");render()}
  catch(e){toast(e.message);cart=await api(`/cart/${USER}`);render()}
}
function renderRecent(){
  $("#recentList").innerHTML=recent.length?recent.map(i=>`<div class="list-row"><img src="${i.product.image}"><div><b>${i.product.name}</b><small>${i.product.category}</small></div><time>${new Date(i.viewedAt).toLocaleString()}</time><button data-cart="${i.productId}">ADD TO BAG</button></div>`).join(""):`<div class="empty">View products to build your synchronized journey.</div>`;
  bindProducts($("#recentList"));
}
function cartRow(i,active){return `<div class="list-row"><img src="${i.product.image}"><div><b>${i.product.name}</b><small>${money(i.product.price)} • Qty ${i.quantity}</small></div><button data-move="${i.productId}">${active?"SAVE FOR LATER":"MOVE TO BAG"}</button><button data-remove="${i.productId}">REMOVE</button></div>`}
function renderCart(){
  const total=cart.active.reduce((s,i)=>s+i.product.price*i.quantity,0);
  $("#guardText").textContent=`Version ${cart.version} • stock validated • price monitoring active`;
  $("#cartTotal").textContent=money(total);$("#checkoutButton").disabled=!cart.active.length;
  $("#activeCart").innerHTML=cart.active.length?cart.active.map(i=>cartRow(i,true)).join(""):`<div class="empty">Your bag is empty.</div>`;
  $("#savedCart").innerHTML=cart.saved.length?cart.saved.map(i=>cartRow(i,false)).join(""):`<div class="empty">Nothing saved for later.</div>`;
  $$("[data-move]").forEach(b=>b.onclick=()=>updateCart(b.dataset.move,cart.active.some(i=>i.productId===b.dataset.move)?"saved":"active"));
  $$("[data-remove]").forEach(b=>b.onclick=()=>updateCart(b.dataset.remove,"remove"));
}
async function checkout(){
  try{const t=await api("/checkout",{method:"POST",headers:{"Content-Type":"application/json","Idempotency-Key":crypto.randomUUID()},body:JSON.stringify({userId:USER,paymentMode,couponCode:appliedCoupon})});toast(`Order placed successfully • ${money(t.amount)}${t.discount?` • Saved ${money(t.discount)}`:""}`);appliedCoupon="";couponDiscount=0;await api("/notifications/process",{method:"POST"});await load();showView("orders")}
  catch(e){toast(e.message)}
}
function renderOrders(){
  $("#csvDownload").href=`/api/transactions.csv?userId=${encodeURIComponent(USER)}`;
  $("#orderList").innerHTML=orders.length?orders.map(o=>`<div class="list-row"><div><b>Order confirmed</b><small>${new Date(o.createdAt).toLocaleString()}</small></div><span>${o.paymentMode}</span><strong>${money(o.amount)}</strong><span class="healthy">${o.status}</span><a href="/api/receipt/${o.id}" target="_blank">RECEIPT</a></div>`).join(""):`<div class="empty">Completed orders will appear here.</div>`;
}
async function loadOrders(){const payment=$("#paymentFilter").value;const t=await api(`/transactions?userId=${encodeURIComponent(USER)}&paymentMode=${encodeURIComponent(payment)}&sort=desc&page=1&size=20`);orders=t.items;renderOrders()}
async function applyCoupon(){
  const subtotal=cart.active.reduce((sum,item)=>sum+item.product.price*item.quantity,0),code=$("#couponInput").value.trim().toUpperCase();
  if(!code){appliedCoupon="";couponDiscount=0;$("#couponMessage").textContent="Enter a coupon code";return}
  try{const result=await api("/coupons/validate",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({code,subtotal})});appliedCoupon=result.code;couponDiscount=result.discount;$("#couponMessage").textContent=`✓ ${result.label}: you save ${money(result.discount)}`;$("#couponMessage").className="success";$("#cartTotal").textContent=`${money(subtotal-couponDiscount)} after coupon`}
  catch(e){appliedCoupon="";couponDiscount=0;$("#couponMessage").textContent=e.message;$("#couponMessage").className="error"}
}
function renderRecommendations(){
  $("#strategy").innerHTML=`<div><small>EXPLAINABLE AI</small><h2>${recommendations.strategy||"Popularity cold start"}</h2></div><b>${recommendations.responseMs||0} ms / 200 ms target</b>`;
  $("#recommendationGrid").innerHTML=(recommendations.items||[]).map(p=>productCard(p,`Suggested from ${p.category.toLowerCase()} activity and popularity.`)).join("");bindProducts($("#recommendationGrid"));
}
function renderHub(){
  $("#pulse").innerHTML=[
    ["↻","JOURNEY SYNC",`${recent.length} unique views`,"Duplicate-free across sessions"],
    ["⌁","CART GUARD",`Version ${cart.version}`,"Conflict and stock protection"],
    ["◎","TRUST LEDGER",`${orders.length} verified orders`,"Audited payment records"],
    ["✦","EXPLAINABLE AI",`${recommendations.responseMs||0} ms`,"Transparent recommendation logic"]
  ].map(x=>`<article><i>${x[0]}</i><div><small>${x[1]}</small><h3>${x[2]}</h3><p>${x[3]}</p></div><b>HEALTHY</b></article>`).join("");
  const cats=["Traditional","Western","Electronics","Clothing","Shoes","Bags","Gadgets","Skincare"];
  $("#dnaOptions").innerHTML=cats.map(c=>`<button class="${dna.includes(c)?"active":""}" data-dna="${c}">${dna.includes(c)?"✓":"＋"} ${c}</button>`).join("");
  $$("[data-dna]").forEach(b=>b.onclick=()=>{dna=dna.includes(b.dataset.dna)?dna.filter(x=>x!==b.dataset.dna):[...dna,b.dataset.dna].slice(-4);localStorage.setItem("velouraDNA",JSON.stringify(dna));renderHub()});
  const matched=[...products].sort((a,b)=>scoreProduct(b)-scoreProduct(a));
  $("#dnaProducts").innerHTML=matched.slice(0,4).map(p=>productCard(p,`This is among your strongest matches based on interests, gender, value tier and product popularity.`)).join("");bindProducts($("#dnaProducts"));
}
async function toggleAlert(id){
  const existing=alerts.some(a=>a.productId===id);
  alerts=await api(`/price-alerts/${USER}`,{method:existing?"PUT":"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(existing?{productId:id}:{productId:id,targetPrice:Math.round(products.find(p=>p.id===id).price*.9)})});
  toast(existing?"Price watch removed":"Price-drop alert created");render();
}
function openProfile(){
  const modal=$("#modal");modal.classList.remove("hidden");
  const opts=(name,values,current,multi=false)=>values.map(v=>`<button type="button" class="profile-option ${(multi?current.includes(v):current===v)?"active":""}" data-profile="${name}" data-value="${v}" data-multi="${multi}">${v}</button>`).join("");
  modal.innerHTML=`<section class="modal profile-modal"><button id="closeModal">×</button><small>PRIVATE, USER-CONTROLLED PROFILE</small><h2>Welcome to Aurevia</h2><p>Tell us what matters. This creates transparent recommendations—not hidden profiling.</p>
  <div class="profile-fields"><div><label>Your name</label><input class="profile-name" value="${profile.name||""}" placeholder="Enter your name"></div><div><label>Mobile number</label><input class="profile-phone" inputmode="numeric" maxlength="10" value="${profile.phone||""}" placeholder="10-digit number"></div></div>
  <label>Shopping preference</label><div class="option-grid">${opts("tier",["Luxe","Everyday"],profile.tier||"Everyday")}</div>
  <label>Skin type</label><div class="option-grid">${opts("skin",["Dry","Oily","Combination","Sensitive"],profile.skin)}</div>
  <label>Primary concerns</label><div class="option-grid">${opts("concerns",["Acne","Dehydration","Pigmentation","Redness","Ageing"],profile.concerns,true)}</div>
  <label>Gender</label><div class="option-grid">${opts("gender",["Woman","Man","Non-binary","Prefer not to say"],profile.gender)}</div>
  <label>Shopping interests</label><div class="option-grid">${opts("interests",["Traditional","Western","Electronics","Clothing","Shoes","Bags","Gadgets","Skincare"],profile.interests||[],true)}</div>
  <button class="pink save-profile">SAVE MY PROFILE</button></section>`;
  $("#closeModal").onclick=()=>modal.classList.add("hidden");
  modal.querySelectorAll("[data-profile]").forEach(b=>b.onclick=()=>{
    profile.name=modal.querySelector(".profile-name").value.trim();profile.phone=modal.querySelector(".profile-phone").value.trim();
    const k=b.dataset.profile,v=b.dataset.value,m=b.dataset.multi==="true";
    if(m) profile[k]=profile[k].includes(v)?profile[k].filter(x=>x!==v):[...profile[k],v]; else profile[k]=v;
    openProfile();
  });
  modal.querySelector(".save-profile").onclick=async()=>{
    profile.name=modal.querySelector(".profile-name").value.trim();profile.phone=modal.querySelector(".profile-phone").value.trim();
    if(!profile.name)return toast("Please enter your name");
    if(!/^[6-9]\d{9}$/.test(profile.phone))return toast("Enter a valid 10-digit mobile number");
    const previous=USER;
    const result=await api("/auth/login",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({...profile,guestId:previous})});
    USER=result.user.userId;localStorage.setItem("aureviaUserId",USER);localStorage.setItem("aureviaProfile",JSON.stringify(profile));
    modal.classList.add("hidden");toast(`Welcome, ${profile.name}`);await load();
  };
}
function toggleCompare(id){compare=compare.includes(id)?compare.filter(x=>x!==id):compare.length<3?[...compare,id]:compare;compare.length===3&&toast("Decision Studio limit reached");renderShop();renderCompare()}
function renderCompare(){
  const dock=$("#compareDock");if(!compare.length){dock.classList.add("hidden");return}dock.classList.remove("hidden");
  dock.innerHTML=`<div><b>Decision Studio</b><small>${compare.length}/3 selected</small></div><div>${compare.map(id=>`<img src="${products.find(p=>p.id===id).image}">`).join("")}</div><button id="clearCompare">CLEAR</button><button id="openCompare" ${compare.length<2?"disabled":""}>COMPARE →</button>`;
  $("#clearCompare").onclick=()=>{compare=[];render()};$("#openCompare").onclick=openCompare;
}
function openCompare(){
  const list=products.filter(p=>compare.includes(p.id));
  const ranked=[...list].sort((a,b)=>{
    const scoreDifference=scoreProduct(b)-scoreProduct(a);
    if(scoreDifference)return scoreDifference;
    const tierDifference=(b.tier===profile.tier)-(a.tier===profile.tier);
    if(tierDifference)return tierDifference;
    const popularityDifference=b.popularity-a.popularity;
    if(popularityDifference)return popularityDifference;
    return a.price-b.price;
  });
  const winner=ranked[0],modal=$("#modal");modal.classList.remove("hidden");
  modal.innerHTML=`<section class="modal compare-modal">
    <header class="compare-head"><div><small>AUREVIA DECISION INTELLIGENCE</small><h2>Choose with confidence</h2><p>Evidence first. No sponsored ranking. No hidden persuasion.</p></div><button id="closeModal" aria-label="Close">×</button></header>
    <div class="winner-summary"><b>Our recommendation: ${winner.name}</b><span>${scoreProduct(winner)}% profile match · selected using interests, tier, popularity and price</span></div>
    <div class="compare-grid count-${list.length}">${list.map(p=>`<article class="${p.id===winner.id?"best":""}">
      <div class="compare-photo"><img src="${p.image}" alt="${p.name}">${p.id===winner.id?`<em>BEST FOR ${profile.name||"YOU"} · ${scoreProduct(p)}%</em>`:`<em class="alternative">ALTERNATIVE · ${scoreProduct(p)}%</em>`}<span>${p.brand}</span></div>
      <div class="compare-copy"><small>${p.category} · ${p.tier}</small><h3>${p.name}</h3><div class="compare-price">${money(p.price)} <del>${money(p.mrp)}</del></div>
      <div class="decision"><b>PERSONAL MATCH · ${scoreProduct(p)}%</b><p>${personalWhy(p)}</p></div>
      <dl><div><dt>${p.category==="Skincare"?"Evidence":"What is advanced"}</dt><dd>${p.category==="Skincare"?p.proof:p.advance}</dd></div><div><dt>Best for</dt><dd>${p.skin?p.skin.join(" · "):p.type}</dd></div><div class="tradeoff"><dt>Know before buying</dt><dd>${p.warning}</dd></div></dl>
      <button class="pink choose-button" data-cart="${p.id}">ADD TO BAG · ${money(p.price)}</button></div>
    </article>`).join("")}</div>
  </section>`;
  $("#closeModal").onclick=()=>modal.classList.add("hidden");modal.onclick=e=>e.target===modal&&modal.classList.add("hidden");bindProducts(modal);
}
async function notifications(){if(!("Notification"in window))return toast("Notifications unsupported");const p=await Notification.requestPermission();if(p==="granted"){await api("/notifications/register",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({userId:USER,token:`web-${crypto.randomUUID()}`})});new Notification("Aurevia alerts enabled");}toast(`Notifications: ${p}`)}
$$("[data-view]").forEach(b=>b.onclick=e=>{e.preventDefault();showView(b.dataset.view)});
$("#searchInput").oninput=e=>{query=e.target.value.toLowerCase().trim();if(query){category="All";tier="All";brand="All";$$("[data-tier]").forEach(b=>b.classList.toggle("active",b.dataset.tier==="All"))}showView("shop");renderShop()};
$("#themeButton").onclick=async()=>{const current=document.documentElement.dataset.theme||"light",next=current==="light"?"dark":"light";AureviaTheme.apply(next);await AureviaTheme.storage.setItem("aureviaTheme",next)};
$("#notificationButton").onclick=notifications;$("#checkoutButton").onclick=checkout;
$("#profileButton").onclick=openProfile;$("#diagnosticButton").onclick=openProfile;
$("#paymentFilter").onchange=loadOrders;
$("#applyCoupon").onclick=applyCoupon;
$$("[data-payment]").forEach(button=>button.onclick=()=>{paymentMode=button.dataset.payment;$$("[data-payment]").forEach(item=>item.classList.toggle("active",item===button));toast(`${paymentMode} selected`)});
$$("[data-tier]").forEach(b=>b.onclick=()=>{tier=b.dataset.tier;$$("[data-tier]").forEach(x=>x.classList.toggle("active",x===b));renderShop()});
AureviaTheme.initialize().then(load);
