const fs = require("fs");
const vm = require("vm");
const assert = require("assert");

const source = fs
  .readFileSync(require.resolve("../src/recent.js"), "utf8")
  .replace(/export function /g, "function ")
  .concat("\nmodule.exports={mergeRecent,recommendationReason,cartTotal};");
const context = { module: { exports: {} }, exports: {}, Map, Date, Number };
vm.runInNewContext(source, context);
const { mergeRecent, recommendationReason, cartTotal } = context.module.exports;

const themeSource = fs
  .readFileSync(require.resolve("../src/theme.js"), "utf8")
  .replace(/export const /g, "const ")
  .concat("\nmodule.exports={THEMES,THEME_ORDER};");
const themeContext = { module: { exports: {} }, exports: {}, Object };
vm.runInNewContext(themeSource, themeContext);
const { THEMES, THEME_ORDER } = themeContext.module.exports;

function luminance(hex) {
  const channels = hex.match(/[0-9a-f]{2}/gi).map(value => parseInt(value, 16) / 255);
  const linear = channels.map(value => value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4);
  return 0.2126 * linear[0] + 0.7152 * linear[1] + 0.0722 * linear[2];
}

function contrast(left, right) {
  const a = luminance(left);
  const b = luminance(right);
  return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
}

const merged = mergeRecent(
  [{ productId: "A", viewedAt: "2026-01-01T10:00:00.000Z" }],
  [
    { productId: "A", viewedAt: "2026-01-01T11:00:00.000Z" },
    { productId: "B", viewedAt: "2026-01-01T09:00:00.000Z" }
  ]
);
assert.equal(merged.length, 2);
assert.equal(merged[0].productId, "A");
assert.equal(merged[0].viewedAt, "2026-01-01T11:00:00.000Z");

const many = Array.from({ length: 30 }, (_, index) => ({
  productId: `P${index}`,
  viewedAt: new Date(2026, 0, index + 1).toISOString()
}));
assert.equal(mergeRecent([], many).length, 20);
assert.equal(cartTotal({ active: [{ product: { price: 500 }, quantity: 2 }] }), 1000);
assert.ok(
  recommendationReason(
    { category: "Electronics", gender: "All", tier: "Luxe", popularity: 98 },
    { interests: ["Electronics"], gender: "Women", tier: "Luxe" }
  ).includes("Electronics interest")
);
Object.values(THEMES).forEach(theme => {
  assert.ok(contrast(theme.text, theme.background) >= 4.5, `${theme.name} body contrast`);
  assert.ok(contrast(theme.onPrimary, theme.primary) >= 4.5, `${theme.name} button contrast`);
});
assert.deepStrictEqual(Array.from(THEME_ORDER), ["system", "light", "dark", "contrast"]);
const appSource = fs.readFileSync(require.resolve("../App.js"), "utf8");
assert.ok(!/#[0-9a-f]{6}/i.test(appSource), "App components must not hardcode colors");

console.log("PASS: mobile logic, extensible themes, WCAG contrast and no component color literals");
