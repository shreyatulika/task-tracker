# Aurevia Luxe — Explainable Personal Commerce

One-click B.Tech capstone demo. Double-click `START_AUREVIA.bat`.

The marketplace combines Luxe and Everyday skincare, electronics, clothing and shoes.
Its onboarding captures customer name, gender, skin type, concerns and shopping tier.
Every product explains why it may be worth buying, supporting evidence and trade-offs.

Core engineering modules: anonymous-to-login recent-history merge, centralized persisted
theme, queued notifications, audited paginated transactions, idempotent checkout,
streaming CSV, PDF receipts, optimistic cart locking, Save for Later, price-drop alerts,
wishlist/history recommendations and cold-start popularity fallback.

Requires Node.js 18+. No `npm install` and no Docker are required.

Manual start: `node server/server.js`, then open http://localhost:5050.

Verification: `npm test`.
