# SprintCommerce Functional Test Cases

| ID | Test | Expected result |
|---|---|---|
| TC-01 | View the same product twice | One history entry remains with the newest timestamp |
| TC-02 | Merge anonymous and signed-in history | Unique records are ordered and capped at 20 |
| TC-03 | Open the app for the first time | Device theme is detected |
| TC-04 | Select a theme and reload | The chosen theme is restored |
| TC-05 | Enable browser notifications | Permission and a device token are registered |
| TC-06 | Add an in-stock product | Active cart and version number update |
| TC-07 | Submit two updates with an old cart version | The stale update receives HTTP 409 |
| TC-08 | Add more units than available stock | The API rejects the quantity |
| TC-09 | Move a product to Save for Later | It is excluded from the cart total |
| TC-10 | Checkout with an empty cart | The API rejects the checkout |
| TC-11 | Repeat a checkout idempotency key | No duplicate transaction is created |
| TC-12 | Complete checkout | Transaction and audit records are created |
| TC-13 | Export transactions | CSV data is streamed to the browser |
| TC-14 | Download a receipt | A PDF with invoice ID and timestamp is generated |
| TC-15 | Request recommendations without history | Popularity cold-start results are returned |
| TC-16 | View products and request recommendations | Category/history ranking is applied |
| TC-17 | Inspect recommendation response | Measured response remains below 200 ms locally |
| TC-18 | Send an unsigned payment webhook | The API rejects it with HTTP 401 |
| TC-19 | Repeat a signed webhook event | The event is applied once without duplicate audit entries |
| TC-20 | Inspect all mobile theme pairs | Normal text contrast is at least WCAG 4.5:1 |
| TC-21 | Inspect React Native component source | No hexadecimal color literals exist outside theme configuration |
| TC-22 | Open more than one transaction page | Previous/next controls request server-side pages |
| TC-23 | Start the API without calling the process endpoint | The notification worker runs automatically |
| TC-24 | Query 10,000 generated transaction records | Indexed server filtering and pagination complete within 200 ms locally |
