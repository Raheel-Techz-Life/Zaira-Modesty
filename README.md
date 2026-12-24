# Zaira Modesty

A Next.js abaya storefront (with matching hijabs, accessories and gift hampers) for Haniya, with Google owner sign-in, a Supabase product catalogue, and Razorpay checkout.

## Run locally

1. Install Node.js 20+ and run `npm install`.
2. Copy `.env.example` to `.env.local`.
3. Configure Supabase, Google OAuth, Razorpay test credentials, and at least one active prepaid delivery rule as described below.
4. Run `npm run dev` and open http://localhost:3000.

The storefront intentionally has no seeded/sample products or demo administrator. Until Supabase is configured and real products are published, the catalogue remains empty. The ignored `.zaira-local` folder is not loaded or deleted; it may contain earlier local edits, so keep it as a backup while migrating any wanted items into Supabase.

## Supabase and Google owner access

- For a new project, run [`supabase/schema.sql`](./supabase/schema.sql) in the Supabase SQL editor.
- For an existing project, run the files in `supabase/migrations/` in date order. The four newest (`20261212…` to `20261215000000_abaya_sizes.sql`) are required for customer profiles, saved addresses, gift hampers, photo galleries, stock, the Abaya product type and sizes. The owner dashboard shows a **Copy update** button with all of them when the database is behind.
- Put the Supabase project URL and public anon key in `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY`. Keep `SUPABASE_SERVICE_ROLE_KEY` on the server only; checkout uses it for trusted order writes.
- Optional but recommended: set `NEXT_PUBLIC_GOOGLE_CLIENT_ID` to the Google OAuth Web Client ID used by Supabase's Google provider. The login page then shows Google's own sign-in button (popup on your site) and signs in with `signInWithIdToken`, so customers never see the `*.supabase.co` address. Add your site URL(s) and `http://localhost:3000` under **Authorized JavaScript origins** in Google Cloud. Without it, the classic redirect sign-in is used.
- In Google Cloud Console, create an OAuth client ID for a Web application. Copy the callback URI shown in Supabase Auth → Providers → Google (usually `https://<project-ref>.supabase.co/auth/v1/callback`) into the Google client's authorized redirect URIs.
- Enable Google in Supabase Auth → Providers, add the Google client ID and secret there, and allow `http://localhost:3000/auth/callback` plus the deployed site's `/auth/callback` in Supabase's redirect URL settings.
- Set `ADMIN_EMAILS` to the owner's Google email (comma-separate several). With `SUPABASE_SERVICE_ROLE_KEY` set, the owner is granted the database `admin` role automatically on sign-in — no SQL needed. Everyone else is a customer.

### Customer vs owner login

- `/login` has two tabs. **Customer** signs in with Google and returns to the page they came from (or the home page). **Store owner** signs in and goes straight to `/admin`; a non-owner account is refused there.
- Once signed in, the header shows the Google photo; clicking it opens a menu with **My profile**, **My orders**, **Owner dashboard** (owner only) and **Sign out**. `/login` never asks a signed-in user to log in again.
- `/account` shows the profile (name, email, phone, photo), saved addresses (add/edit/delete/default) and order history with status. Orders placed while signed in are linked to the account.

## Owner dashboard (`/admin`)

- **Products** — add abayas, hijabs, accessories or gift hampers. Upload a main photo plus up to 8 gallery photos (drag & drop), set price and "was" price, sizes (abaya lengths 52–60, S–XXL or free size), fabric (quick picks), colour, pattern, how-to-wear, care, tags, stock and featured. Publish/unpublish, mark sold out, or delete from each card.
- **Build hamper** — pick abayas, hijabs or accessories to include; the editor shows their combined value and suggests a discounted price. Hamper pages list everything inside.
- **Orders** — every order with customer contact and address; update status (confirmed → packed → shipped → delivered) and add a tracking link, which customers see in their profile.
- **Delivery** — set an all-India delivery fee and override it per state, city or PIN. Checkout refuses addresses with no matching rule.
- **Photo reviews**, **Homepage** editor and **AI assistant** as before.

## Free-tier chatbot API

Create a free Gemini API key in [Google AI Studio](https://aistudio.google.com/api-keys) and set it as the server-only `GEMINI_API_KEY` (Vercel → Environment Variables, type Secret; `.env.local` for local dev), then redeploy. The owner can send photos plus a sentence; Gemini reads the photos and prepares a new item or an edit, which the owner applies with one tap through the normal product server actions. The model defaults to `gemini-flash-latest` with automatic fallbacks; set `GEMINI_MODEL` to pin one.

Google's free tier has model-specific quotas and rate limits, not unlimited usage. Google states that free-tier prompts and responses may be used to improve its products, so do not send customer or confidential information. The assistant sends chat and product text only; selected photos are uploaded to the catalogue after owner confirmation and are not sent to the model. OpenAI fallback usage may incur charges. Review the [current Gemini API pricing and tier terms](https://ai.google.dev/gemini-api/docs/pricing) before use.

The assistant prepares a product preview. Product changes are not written until the signed-in owner confirms it. It only handles catalogue changes; homepage content, reviews and payment settings remain in their dashboard sections.

## Orders, delivery and payment

Checkout uses Razorpay Standard Checkout in INR. Create a Razorpay account, generate **Test Mode** API keys, and set `RAZORPAY_KEY_ID` and `RAZORPAY_KEY_SECRET` in `.env.local`. Never use the secret in browser code.

The webhook is optional but recommended (it confirms payments even if the customer closes the tab). In Razorpay Dashboard, add a webhook pointing to `https://<your-domain>/api/checkout/webhook` and subscribe to `payment.captured` and `payment.failed`. Set the webhook signing secret as `RAZORPAY_WEBHOOK_SECRET`. The app creates Razorpay orders server-side, recalculates product prices from the active Supabase catalogue, checks delivery rules, verifies the payment signature and captured status server-side, and also processes signed webhooks. Orders only become confirmed after a captured payment is verified.

Set delivery fees in **Dashboard → Delivery** (or insert into `public.shipping_rules` directly). SQL example:

```sql
insert into public.shipping_rules
  (pincode, state, city, prepaid_available, cod_available, shipping_fee_paise, active)
values
  ('560001', 'Karnataka', 'Bengaluru', true, false, 5000, true);
```

The example is not inserted automatically. Fees are stored in paise (`5000` = ₹50). Checkout chooses the most specific active matching rule and blocks unsupported or ambiguous locations. Cash on delivery is not enabled. Test the complete flow with Razorpay Test Mode and a real delivery-rule configuration before switching to live keys.

The buyer receives an on-screen confirmation with an order number; recent order/contact details are visible only in the authenticated admin dashboard. Email notifications, tax calculation, shipping-label purchase, delivery tracking and automated fulfilment are not configured. The store owner must arrange delivery and customer follow-up manually.

## Database setup scripts

- New Supabase project: [`supabase/schema.sql`](./supabase/schema.sql)
- Existing storefront migration: [`supabase/migrations/20261207000000_storefront_and_product_details.sql`](./supabase/migrations/20261207000000_storefront_and_product_details.sql)
- Product image uploads: [`supabase/migrations/20261207010000_product_image_uploads.sql`](./supabase/migrations/20261207010000_product_image_uploads.sql)
