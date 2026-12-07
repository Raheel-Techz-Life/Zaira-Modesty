# Zaira Modesty

A Next.js hijab and accessories storefront for Haniya, with Google owner sign-in, a Supabase product catalogue, and Razorpay checkout.

## Run locally

1. Install Node.js 20+ and run `npm install`.
2. Copy `.env.example` to `.env.local`.
3. Configure Supabase, Google OAuth, Razorpay test credentials, and at least one active prepaid delivery rule as described below.
4. Run `npm run dev` and open http://localhost:3000.

The storefront intentionally has no seeded/sample products or demo administrator. Until Supabase is configured and real products are published, the catalogue remains empty. The ignored `.zaira-local` folder is not loaded or deleted; it may contain earlier local edits, so keep it as a backup while migrating any wanted items into Supabase.

## Supabase and Google owner access

- For a new project, run [`supabase/schema.sql`](./supabase/schema.sql) in the Supabase SQL editor.
- For an existing project, run [`supabase/migrations/20261207000000_storefront_and_product_details.sql`](./supabase/migrations/20261207000000_storefront_and_product_details.sql), then [`supabase/migrations/20261207010000_product_image_uploads.sql`](./supabase/migrations/20261207010000_product_image_uploads.sql).
- Put the Supabase project URL and public anon key in `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY`. Keep `SUPABASE_SERVICE_ROLE_KEY` on the server only; checkout uses it for trusted order writes.
- In Google Cloud Console, create an OAuth client ID for a Web application. Copy the callback URI shown in Supabase Auth → Providers → Google (usually `https://<project-ref>.supabase.co/auth/v1/callback`) into the Google client's authorized redirect URIs.
- Enable Google in Supabase Auth → Providers, add the Google client ID and secret there, and allow `http://localhost:3000/auth/callback` plus the deployed site's `/auth/callback` in Supabase's redirect URL settings.
- Set `ADMIN_EMAILS` to the exact owner Google email address. Sign in once with that account, then grant its database profile the admin role from a trusted SQL session:

```sql
update public.profiles p
set role = 'admin'
from auth.users u
where p.id = u.id and u.email = 'OWNER_EMAIL@example.com';
```

Google sign-in alone never grants dashboard access. The server checks both the Google identity/email allowlist and the database admin role. Do not grant roles from browser-submitted identity data.

## Add real products

Sign in at `/login` with the allowed Google account and open `/admin`. Add accurate product details and a product photo, save as a draft, review the storefront, then publish. Product prices and item names are read from Supabase; only active products appear publicly. Verify every photo, price, fabric composition, care instruction, bundle content and policy before publishing.

## Free-tier chatbot API

Create a Gemini API key in [Google AI Studio](https://aistudio.google.com/api-keys), put it in the server-only `GEMINI_API_KEY` variable in `.env.local`, and restart the app. The default model is `gemini-3.5-flash-lite`; set `GEMINI_MODEL` if Google changes availability or you choose another model. The assistant uses Gemini when that key exists; an OpenAI key remains an optional fallback.

Google's free tier has model-specific quotas and rate limits, not unlimited usage. Google states that free-tier prompts and responses may be used to improve its products, so do not send customer or confidential information. The assistant sends chat and product text only; selected photos are uploaded to the catalogue after owner confirmation and are not sent to the model. OpenAI fallback usage may incur charges. Review the [current Gemini API pricing and tier terms](https://ai.google.dev/gemini-api/docs/pricing) before use.

The assistant prepares a product preview. Product changes are not written until the signed-in owner confirms it. It only handles catalogue changes; homepage content, reviews and payment settings remain in their dashboard sections.

## Orders, delivery and payment

Checkout uses Razorpay Standard Checkout in INR. Create a Razorpay account, generate **Test Mode** API keys, and set `RAZORPAY_KEY_ID` and `RAZORPAY_KEY_SECRET` in `.env.local`. Never use the secret in browser code.

In Razorpay Dashboard, add a webhook pointing to `https://<your-domain>/api/checkout/webhook` and subscribe to `payment.captured` and `payment.failed`. Set the webhook signing secret as `RAZORPAY_WEBHOOK_SECRET`. The app creates Razorpay orders server-side, recalculates product prices from the active Supabase catalogue, checks delivery rules, verifies the payment signature and captured status server-side, and also processes signed webhooks. Orders only become confirmed after a captured payment is verified.

Add **only areas you can actually serve** to `public.shipping_rules`. For example, after replacing these illustrative values with a real serviceable PIN, state, city and delivery fee:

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
