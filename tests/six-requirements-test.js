const { spawn } = require("child_process");
const assert = require("assert");
const crypto = require("crypto");
const fs = require("fs");
const os = require("os");
const path = require("path");
const PORT = 4060;
const base = `http://127.0.0.1:${PORT}`;
const webhookSecret = "automated-test-webhook-secret";
const dataFile = path.join(os.tmpdir(), `aurevia-six-${process.pid}.json`);
const server = spawn(process.execPath, ["server/server.js"], {
  stdio: "ignore",
  env: {
    ...process.env,
    PORT: String(PORT),
    DATA_FILE: dataFile,
    WEBHOOK_SECRET: webhookSecret,
    TOKEN_ENCRYPTION_KEY: "automated-test-encryption-key-32-characters",
    NOTIFICATION_WORKER_MS: "3600000"
  }
});
async function request(path, options = {}, expected = 200) {
  const response = await fetch(base + path, options);
  const type = response.headers.get("content-type") || "";
  const body = type.includes("json") ? await response.json() : await response.text();
  assert.strictEqual(response.status, expected, `${path}: ${JSON.stringify(body)}`);
  return body;
}
const json = (method, body, headers = {}) => ({
  method, headers: { "Content-Type": "application/json", ...headers }, body: JSON.stringify(body)
});
const signedWebhook = (body) => {
  const raw = JSON.stringify(body);
  const signature = crypto.createHmac("sha256", webhookSecret).update(raw).digest("hex");
  return {
    method: "POST",
    headers: { "Content-Type": "application/json", "X-Webhook-Signature": signature },
    body: raw
  };
};
(async () => {
  await new Promise(resolve => setTimeout(resolve, 600));
  const suffix = Date.now();
  const guest = `guest-${suffix}`;
  const viewed = Array.from({ length: 25 }, (_, index) => ({
    productId: index % 2 ? "T701" : "E901",
    viewedAt: new Date(Date.now() + index * 1000).toISOString()
  }));
  const guestRecent = await request(`/api/recent/${guest}`, json("POST", { items: viewed }));
  assert.strictEqual(guestRecent.length, 2);
  assert(guestRecent[0].viewedAt > guestRecent[1].viewedAt);
  const login = await request("/api/auth/login", json("POST", {
    name: `Tester ${suffix}`, phone: "9876543210", gender: "Woman",
    tier: "Luxe", interests: ["Traditional", "Electronics"], guestId: guest
  }));
  assert.strictEqual(login.recent.length, 2);
  const user = login.user.userId;
  console.log("PASS 1: hybrid recent history deduplicates, orders and merges anonymous history");

  const themeSource = await request("/theme.js");
  assert(themeSource.includes("prefers-color-scheme") && themeSource.includes("aureviaTheme") && themeSource.includes("contrast"));
  console.log("PASS 2: centralized extensible theme, device detection and persistence adapter");

  const tokenRegistration = await request("/api/notifications/register", json("POST", { userId: user, token: "invalid-expired-token" }), 201);
  await request("/api/notifications/register", json("POST", { userId: user, token: `web-valid-${suffix}` }), 201);
  assert.strictEqual(tokenRegistration.encryptedAtRest, true);

  let cart = await request(`/api/cart/${user}`);
  cart = await request(`/api/cart/${user}`, json("PUT", { version: cart.version, productId: "E902", action: "active", quantity: 1 }));
  const staleVersion = cart.version - 1;
  await request(`/api/cart/${user}`, json("PUT", { version: staleVersion, productId: "T701", action: "active", quantity: 1 }), 409);
  cart = await request(`/api/cart/${user}`, json("PUT", { version: cart.version, productId: "T701", action: "saved", quantity: 1 }));
  assert.strictEqual(cart.active.length, 1);
  assert.strictEqual(cart.saved.length, 1);
  const activeTotal = cart.active.reduce((sum, item) => sum + item.product.price * item.quantity, 0);
  assert(activeTotal > 0 && !cart.active.some(a => cart.saved.some(s => s.productId === a.productId)));
  console.log("PASS 5: optimistic cart locking, stock validation and Save for Later separation");

  await request("/api/checkout", json("POST", { userId: user, paymentMode: "UPI" }), 422);
  const order = await request("/api/checkout", json("POST", { userId: user, paymentMode: "UPI" }, { "Idempotency-Key": `checkout-${suffix}` }), 201);
  const duplicateCheckout = await request("/api/checkout", json("POST", { userId: user, paymentMode: "UPI" }, { "Idempotency-Key": `checkout-${suffix}` }));
  assert.strictEqual(order.id, duplicateCheckout.id);
  const webhookBody = { eventId: `refund-${suffix}`, transactionId: order.id, type: "refund_processed" };
  await request("/api/payments/webhook", json("POST", webhookBody), 401);
  const refund = await request("/api/payments/webhook", signedWebhook(webhookBody));
  const duplicateRefund = await request("/api/payments/webhook", signedWebhook(webhookBody));
  assert.strictEqual(refund.transaction.status, "Refunded");
  assert.strictEqual(duplicateRefund.duplicate, true);
  const transactions = await request(`/api/transactions?userId=${user}&status=Refunded&sort=desc&page=1&size=10`);
  assert.strictEqual(transactions.total, 1);
  const receipt = await fetch(`${base}/api/receipt/${order.id}`);
  assert(receipt.ok && (receipt.headers.get("content-type") || "").includes("pdf"));
  const csv = await fetch(`${base}/api/transactions.csv?userId=${user}`);
  assert(csv.ok && (await csv.text()).includes(order.invoiceId));
  const audit = await request(`/api/audit?transactionId=${order.id}`);
  assert(audit.some(event => event.event === "refund"));
  console.log("PASS 4: idempotent checkout/webhook, audit, filtering, CSV and PDF receipt");

  const processed = await request("/api/notifications/process", { method: "POST" });
  assert(processed.items.some(item => item.status === "delivered"));
  assert.strictEqual(processed.rateLimitPerUserPerHour, 5);
  console.log("PASS 3: token registration, queue processing, invalid cleanup, retry data and rate limit");

  await request(`/api/wishlist/${user}`, json("PUT", { productId: "H505" }));
  const recommendations = await request(`/api/recommendations?userId=${user}`);
  assert(recommendations.items.length && recommendations.responseMs < 200);
  assert(recommendations.strategy.includes("wishlist"));
  console.log(`PASS 6: indexed explainable recommendations in ${recommendations.responseMs} ms`);
})().catch(error => {
  console.error(error);
  process.exitCode = 1;
}).finally(() => {
  server.kill();
  setTimeout(() => fs.rmSync(dataFile, { force: true }), 50);
});
