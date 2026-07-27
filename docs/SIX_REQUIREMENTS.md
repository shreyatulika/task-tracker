# Six-Requirement Verification

Run `npm test` to execute the automated acceptance suite.

1. Recently Viewed uses local browser storage plus server synchronization. Server results are
   deduplicated by product ID, timestamp sorted and limited to 20; login merges guest history.
   A separate 50-item, 90-day server history supports recommendations.
2. Theme values live in `public/theme.js`. The web storage adapter follows AsyncStorage's
   asynchronous `getItem`/`setItem` interface, detects device preference on first use and
   supports light, dark and high-contrast themes.
3. Notifications use browser notifications on web. Backend device-token storage, scheduled
   cart reminders, delivery queue, exponential retry data, five-per-hour rate limiting and
   invalid-token removal are implemented.
4. Transactions support server filtering, sorting and pagination, idempotent checkout and
   webhooks, creation/failure/refund audit events, streaming CSV and timestamped PDF invoices.
5. Cart mutations use a version field for optimistic locking. Active and saved collections
   are unique and separate. Checkout revalidates stock, current price and discontinued status.
6. Recommendations combine indexed product lookup, category history, wishlist overlap,
   declared interests, gender/tier fit and popularity fallback. Product maps avoid N+1 lookup.

Recommendation scoring is O(P + H + W), where P is catalog size, H is retained history
(maximum 50), and W is wishlist size. Cold start ranks by popularity plus declared profile.
