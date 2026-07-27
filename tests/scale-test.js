const { spawn } = require("child_process");
const assert = require("assert");
const fs = require("fs");
const os = require("os");
const path = require("path");
const { performance } = require("perf_hooks");

const PORT = 4070;
const base = `http://127.0.0.1:${PORT}`;
const dataFile = path.join(os.tmpdir(), `aurevia-scale-${process.pid}.json`);
const userId = "scale-test-user";
const transactions = Array.from({ length: 10000 }, (_, index) => ({
  id: `scale-${index}`,
  invoiceId: `INV-SCALE-${index}`,
  idempotencyKey: `scale-key-${index}`,
  userId,
  paymentMode: index % 2 ? "Card" : "UPI",
  subtotal: 1000 + index,
  discount: 0,
  amount: 1000 + index,
  status: index % 2 ? "Paid" : "Refunded",
  createdAt: new Date(Date.UTC(2026, 0, 1, 0, 0, 0) + index * 1000).toISOString()
})).reverse();

fs.writeFileSync(dataFile, JSON.stringify({
  recent: {},
  browsingHistory: {},
  carts: {},
  transactions,
  audit: [],
  notificationTokens: {},
  notificationQueue: [],
  priceAlerts: {},
  users: {},
  wishlists: {},
  webhookEvents: {},
  notificationRate: {}
}));

const server = spawn(process.execPath, ["server/server.js"], {
  stdio: "ignore",
  env: {
    ...process.env,
    PORT: String(PORT),
    DATA_FILE: dataFile,
    NOTIFICATION_WORKER_MS: "3600000"
  }
});

(async () => {
  await new Promise(resolve => setTimeout(resolve, 600));
  const started = performance.now();
  const response = await fetch(
    `${base}/api/transactions?userId=${userId}&status=Paid&paymentMode=Card&sort=desc&page=50&size=50`
  );
  const elapsed = performance.now() - started;
  const page = await response.json();
  assert(response.ok);
  assert.strictEqual(page.total, 5000);
  assert.strictEqual(page.page, 50);
  assert.strictEqual(page.items.length, 50);
  assert(elapsed < 200, `10,000-row transaction page took ${elapsed.toFixed(2)} ms`);

  const recommendationResponse = await fetch(`${base}/api/recommendations?userId=${userId}`);
  const recommendations = await recommendationResponse.json();
  assert(recommendationResponse.ok);
  assert(recommendations.responseMs < 200);

  console.log(
    `PASS: 10,000-row server filtering/pagination ${elapsed.toFixed(2)} ms; recommendations ${recommendations.responseMs} ms`
  );
})().catch(error => {
  console.error(error);
  process.exitCode = 1;
}).finally(() => {
  server.kill();
  setTimeout(() => fs.rmSync(dataFile, { force: true }), 50);
});
