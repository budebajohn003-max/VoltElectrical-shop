# B-Tech Electronics — Lomi-style easy storefront

This folder is the **new version** of the B-Tech Electronics storefront. It has a deliberately
simple customer UI — browse, tap a product, add to bag, checkout — plus the features that made
Lomi Store easy for customers and staff to adopt.

## Run locally

```bash
cd ~/Projects/B-Tech-Electronics
python3 -m http.server 8080
# open http://localhost:8080
```

No build step is needed — it is a static site (`index.html`, `styles.css`, `app.js`, `auth.js`, `admin.js`).

## What's new compared to the fork

### For customers
- **Simplified shopping UI** — one short home page with category chips and a product grid.
  Removed the multi-step guided flow, filters, density toggle, quick view, long descriptions,
  trust sections, and extra content pages. Product pages show only the photo, name, price,
  one-line note, quantity, Add to bag, and Share on WhatsApp. Checkout is a single short form.
- **Account bag ("My Bag")** — the bag is saved per customer account on the device.
  - Guests can still add to bag; when they log in / sign up, their guest bag is merged into
    their account bag automatically.
  - Logging out keeps the account bag saved and returns to the guest bag.
  - Existing carts from older versions are carried over once automatically.
- **"Bag" language throughout** — Cart / Add to cart now reads Bag / Add to bag, matching Lomi's
  familiar "My Bag" flow.
- **Light / dark mode** — header toggle remembers the choice (`btech_theme`); follows the device
  preference on first visit.
- **WhatsApp sharing** — "Share" button on every product detail page opens WhatsApp with the
  product name, price and link.
- **Send order on WhatsApp** — after placing an order, the success page can send the full order
  summary to the shop's WhatsApp (`255755263185`).
- Search, local customer accounts, and the bag drawer still work. Customer login/sign up is in
  the menu (hamburger icon → Log in / Sign up).

### For admins (menu → Admin → local demo: `admin@btech.co.tz` / `Admin@2026`)
- **Sales record tab** (Lomi "Mkeka" style):
  - Record a sale: search/filter products by category first, choose a product, then the sale form
    follows with quantity, date, normal price, and sold price (discounts supported).
  - Selling deducts stock automatically; editing or deleting a sale adjusts/restores stock.
  - Lomi-style layout: search bar, filter-by selector, sale count, numbered pagination, total
    sales value / products sold band, product sale summary, and a Data Management "Clean Data"
    card (clears sales and restores their quantities to stock).
  - **Export Excel** and **Export shop report** open a named-export dialog (for example
    `1new`, `1up`, `2up`) with a saved Previous exports history on this device. Each history
    entry has an **Export again** action that restores the archived workbook or reopens the
    saved PDF report for printing. Excel exports, shop reports, and PDFs each have separate
    history lists. The latest 50 export events are tracked on this device.
  - Exported workbooks use an office-ready branded layout with clear title and metadata bands,
    formatted headers, alternating rows, filters, and a TOTAL row with Excel `SUM` formulas.
    Export date, export name, and record counts remain included in the workbook.
    - Sales file: `mauzo-ya-<name>_<date>.xlsx`, sheet `Sales`.
    - Daily sales file: `mauzo-ya-siku-<name>_<date>.xlsx`, sheets `Daily sales` and
      `Daily product sales`.
    - Shop report file: `ripoti-ya-duka-<name>_<date>.xlsx`, sheets `Shop report`,
      `Daily sales`, `Daily product sales`, and `Summary`.
    - CSV fallback is used if the SheetJS CDN is unavailable.
- **Inventory tab** — live quantity left per product, recorded sales qty, online orders qty,
  total sold qty, sales value, stock value, and low/out-of-stock alerts.
- **Daily sales record** — every day listed with products sold (`Product × qty`), recorded qty,
  online order qty, total quantity sold, number of entries, and sales value, with a totals band
  for days with sales, total quantity sold, recorded/online split, and total sales value.
- Customer checkout re-checks stock, limits bag quantities to available stock, and deducts
  stock when an order is placed; out-of-stock products are blocked automatically.
- Overview now shows sales-record entries alongside orders and products.
- Existing product management (add/edit/delete, local photo upload) and orders list are unchanged.
  All data lives in this browser via localStorage — no external backend is required.

## Data storage (all local-first, no setup required)
| Key | Purpose |
|---|---|
| `btech_cart_guest` | Guest bag |
| `btech_cart_<email>` | Per-account bag |
| `btech_user` | Logged-in customer session |
| `btech_users` | Local customer accounts fallback |
| `btech_theme` | `light` or `dark` |
| `btech_sales` | Admin sales record entries |
| `btech_catalog`, `btech_orders`, `btech_admin_session` | Existing catalog/orders/admin data |
