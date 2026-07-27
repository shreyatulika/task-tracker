import React, { useEffect, useMemo, useState } from "react";
import "./App.css";

const API = "/api";
const USER = "demo-user";
const tabs = ["Smart Hub", "Products", "Recently Viewed", "Cart", "Transactions", "Recommendations"];
const tabTitles = {
  "Smart Hub": "Commerce Intelligence Hub",
  Products: "Shop",
  "Recently Viewed": "Recently Viewed",
  Cart: "Shopping Bag",
  Transactions: "My Orders",
  Recommendations: "Made for You"
};

async function request(url, options) {
  const response = await fetch(url, options);
  const body = response.headers.get("content-type")?.includes("json") ? await response.json() : null;
  if (!response.ok) throw new Error(body?.error || "Request failed");
  return body;
}

function App() {
  const [tab, setTab] = useState("Smart Hub");
  const [products, setProducts] = useState([]);
  const [recent, setRecent] = useState([]);
  const [cart, setCart] = useState({ version: 1, active: [], saved: [] });
  const [transactions, setTransactions] = useState([]);
  const [recommendations, setRecommendations] = useState({ items: [], strategy: "", responseMs: 0 });
  const [notice, setNotice] = useState("");
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("All");
  const [wishlist, setWishlist] = useState(() => JSON.parse(localStorage.getItem("commerceWishlist") || "[]"));
  const [styleDNA, setStyleDNA] = useState(() => JSON.parse(localStorage.getItem("velouraStyleDNA") || '["Women","Fashion"]'));
  const [compareIds, setCompareIds] = useState([]);
  const [showCompare, setShowCompare] = useState(false);
  const [theme, setTheme] = useState(() => localStorage.getItem("commerceTheme") || (matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light"));

  const total = useMemo(
    () => cart.active.reduce((sum, item) => sum + item.product.price * item.quantity, 0),
    [cart]
  );
  const visibleProducts = useMemo(() => {
    const query = search.trim().toLowerCase();
    return products.filter(product =>
      (category === "All" || product.category === category) &&
      (!query || product.name.toLowerCase().includes(query) || product.category.toLowerCase().includes(query))
    );
  }, [products, search, category]);
  const categories = useMemo(() => ["All", ...new Set(products.map(product => product.category))], [products]);
  const comparedProducts = useMemo(() => products.filter(product => compareIds.includes(product.id)), [products, compareIds]);

  async function refresh() {
    try {
      const [productRows, recentRows, cartData, transactionData, recommendationData] = await Promise.all([
        request(`${API}/products`),
        request(`${API}/recent/${USER}`),
        request(`${API}/cart/${USER}`),
        request(`${API}/transactions?userId=${USER}`),
        request(`${API}/recommendations?userId=${USER}`)
      ]);
      setProducts(productRows);
      setRecent(recentRows);
      setCart(cartData);
      setTransactions(transactionData.items);
      setRecommendations(recommendationData);
    } catch (error) {
      setNotice(`Start the backend first: ${error.message}`);
    }
  }

  useEffect(() => { refresh(); }, []);
  useEffect(() => {
    localStorage.setItem("commerceTheme", theme);
    document.documentElement.dataset.theme = theme;
  }, [theme]);
  useEffect(() => localStorage.setItem("commerceWishlist", JSON.stringify(wishlist)), [wishlist]);
  useEffect(() => localStorage.setItem("velouraStyleDNA", JSON.stringify(styleDNA)), [styleDNA]);

  function toggleWishlist(productId) {
    setWishlist(current =>
      current.includes(productId)
        ? current.filter(id => id !== productId)
        : [...current, productId]
    );
  }

  function toggleStyle(categoryName) {
    setStyleDNA(current =>
      current.includes(categoryName)
        ? current.filter(item => item !== categoryName)
        : [...current, categoryName].slice(-4)
    );
  }

  function toggleCompare(productId) {
    setCompareIds(current => {
      if (current.includes(productId)) return current.filter(id => id !== productId);
      if (current.length >= 3) {
        setNotice("Decision Studio compares up to three products at a time.");
        return current;
      }
      return [...current, productId];
    });
  }

  async function viewProduct(product) {
    const local = JSON.parse(localStorage.getItem("anonymousRecent") || "[]");
    const item = { productId: product.id, viewedAt: new Date().toISOString() };
    const mergedLocal = [item, ...local.filter(x => x.productId !== product.id)].slice(0, 20);
    localStorage.setItem("anonymousRecent", JSON.stringify(mergedLocal));
    const rows = await request(`${API}/recent/${USER}`, {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ items: mergedLocal })
    });
    localStorage.removeItem("anonymousRecent");
    setRecent(rows);
    setRecommendations(await request(`${API}/recommendations?userId=${USER}`));
    setNotice(`${product.name} added to synchronized history.`);
  }

  async function updateCart(productId, action, quantity = 1) {
    try {
      const next = await request(`${API}/cart/${USER}`, {
        method: "PUT", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ version: cart.version, productId, action, quantity })
      });
      setCart(next);
      setNotice(action === "saved" ? "Moved to Save for Later." : "Cart updated.");
    } catch (error) {
      setNotice(error.message);
      await refresh();
    }
  }

  async function checkout() {
    try {
      const transaction = await request(`${API}/checkout`, {
        method: "POST",
        headers: { "Content-Type": "application/json", "Idempotency-Key": crypto.randomUUID() },
        body: JSON.stringify({ userId: USER, paymentMode: "UPI" })
      });
      setNotice("Order placed successfully! Your confirmation and receipt are ready.");
      if (Notification.permission === "granted") new Notification("Order confirmed", { body: `Payment of ₹${transaction.amount.toLocaleString("en-IN")} was successful.` });
      await request(`${API}/notifications/process`, { method: "POST" });
      await refresh();
      setTab("Transactions");
    } catch (error) { setNotice(error.message); }
  }

  async function enableNotifications() {
    const permission = await Notification.requestPermission();
    if (permission === "granted") {
      const token = `web-${crypto.randomUUID()}`;
      await request(`${API}/notifications/register`, {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ userId: USER, token })
      });
      new Notification("Notifications enabled", { body: "Order and cart updates are now active." });
    }
    setNotice(`Notification permission: ${permission}`);
  }

  return (
    <div className="shell">
      <aside>
        <div className="brand"><span>V</span><div><strong>Veloura</strong><small>Fashion • Beauty • Lifestyle</small></div></div>
        <nav>{tabs.map(item => <button className={tab === item ? "active" : ""} onClick={() => setTab(item)} key={item}>{item === "Smart Hub" ? "INTELLIGENCE" : item === "Products" ? "SHOP" : item === "Transactions" ? "ORDERS" : item === "Recommendations" ? "FOR YOU" : item.toUpperCase()}</button>)}</nav>
        <div className="system-card"><b>System status</b><span>● API connected</span><span>● User: {USER}</span><span>● Cart version: {cart.version}</span></div>
      </aside>

      <main>
        <header>
          <div><p className="eyebrow">VELOURA SELECT</p><h1>{tabTitles[tab]}</h1><p>Discover curated fashion, beauty and lifestyle essentials.</p></div>
          <div className="actions">
            <label className="market-search">
              <span>⌕</span>
              <input
                type="search"
                value={search}
                placeholder="Search products and categories"
                onChange={event => {
                  setSearch(event.target.value);
                  setTab("Products");
                }}
              />
            </label>
            <button className="wishlist-summary" onClick={() => { setSearch(""); setCategory("All"); setTab("Products"); }}>♡ {wishlist.length}</button>
            <button onClick={enableNotifications}>Enable notifications</button>
            <button onClick={() => setTheme(theme === "dark" ? "light" : "dark")}>{theme === "dark" ? "Light" : "Dark"} theme</button>
          </div>
        </header>

        {notice && <div className="notice" onClick={() => setNotice("")}>{notice}<span>×</span></div>}

        {tab !== "Products" && tab !== "Smart Hub" && <section className="metrics">
          <article><span>Products</span><strong>{products.length}</strong></article>
          <article><span>Unique views</span><strong>{recent.length}/20</strong></article>
          <article><span>Active cart</span><strong>{cart.active.length}</strong></article>
          <article><span>Transactions</span><strong>{transactions.length}</strong></article>
        </section>}

        {tab === "Smart Hub" && (
          <>
            <section className="intelligence-hero">
              <div>
                <span>VELOURA INTELLIGENCE</span>
                <h2>Shopping that remembers, protects and explains.</h2>
                <p>A transparent commerce experience that keeps every device synchronized while giving you control over recommendations, alerts and purchases.</p>
                <button onClick={() => setTab("Products")}>Explore your edit →</button>
              </div>
              <div className="trust-orbit">
                <strong>98</strong><span>Commerce<br/>confidence</span>
              </div>
            </section>

            <section className="problem-grid">
              <article><span className="feature-icon">↻</span><div><small>JOURNEY SYNC</small><h3>{recent.length} unique views synchronized</h3><p>Duplicate-free history follows you across sessions and devices.</p></div><b>Healthy</b></article>
              <article><span className="feature-icon">⌁</span><div><small>CART GUARD</small><h3>{cart.active.length ? "Every active item protected" : "Ready to protect your bag"}</h3><p>Version locking blocks quantity conflicts and checks stock before payment.</p></div><b>{cart.version > 1 ? `v${cart.version}` : "Ready"}</b></article>
              <article><span className="feature-icon">◎</span><div><small>TRUST LEDGER</small><h3>{transactions.length} verified orders</h3><p>Idempotent payments, audit timestamps and secure downloadable receipts.</p></div><b>Audited</b></article>
              <article><span className="feature-icon">✦</span><div><small>EXPLAINABLE AI</small><h3>{recommendations.responseMs || 0} ms response</h3><p>Every suggestion is tied to browsing interests or popularity—not a mystery score.</p></div><b>&lt;200 ms</b></article>
            </section>

            <section className="dna-panel">
              <div>
                <p className="eyebrow">USER-CONTROLLED PERSONALIZATION</p>
                <h2>Build your Style DNA</h2>
                <p>Choose up to four interests. Unlike hidden profiling, Veloura lets you see and control the signals influencing your recommendations.</p>
              </div>
              <div className="dna-options">
                {["Women","Men","Fashion","Footwear","Beauty","Accessories","Home","Electronics","Lifestyle"].map(item =>
                  <button key={item} className={styleDNA.includes(item) ? "selected" : ""} onClick={() => toggleStyle(item)}>{styleDNA.includes(item) ? "✓ " : "+ "}{item}</button>
                )}
              </div>
            </section>

            <section className="explainable-row">
              <div className="section-heading"><div><p>WHY THESE PRODUCTS?</p><h2>Your transparent edit</h2></div><button onClick={() => setTab("Recommendations")}>View all recommendations</button></div>
              <div className="mini-product-grid">
                {products.filter(product => styleDNA.includes(product.category)).slice(0,4).map(product =>
                  <article key={product.id} onClick={() => viewProduct(product)}>
                    <img src={product.image} alt={product.name}/><div><small>Because you selected {product.category}</small><h3>{product.name}</h3><b>₹{product.price.toLocaleString("en-IN")}</b></div>
                  </article>
                )}
              </div>
            </section>
          </>
        )}

        {tab === "Products" && (
          <>
          <section className="market-banner">
            <div><span>THE GRAND STYLE EDIT</span><h2>Style that moves with you</h2><p>Fashion, beauty, lifestyle and technology—curated for your everyday.</p><button onClick={() => setCategory("All")}>SHOP THE COLLECTION →</button></div>
            <strong>FLAT<br/><b>40%</b><br/>OFF</strong>
          </section>
          <div className="benefit-strip"><span>✓ 100% ORIGINAL</span><span>↻ EASY RETURNS</span><span>▣ SECURE PAYMENTS</span><span>✦ SMART RECOMMENDATIONS</span></div>
          <div className="section-heading"><div><p>EXPLORE THE STORE</p><h2>Trending now</h2></div><span>{visibleProducts.length} styles</span></div>
          <div className="category-strip">
            {categories.map(item => <button key={item} className={category === item ? "selected" : ""} onClick={() => setCategory(item)}>{item}</button>)}
          </div>
          <section className="grid">
            {visibleProducts.map(product => <article className="product" key={product.id}>
              <button className={wishlist.includes(product.id) ? "heart active" : "heart"} onClick={() => toggleWishlist(product.id)} aria-label={`Add ${product.name} to wishlist`}>♥</button>
              <img className="product-art" src={product.image} alt={product.name} />
              <div className="rating-pill">★ {(4 + (product.popularity % 10) / 10).toFixed(1)} <span>| {product.popularity * 3}</span></div>
              <small>{product.category}</small><h3>{product.name}</h3>
              <p className="price">₹{product.price.toLocaleString("en-IN")} <del>₹{Math.round(product.price * 1.45).toLocaleString("en-IN")}</del> <em>(31% OFF)</em></p>
              <p className={product.stock ? "stock" : "out"}>{product.stock ? `${product.stock} in stock` : "Discontinued / unavailable"}</p>
              <button className={compareIds.includes(product.id) ? "compare-button selected" : "compare-button"} onClick={() => toggleCompare(product.id)}>{compareIds.includes(product.id) ? "✓ Added to Decision Studio" : "＋ Compare intelligently"}</button>
              <div><button onClick={() => viewProduct(product)}>Quick view</button><button className="bag-button" disabled={!product.stock} onClick={() => updateCart(product.id, "active")}>Add to bag</button></div>
            </article>)}
            {!visibleProducts.length && <div className="search-empty"><h3>No matching products</h3><p>Try another name or category.</p><button onClick={() => { setSearch(""); setCategory("All"); }}>Clear search</button></div>}
          </section>
          </>
        )}

        {tab === "Recently Viewed" && (
          <section className="panel"><div className="panel-head"><div><h2>Synchronized viewing journey</h2><p>Duplicate-free, timestamp-ordered and protected by a 20-product privacy limit.</p></div><span className="sync-badge">● Cross-device sync active</span></div>
            {recent.length ? recent.map(item => <div className="row" key={item.productId}><div><b>{item.product.name}</b><small>{item.product.category}</small></div><time>{new Date(item.viewedAt).toLocaleString()}</time><button onClick={() => updateCart(item.productId, "active")}>Add to cart</button></div>) : <Empty text="View products to build synchronized history." />}
          </section>
        )}

        {tab === "Cart" && (
          <div className="two-column">
            <section className="panel"><div className="cart-guard-banner"><b>Cart Guard active</b><span>Version {cart.version} • stock validated • price changes monitored</span></div><div className="panel-head"><div><h2>Active cart</h2><p>Only these products contribute to the total.</p></div><b>₹{total.toLocaleString("en-IN")}</b></div>
              {cart.active.length ? cart.active.map(item => <CartRow key={item.productId} item={item} onAction={updateCart} active />) : <Empty text="Your active cart is empty." />}
              <button className="checkout" disabled={!cart.active.length} onClick={checkout}>Secure checkout • ₹{total.toLocaleString("en-IN")}</button>
            </section>
            <section className="panel"><div className="panel-head"><div><h2>Save for Later</h2><p>Excluded from the active cart total.</p></div></div>
              {cart.saved.length ? cart.saved.map(item => <CartRow key={item.productId} item={item} onAction={updateCart} />) : <Empty text="No products saved for later." />}
            </section>
          </div>
        )}

        {tab === "Transactions" && (
          <section className="panel"><div className="panel-head"><div><h2>My Orders</h2><p>Track completed purchases and download secure receipts.</p></div><a className="button" href={`${API}/transactions.csv?userId=${USER}`}>Download order history</a></div>
            {transactions.length ? transactions.map(t => <div className="row transaction" key={t.id}><div><b>Order confirmed</b><small>{new Date(t.createdAt).toLocaleString()}</small></div><span>{t.paymentMode}</span><strong>₹{t.amount.toLocaleString("en-IN")}</strong><span className="paid">{t.status}</span><a href={`${API}/receipt/${t.id}`} target="_blank" rel="noreferrer">Download receipt</a></div>) : <Empty text="Your completed orders will appear here." />}
          </section>
        )}

        {tab === "Recommendations" && (
          <><section className="recommendation-note"><div><b>Recommendation strategy</b><p>{recommendations.strategy || "Waiting for activity"}</p></div><div><b>API response</b><p>{recommendations.responseMs} ms / 200 ms target</p></div></section>
          <section className="grid">{recommendations.items.map(product => <article className="product" key={product.id}><img className="product-art" src={product.image} alt={product.name} /><small>{product.category} • Match {product.score}</small><h3>{product.name}</h3><p className="why-copy">Recommended because of your {product.category.toLowerCase()} activity and current popularity.</p><p className="price">₹{product.price.toLocaleString("en-IN")}</p><button onClick={() => viewProduct(product)}>View recommendation</button></article>)}</section></>
        )}
      </main>

      {compareIds.length > 0 && (
        <div className="compare-dock">
          <div><b>Decision Studio</b><span>{compareIds.length}/3 products selected</span></div>
          <div className="compare-thumbs">{comparedProducts.map(product => <img key={product.id} src={product.image} alt={product.name}/>)}</div>
          <button onClick={() => setCompareIds([])}>Clear</button>
          <button className="compare-launch" disabled={compareIds.length < 2} onClick={() => setShowCompare(true)}>Compare choices →</button>
        </div>
      )}

      {showCompare && (
        <div className="decision-overlay" onClick={() => setShowCompare(false)}>
          <section className="decision-modal" onClick={event => event.stopPropagation()}>
            <button className="decision-close" onClick={() => setShowCompare(false)}>×</button>
            <p className="eyebrow">CHOICE-OVERLOAD SOLUTION</p>
            <h2>Decision Studio</h2>
            <p className="decision-subtitle">A transparent side-by-side view—no hidden ranking and no sponsored placement.</p>
            <div className="decision-columns">
              {comparedProducts.map(product => {
                const bestValue = product.price === Math.min(...comparedProducts.map(item => item.price));
                return <article key={product.id} className={bestValue ? "best-value" : ""}>
                  {bestValue && <span className="value-label">BEST VALUE</span>}
                  <img src={product.image} alt={product.name}/>
                  <h3>{product.name}</h3>
                  <dl>
                    <div><dt>Price</dt><dd>₹{product.price.toLocaleString("en-IN")}</dd></div>
                    <div><dt>Customer signal</dt><dd>★ {(4 + (product.popularity % 10) / 10).toFixed(1)}</dd></div>
                    <div><dt>Availability</dt><dd>{product.stock} units</dd></div>
                    <div><dt>Category</dt><dd>{product.category}</dd></div>
                    <div><dt>Why consider it</dt><dd>{product.popularity >= 90 ? "Strong popularity and shopper interest" : product.price < 1500 ? "Accessible price with everyday utility" : "Balanced product-category match"}</dd></div>
                  </dl>
                  <button className="bag-button" onClick={() => { updateCart(product.id, "active"); setShowCompare(false); }}>Choose this product</button>
                </article>;
              })}
            </div>
          </section>
        </div>
      )}
    </div>
  );
}

function CartRow({ item, onAction, active }) {
  return <div className="row cart-row"><div><b>{item.product.name}</b><small>₹{item.product.price.toLocaleString("en-IN")} • Qty {item.quantity}</small></div>
    {item.priceAtAdd !== item.product.price && <span className="out">Price changed</span>}
    <button onClick={() => onAction(item.productId, active ? "saved" : "active", item.quantity)}>{active ? "Save for later" : "Move to cart"}</button>
    <button className="danger" onClick={() => onAction(item.productId, "remove")}>Remove</button></div>;
}

function Empty({ text }) { return <div className="empty">{text}</div>; }
export default App;
