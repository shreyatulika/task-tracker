const { spawn } = require("child_process");
const assert = require("assert");
const fs = require("fs");
const os = require("os");
const path = require("path");
const dataFile = path.join(os.tmpdir(), `aurevia-smoke-${process.pid}.json`);
const server = spawn(process.execPath, ["server/server.js"], {
  stdio: "ignore",
  env: { ...process.env, PORT: "4000", DATA_FILE: dataFile, NOTIFICATION_WORKER_MS: "3600000" }
});
const base = "http://127.0.0.1:4000";
const json = async (path, options) => {
  const response = await fetch(base + path, options);
  const body = await response.json();
  assert(response.ok, `${path}: ${JSON.stringify(body)}`);
  return body;
};
(async () => {
  await new Promise(resolve => setTimeout(resolve, 500));
  const home = await fetch(base + "/");
  assert(home.ok && (await home.text()).includes("Aurevia"));
  const health = await json("/api/health");
  assert.strictEqual(health.notificationWorker, "automatic");
  const products = await json("/api/products");
  assert(products.length >= 16);
  assert(products.some(p => p.category === "Skincare" && p.skin));
  assert(products.some(p => p.category === "Gadgets" && p.advance));
  const recent = await json("/api/recent/test-user", {method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({items:[{productId:"S101",viewedAt:new Date().toISOString()}]})});
  assert(recent.length === 1);
  let cart = await json("/api/cart/test-user");
  cart = await json("/api/cart/test-user", {method:"PUT",headers:{"Content-Type":"application/json"},body:JSON.stringify({version:cart.version,productId:"S101",action:"active",quantity:1})});
  assert(cart.active.length === 1);
  const order = await json("/api/checkout", {method:"POST",headers:{"Content-Type":"application/json","Idempotency-Key":`smoke-${Date.now()}`},body:JSON.stringify({userId:"test-user",paymentMode:"UPI"})});
  assert(order.invoiceId);
  const recs = await json("/api/recommendations?userId=test-user");
  assert(recs.responseMs < 200);
  const alerts = await json("/api/price-alerts/test-user", {method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({productId:"G201",targetPrice:5000})});
  assert(alerts.length >= 1);
  console.log("PASS: all critical flows");
})().catch(error => { console.error(error); process.exitCode = 1; }).finally(() => {
  server.kill();
  setTimeout(() => fs.rmSync(dataFile, { force: true }), 50);
});
