# PetCare

React storefront with an Express API and MongoDB. The API seeds the existing 44 products and their sample inventory on first boot. Catalog updates never reset existing prices or stock.

## Run locally

1. Install the repository's frontend and backend dependencies with `npm install` in each directory.
2. With MongoDB 7 or newer installed locally, start the development replica set with `cd backend && npm run db:local`. It listens on `127.0.0.1:27018` and stores data in `backend/.local-data/mongodb`. A hosted MongoDB replica set also works.
3. Copy `backend/.env.example` to `backend/.env` if you are setting up a fresh workspace. Generate a private secret for `JWT_SECRET`. Place environment overrides in `backend/.env.local` for local development. Run `npm run dev` from `backend`.
4. Copy `frontend/.env.example` to `frontend/.env` if the API URL needs changing. Run `npm run dev` from `frontend` and open `http://localhost:5173`.

## Store operations

- On the registration form, click **Verify** next to the email address and enter the six-digit code below it before submitting. To grant that account admin access, run `npm run make-admin -- your@email.example` from `backend`. Open **My Account → Store Admin** to manage products, stock, coupons and order fulfillment.
- In **Products**, add or edit catalog details, choose a homepage collection, upload a JPG, PNG or WebP up to 2 MB, or enter an HTTPS image URL. Search by SKU, name, brand or category, filter by availability, and save stock directly from the inventory list.
- Use **Additional product photos** to add up to three images alongside the cover photo. Shoppers can select any thumbnail on the product detail page.
- **Remove** hides a product from customers and keeps its order history available. **Restore** makes it available in the shop again. Uploaded images are stored in MongoDB.
- Signed-in carts and applied coupons are saved to MongoDB. Guest carts stay in the browser and merge on sign-in. If the same item is in both carts, the higher quantity is kept. Checkout uses the saved cart and clears it when the order is recorded.
- Checkout supports Cash on Delivery. Admins mark orders **Shipped** and **Delivered**. Customers can track their own orders and cancel an unshipped COD order in My Account. Existing orders from the earlier demo remain visible in account history.
- Prices use USD. Checkout charges a flat $7 shipping fee and starts with a `PET10` coupon. Administrators can create, disable and set expiration dates for coupons. Shipping status is managed in Store Admin.
- Newsletter registrations and signed-in product reviews are saved to MongoDB.

## Service configuration

- Nodemailer sends verification codes, welcome emails, password reset links, order confirmations, shipment notices, and itemized invoice emails. Set `SMTP_URL` and `SMTP_FROM` in the backend with your SMTP provider's credentials and verified sender. In local development, `EMAIL_MODE=console` previews messages in the backend terminal when SMTP is absent. Console mode requires a non-production environment and a loopback storefront URL.
- For a personal Gmail sender, create a [Google App Password](https://support.google.com/mail/answer/185833) with 2-Step Verification enabled. Run `npm run setup:gmail` from `backend` to verify and save the SMTP settings, then restart the backend.
- React Email renders the HTML for these messages from `backend/src/modules/email/templates.js`. Recipients also get a plain-text version.
- Orders with Cash on Delivery get confirmation and an invoice when placed. Online orders get those emails after payment is confirmed. Marking an order **Shipped** sends the shipment notice. The invoice has a printable HTML attachment. The backend retries queued welcome and order emails after SMTP failures.
- To enable card payments, set `STRIPE_SECRET_KEY` and `STRIPE_WEBHOOK_SECRET`. Configure Stripe to send `checkout.session.completed` and `checkout.session.expired` events to `POST /store/webhooks/stripe`. Start with test keys and a Stripe CLI webhook listener for local testing. [Stripe Checkout fulfillment](https://docs.stripe.com/checkout/fulfillment)
- Production uses HTTPS for the storefront and API. Set `FRONTEND_URL` to the storefront origin and `VITE_API_BASE_URL` to the HTTPS API URL. A storefront and API under the same site make credentialed requests compatible with browser cookie restrictions.

## Checks

Run `npm test` from `backend` with `mongod` available. The test creates its own temporary MongoDB replica set. Run `npm run lint` and `npm run build` from `frontend`.
