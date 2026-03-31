# Florvia Landing + Admin Backend

Mobile-first landing page with hidden admin upload panel and shared backend storage.

## Stack

- Frontend: `index.html` + `assets/js/main.js`
- Backend API (Vercel Functions): `api/products.js`, `api/products/reset.js`
- Storage:
  - Product metadata in Vercel KV
  - Uploaded images in Vercel Blob

## What is now possible

- Customers see the same uploaded products across devices.
- Admin can add product image/title/price/description from phone.
- Admin can remove products.
- Admin can reset list to default products.

## Admin mode

Open your deployed URL with:

- `#manage` (or `#admin`)
- Example: `https://your-site.vercel.app/#manage`

Admin panel is hidden for normal visitors.

## Vercel setup (required)

1. Import project to Vercel
2. In Vercel dashboard, connect:
   - **Vercel KV** (creates `KV_REST_API_URL`, `KV_REST_API_TOKEN`, etc.)
   - **Vercel Blob** (creates `BLOB_READ_WRITE_TOKEN`)
3. Add environment variable:
   - `ADMIN_SECRET` = your private passcode for admin upload/delete/reset
4. Redeploy

## Local dev

```bash
npm install
npm run dev
```

Then open local URL from Vercel dev output and use `#manage` for admin panel.

## Notes

- Uploaded images are no longer saved only in browser; they are stored in Blob.
- Product list is shared via KV, so customers see changes.
- Keep `ADMIN_SECRET` private.
