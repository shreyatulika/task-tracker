export function mergeRecent(serverItems = [], localItems = [], limit = 20) {
  const unique = new Map();
  [...serverItems, ...localItems].forEach((item) => {
    if (!item?.productId || !item?.viewedAt) return;
    const current = unique.get(item.productId);
    if (!current || Date.parse(item.viewedAt) > Date.parse(current.viewedAt)) {
      unique.set(item.productId, item);
    }
  });
  return [...unique.values()]
    .sort((a, b) => Date.parse(b.viewedAt) - Date.parse(a.viewedAt))
    .slice(0, limit);
}

export function recommendationReason(product, profile = {}) {
  const reasons = [];
  if ((profile.interests || []).includes(product.category)) reasons.push(`${product.category} interest`);
  if (profile.gender && (product.gender === profile.gender || product.gender === "All")) reasons.push("profile fit");
  if (profile.tier === product.tier) reasons.push(`${product.tier} budget`);
  reasons.push(`${product.popularity || 0}% popularity`);
  return reasons.slice(0, 3).join(" · ");
}

export function cartTotal(cart = { active: [] }) {
  return (cart.active || []).reduce(
    (sum, item) => sum + Number(item.product?.price || item.priceAtAdd || 0) * Number(item.quantity || 1),
    0
  );
}
