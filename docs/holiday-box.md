# Holiday box

`/[locale]/holiday-box` builds a box from active, in-stock **available** catalog products. Customers select quantities and see the box preview; no ingredient customization is requested. Each selection is added as a normal catalog line, so existing checkout, promo-code pricing and admin orders continue to use catalog IDs and prices.

In Admin → Available products, add the festive products with their actual name, price, image and stock. Names containing `շամփ` / `skewer`, `տոլմ` / `dolma`, or `խոզ` / `բուդ` / `pork` / `ham` appear under the corresponding filter. Products with no stock stay unavailable. No sample prices or stock are invented.

# Product-view notifications

Cake product pages and PartyShop product modals POST the catalog ID to `/api/catalog-cake-view`. The server looks up the active product and sends a Telegram message. Configure **server-only** `TELEGRAM_BOT_TOKEN` and `TELEGRAM_CHAT_ID` locally and in Vercel, then redeploy. No bot token is bundled in PartyShop anymore. Replace the previously client-exposed bot token in BotFather and set the replacement in these environment variables.

Checks: `node scripts/catalog/view-api.cjs`.

## Dedicated admin editor
Open Admin → Ամանորյա բոքս. Add a name, price in AMD, category, stock quantity and JPG/PNG/WebP image (up to 5 MB). Products can be edited here. The category is explicitly saved in catalog_products.ingredients as holiday-box:skewer, holiday-box:dolma or holiday-box:ham; no schema migration is required. The customer page reads this category regardless of the product name. Legacy name matching remains supported.

Reference categories: tree (Christmas tree), blinchiks (one set of 3 crepes), ham, dolma (one set of 3 dolmas). The entered price and stock refer to one complete product/set, not each individual crepe or dolma. Upload the actual transparent PNG assets from the reference chat via the admin editor; that pasted transcript contains filenames only, not image data.

## Four-treat builder
The holiday page now fills four slots and uses one meat selection for the whole box.
Chicken is 7,000 AMD; standard cake meat adjustments are applied once per box:
beef 8,000, lamb 10,000, turkey 14,000, salmon 16,000 AMD.
The existing admin catalog price is retained but is not summed in this fixed box.
Each selected treat is a catalog cart line priced at one quarter of the box total;
its options include `holidayBox: true` and `selectedAnimal`. The ingredient field
also records the meat for order messages. Promo/gift checkout reprices these lines
using the shared price helper and requires a holiday-box catalog marker.
Mobile has a fixed four-slot summary; desktop has a sticky summary beside the grid.
