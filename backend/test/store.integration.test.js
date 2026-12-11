import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { randomUUID } from "node:crypto";
import { once } from "node:events";
import { mkdtemp, rm } from "node:fs/promises";
import { createServer } from "node:net";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import test from "node:test";
import { setTimeout as delay } from "node:timers/promises";
import mongoose from "mongoose";
import Stripe from "stripe";
import User from "../src/modules/user/user.model.js";
import { EmailJob } from "../src/modules/email/outbox.js";
import { PendingRegistration } from "../src/modules/user/registration.js";
import { createOrder } from "../src/modules/store/order.service.js";

const script = (path) => fileURLToPath(new URL(`../${path}`, import.meta.url));
const openPort = async () => {
    const server = createServer().listen(0, "127.0.0.1");
    await once(server, "listening");
    const { port } = server.address();
    await new Promise((resolve, reject) => server.close((error) => error ? reject(error) : resolve()));
    return port;
};

const startNode = (args, cwd, env) => {
    const child = spawn(process.execPath, args, { cwd, env, stdio: ["ignore", "pipe", "pipe"] });
    let output = "";
    child.stdout.on("data", (chunk) => { output += chunk; });
    child.stderr.on("data", (chunk) => { output += chunk; });
    return {
        async waitFor(pattern) {
            for (let attempt = 0; attempt < 160; attempt++) {
                const match = output.match(pattern);
                if (match) return match;
                if (child.exitCode !== null) break;
                await delay(100);
            }
            assert.fail(`Missing output for ${pattern}:\n${output}`);
        },
        async stop() {
            if (child.exitCode !== null) return;
            const closed = once(child, "close");
            child.kill("SIGTERM");
            await closed;
        },
    };
};

const startSmtpInbox = async () => {
    const messages = [];
    let rejectRecipient;
    const server = createServer((socket) => {
        socket.setEncoding("utf8");
        socket.write("220 localhost PetCare test inbox\r\n");
        let buffer = "";
        let recipient;
        let data;
        socket.on("data", (chunk) => {
            buffer += chunk;
            let end;
            while ((end = buffer.indexOf("\r\n")) >= 0) {
                const line = buffer.slice(0, end);
                buffer = buffer.slice(end + 2);
                if (data && line === ".") {
                    if (recipient === rejectRecipient) {
                        rejectRecipient = null;
                        socket.write("451 Temporary inbox failure\r\n");
                    } else {
                        messages.push({ recipient, raw: data.join("\n") });
                        socket.write("250 Queued\r\n");
                    }
                    data = null;
                } else if (data) {
                    data.push(line.replace(/^\.\./, "."));
                } else if (line.startsWith("RCPT TO:")) {
                    recipient = line.match(/<([^>]+)>/)?.[1];
                    socket.write("250 OK\r\n");
                } else if (line === "DATA") {
                    data = [];
                    socket.write("354 End with a dot\r\n");
                } else if (line === "QUIT") {
                    socket.end("221 Closing\r\n");
                } else {
                    socket.write("250 localhost\r\n");
                }
            }
        });
    });
    server.listen(0, "127.0.0.1");
    await once(server, "listening");
    return {
        url: `smtp://127.0.0.1:${server.address().port}`,
        messages,
        rejectNext: (email) => { rejectRecipient = email; },
        async waitFor(recipient, pattern, start = 0) {
            for (let attempt = 0; attempt < 100; attempt++) {
                for (const message of messages.slice(start)) {
                    const match = message.recipient === recipient && message.raw.replace(/=\n/g, "").match(pattern);
                    if (match) return match;
                }
                await delay(100);
            }
            assert.fail(`No email to ${recipient} matching ${pattern}`);
        },
        stop: () => new Promise((resolve) => server.close(resolve)),
    };
};

test("storefront orders, stock, customer access and email delivery work with MongoDB", { timeout: 60_000 }, async (t) => {
    const temporary = await mkdtemp(join(tmpdir(), "petcare-test-"));
    const mongoPort = await openPort();
    const apiPort = await openPort();
    const origin = `http://127.0.0.1:${apiPort}`;
    const inbox = await startSmtpInbox();
    const env = {
        ...process.env,
        NODE_ENV: "test",
        PORT: String(apiPort),
        FRONTEND_URL: origin,
        JWT_SECRET: "isolated-petcare-test-secret",
        MONGOOSE_URL: `mongodb://127.0.0.1:${mongoPort}/petcare?replicaSet=petcare`,
        PETCARE_DB_PATH: join(temporary, "mongo"),
        PETCARE_MONGO_PORT: String(mongoPort),
        SMTP_URL: inbox.url,
        SMTP_FROM: "PetCare <test@example.test>",
        STRIPE_SECRET_KEY: "",
        STRIPE_WEBHOOK_SECRET: "",
    };
    const database = startNode([script("scripts/local-db.js")], temporary, env);
    let api;
    let stripeApi;
    t.after(async () => {
        await stripeApi?.stop();
        await api?.stop();
        await inbox.stop();
        await mongoose.disconnect();
        await database.stop();
        await rm(temporary, { recursive: true, force: true });
    });
    await database.waitFor(/PetCare MongoDB is ready/);
    api = startNode([script("app.js")], temporary, env);
    await api.waitFor(/PetCare API is ready/);
    await mongoose.connect(env.MONGOOSE_URL);

    const request = async (path, status, { method = "GET", body, cookie } = {}) => {
        const response = await fetch(origin + path, {
            method,
            headers: {
                ...(body ? { "Content-Type": "application/json" } : {}),
                ...(cookie ? { Cookie: cookie } : {}),
            },
            ...(body ? { body: JSON.stringify(body) } : {}),
        });
        const data = await response.json();
        assert.equal(response.status, status, `${method} ${path}: ${data.message ?? response.status}`);
        return { data, cookie: response.headers.get("set-cookie")?.split(";")[0] };
    };
    const signIn = async (email, password = "PetCareTest123!") => (
        await request("/user/loginUser", 200, { method: "POST", body: { email, password } })
    ).cookie;
    const register = async (email, resend = false) => {
        const details = { email, password: "PetCareTest123!", fullName: "Test Customer", role: "admin" };
        const { data } = await request(resend ? "/user/registerUser" : "/user/registration/request", 202, {
            method: "POST", body: resend ? details : { email },
        });
        const { verificationId } = data;
        assert.equal(data.code, undefined);
        assert.equal(data.delivery, "smtp");
        assert(Date.parse(data.expiresAt) > Date.now());
        const codePattern = /Your PetCare verification code is (\d{6})/;
        let [, code] = await inbox.waitFor(email, codePattern);
        await inbox.waitFor(email, /<h1[^>]*>Verify your email<\/h1>/);
        await request("/user/loginUser", 401, { method: "POST", body: { email, password: "PetCareTest123!" } });
        await request("/user/registration/resend", 429, { method: "POST", body: { verificationId } });
        if (resend) {
            const nextMessage = inbox.messages.length;
            await PendingRegistration.updateOne({ email }, { $set: { sentAt: new Date(Date.now() - 61_000) } });
            const resent = await request("/user/registration/resend", 200, { method: "POST", body: { verificationId } });
            assert.equal(resent.data.delivery, "smtp");
            [, code] = await inbox.waitFor(email, codePattern, nextMessage);
        }
        const verification = (code) => ({ method: "POST", body: { ...(resend ? {} : details), verificationId, code } });
        await request("/user/registration/verify", 400, verification(code === "000000" ? "111111" : "000000"));
        if (!resend) {
            await request("/user/registration/verify", 400, { method: "POST", body: { verificationId, code } });
            await request("/user/registration/verify", 400, {
                method: "POST", body: { ...verification(code).body, email: "other@example.test" },
            });
            assert.equal(await User.exists({ email }), null);
        }
        const isConfirmation = ({ recipient, raw }) => recipient === email && raw.includes("Subject: Registration successful | PetCare");
        assert.equal(inbox.messages.filter(isConfirmation).length, 0);
        if (resend) inbox.rejectNext(email);
        await request("/user/registration/verify", 201, verification(code));
        await request("/user/registration/verify", 400, verification(code));
        if (resend) {
            const user = await User.findOne({ email });
            const filter = { _id: `welcome:${user._id}`, attempts: 1 };
            for (let attempt = 0; attempt < 60 && !await EmailJob.exists(filter); attempt++) await delay(100);
            const retry = await EmailJob.updateOne(filter, { $set: { nextAttemptAt: new Date() } });
            assert.equal(retry.modifiedCount, 1);
        }
        await inbox.waitFor(email, /Subject: Registration successful \| PetCare/);
        await inbox.waitFor(email, /<h1[^>]*>Registration successful<\/h1>/);
        assert.equal(inbox.messages.filter(isConfirmation).length, 1);
        return signIn(email);
    };

    const customerEmail = "customer@example.test";
    const customer = await register(customerEmail);
    const operatorEmail = "operator@example.test";
    const ordinary = await register(operatorEmail, true);
    await request("/store/admin/products", 403, { cookie: ordinary });
    const promote = startNode([script("scripts/make-admin.js"), operatorEmail], temporary, env);
    await promote.waitFor(/Administrator access granted/);
    const admin = await signIn(operatorEmail);
    const { data: catalog } = await request("/store/products", 200);
    assert.equal(catalog.onlinePayment, false);
    assert(catalog.products.length > 0);
    const sku = "integration-pet-food";
    const { data: savedProduct } = await request("/store/admin/products", 201, {
        method: "POST", cookie: admin,
        body: { id: sku, name: "Test Pet Food", category: "Cat Food", price: "23.48", stock: 1, active: true },
    });
    assert.equal(savedProduct.product.stock, 1);

    const imageData = "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVQIW2NgYGAAAAAEAAEnNCcKAAAAAElFTkSuQmCC";
    const imageUpload = `data:image/png;base64,${imageData}`;
    const photoProduct = { id: "integration-photo", name: "Test Pet Toy", category: "Pet Toy", price: "10.00",
        stock: 6, active: true, collection: "pet-toys", badge: "New" };
    const adminProductsPath = "/store/admin/products";
    const photoPath = `${adminProductsPath}/${photoProduct.id}`;
    await request(adminProductsPath, 403, { method: "POST", cookie: customer, body: { ...photoProduct, imageUpload } });
    await request(adminProductsPath, 400, { method: "POST", cookie: admin, body: { ...photoProduct, imageUpload: "data:image/png;base64,aGVsbG8=" } });
    const { data: createdPhoto } = await request(adminProductsPath, 201, {
        method: "POST", cookie: admin, body: { ...photoProduct, imageUpload, galleryImages: [imageUpload, "/toy-rope.svg"] },
    });
    const imagePath = createdPhoto.product.image;
    const [galleryPath, externalGalleryPath] = createdPhoto.product.galleryImages;
    assert.equal(createdPhoto.product.collection, "pet-toys");
    assert.equal(createdPhoto.product.badge, "New");
    assert.equal(createdPhoto.product.imageData, undefined);
    assert.equal(createdPhoto.product.galleryUploads, undefined);
    assert.equal(externalGalleryPath, "/toy-rope.svg");
    const imageResponse = await fetch(origin + imagePath);
    assert.equal(imageResponse.status, 200);
    assert.equal(imageResponse.headers.get("content-type"), "image/png");
    assert.deepEqual(Buffer.from(await imageResponse.arrayBuffer()), Buffer.from(imageData, "base64"));
    const galleryResponse = await fetch(origin + galleryPath);
    assert.equal(galleryResponse.status, 200);
    assert.equal(galleryResponse.headers.get("content-type"), "image/png");
    assert.deepEqual(Buffer.from(await galleryResponse.arrayBuffer()), Buffer.from(imageData, "base64"));
    await request(adminProductsPath, 400, {
        method: "POST", cookie: admin, body: { ...photoProduct, id: "foreign-photo", galleryImages: [galleryPath] },
    });
    const changes = (cookie, body) => ({ method: "PATCH", cookie, body });
    await request(photoPath, 403, changes(customer, { stock: 2, updatedAt: createdPhoto.product.updatedAt }));
    const { data: restocked } = await request(photoPath, 200, changes(admin, { stock: 2, updatedAt: createdPhoto.product.updatedAt }));
    assert.equal(restocked.product.stock, 2);
    await request(photoPath, 409, changes(admin, { active: false, updatedAt: createdPhoto.product.updatedAt }));
    const { data: editedPhoto } = await request(photoPath, 200, { method: "PUT", cookie: admin,
        body: { ...restocked.product, name: "Edited Pet Toy" } });
    assert.equal((await fetch(origin + editedPhoto.product.image)).status, 200);
    assert.deepEqual(editedPhoto.product.galleryImages, [galleryPath, "/toy-rope.svg"]);
    const { data: removed } = await request(photoPath, 200, changes(admin, { active: false, updatedAt: editedPhoto.product.updatedAt }));
    assert.equal((await request("/store/products", 200)).data.products.some(({ id }) => id === photoProduct.id), false);
    assert.equal((await fetch(origin + imagePath)).status, 200);
    await request(photoPath, 200, changes(admin, { active: true, updatedAt: removed.product.updatedAt }));
    const restored = (await request("/store/products", 200)).data.products.find(({ id }) => id === photoProduct.id);
    assert.equal(restored.stock, 2);
    assert.equal(restored.image, imagePath);
    assert.deepEqual(restored.galleryImages, [galleryPath, "/toy-rope.svg"]);
    const latest = (await request(adminProductsPath, 200, { cookie: admin })).data.products.find(({ id }) => id === photoProduct.id);
    await request(photoPath, 200, { method: "PUT", cookie: admin, body: { ...latest, galleryImages: [] } });
    assert.equal((await fetch(origin + galleryPath)).status, 404);
    assert.equal((await fetch(origin + imagePath)).status, 200);

    await request("/store/admin/coupons", 403, { cookie: customer });
    const adminCoupon = { code: "store20", percent: 20, active: true };
    const coupon = await request("/store/admin/coupons", 201, { method: "POST", cookie: admin, body: adminCoupon });
    assert.equal(coupon.data.coupon.code, "STORE20");
    const couponQuote = () => ({ method: "POST", body: { items: [{ productId: sku, quantity: 1 }], couponCode: "store20" } });
    assert.equal((await request("/store/quote", 200, couponQuote())).data.discount, 4.7);
    await request("/store/admin/coupons/store20", 200, { method: "PUT", cookie: admin, body: { ...adminCoupon, active: false } });
    await request("/store/quote", 400, couponQuote());
    await request("/store/admin/coupons/store20", 200, { method: "PUT", cookie: admin, body: { ...adminCoupon, expiresAt: new Date(0).toISOString() } });
    await request("/store/quote", 400, couponQuote());

    const items = [{ productId: sku, quantity: 1 }];
    const shippingAddress = { firstName: "Test", lastName: "Customer", country: "India", address1: "1 Test Street",
        city: "Delhi", state: "Delhi", postalCode: "110001", phone: "9999999999", email: customerEmail };
    const { data: quote } = await request("/store/quote", 200, { method: "POST", body: { items, couponCode: "pet10" } });
    assert.equal(quote.subtotal, 23.48);
    assert.equal(quote.discount, 2.35);
    assert.equal(quote.total, 28.13);
    const orderInput = {
        items, couponCode: "PET10", requestId: randomUUID(), expectedTotal: quote.total,
        paymentMethod: "cash-on-delivery", billingAddress: shippingAddress, shippingAddress, notes: "Leave at the front desk.",
    };

    await request("/user/orders", 409, { method: "POST", cookie: customer, body: { ...orderInput, expectedTotal: 20 } });
    const competingOrders = [orderInput, { ...orderInput, requestId: randomUUID() }];
    const race = await Promise.all(competingOrders.map((body) => (
        fetch(origin + "/user/orders", {
            method: "POST", headers: { "Content-Type": "application/json", Cookie: customer }, body: JSON.stringify(body),
        })
    )));
    assert.deepEqual(race.map((response) => response.status).sort(), [201, 409]);
    const winner = race.findIndex((response) => response.status === 201);
    const { order } = await race[winner].json();
    const { data: retry } = await request("/user/orders", 200, { method: "POST", cookie: customer, body: competingOrders[winner] });
    assert.equal(retry.order.id, order.id);
    await inbox.waitFor(customerEmail, new RegExp(`We received your order ${order.id}`));
    await inbox.waitFor(customerEmail, new RegExp(`petcare-invoice-${order.id}\\.html`));
    await inbox.waitFor(customerEmail, /<h1[^>]*>Order confirmed<\/h1>/);
    await inbox.waitFor(customerEmail, /<h1[^>]*>PetCare invoice<\/h1>/);

    const { data: account } = await request("/user/account", 200, { cookie: customer });
    assert.equal(account.orders.length, 1);
    assert.equal(account.orders[0].shippingAddress.postalCode, "110001");
    assert.equal(account.orders[0].notes, orderInput.notes);
    assert.equal(account.addresses.billing.city, "Delhi");
    await request(`/user/orders/${order.id}/track`, 404, { cookie: ordinary });
    await request(`/user/orders/${order.id}/cancel`, 200, { method: "PATCH", cookie: customer });
    await request(`/user/orders/${order.id}/cancel`, 200, { method: "PATCH", cookie: customer });
    assert.equal((await request("/store/products", 200)).data.products.find((product) => product.id === sku).stock, 1);

    const fulfillment = await request("/user/orders", 201, { method: "POST", cookie: customer, body: { ...orderInput, requestId: randomUUID() } });
    const id = fulfillment.data.order.id;
    await request(`/store/admin/orders/${id}`, 409, { method: "PATCH", cookie: admin, body: { status: "Delivered" } });
    await request(`/store/admin/orders/${id}`, 200, { method: "PATCH", cookie: admin, body: { status: "Shipped" } });
    await request(`/store/admin/orders/${id}`, 200, { method: "PATCH", cookie: admin, body: { status: "Shipped" } });
    const shipment = new RegExp(`Your order ${id} has shipped`);
    await inbox.waitFor(customerEmail, shipment);
    await inbox.waitFor(customerEmail, /<h1[^>]*>Your order has shipped<\/h1>/);
    assert.equal(inbox.messages.filter(({ raw }) => shipment.test(raw.replace(/=\n/g, ""))).length, 1);
    await request(`/user/orders/${id}/cancel`, 409, { method: "PATCH", cookie: customer });
    await request(`/store/admin/orders/${id}`, 200, { method: "PATCH", cookie: admin, body: { status: "Delivered" } });
    const { data: tracking } = await request(`/user/orders/${id}/track`, 200, { cookie: customer });
    assert.equal(tracking.order.status, "Delivered");
    assert.equal(tracking.order.paymentStatus, "Paid");

    await request("/user/cart", 401);
    assert.deepEqual((await request("/user/cart", 200, { cookie: customer })).data.cart.items, []);
    const cartProduct = catalog.products[0];
    const spareProduct = catalog.products[1];
    const change = (body, status = 200, cookie = customer) =>
        request("/user/cart", status, { method: "PATCH", cookie, body: { requestId: randomUUID(), ...body } });
    const add = { action: "add", requestId: randomUUID(), productId: cartProduct.id, quantity: 1 };
    const saved = await change(add);
    assert.equal((await change(add)).data.cart.version, saved.data.cart.version);
    assert.equal((await request("/user/cart", 200, { cookie: ordinary })).data.cart.items.length, 0);

    const merged = await change({
        action: "merge", items: [{ productId: cartProduct.id, quantity: 2 }, { productId: spareProduct.id, quantity: 1 }],
        couponCode: "pet10",
    });
    assert.equal(merged.data.cart.couponCode, "PET10");
    assert.equal(merged.data.cart.items[0].quantity, 2);
    assert.equal(merged.data.cart.items.length, 2);
    assert.equal((await request("/user/cart", 200, { cookie: await signIn(customerEmail) })).data.cart.version, merged.data.cart.version);

    const { data: changed } = await change({ action: "remove", productId: spareProduct.id });
    const savedQuote = await request("/store/quote", 200, {
        method: "POST",
        body: { items: [{ productId: cartProduct.id, quantity: 2 }], couponCode: "PET10" },
    });
    const savedInput = { ...orderInput, requestId: randomUUID(), expectedTotal: savedQuote.data.total };
    await request("/user/orders", 409, { method: "POST", cookie: customer, body: { ...savedInput, cartVersion: merged.data.cart.version } });
    assert.equal((await request("/user/cart", 200, { cookie: customer })).data.cart.items[0].quantity, 2);
    const savedCheckout = await request("/user/orders", 201, {
        method: "POST", cookie: customer, body: { ...savedInput, cartVersion: changed.cart.version },
    });
    assert.equal(savedCheckout.data.order.total, savedQuote.data.total);
    const cleared = (await request("/user/cart", 200, { cookie: customer })).data.cart;
    assert.deepEqual(cleared.items, []);
    assert.equal(cleared.couponCode, "");
    assert.equal(cleared.version, changed.cart.version + 1);
    await change({ action: "add", productId: spareProduct.id, quantity: 1 });
    const retryCheckout = await request("/user/orders", 200, {
        method: "POST", cookie: customer, body: { ...savedInput, cartVersion: changed.cart.version },
    });
    assert.equal(retryCheckout.data.order.id, savedCheckout.data.order.id);
    assert.equal((await request("/user/cart", 200, { cookie: customer })).data.cart.items[0].product.id, spareProduct.id);
    await request(`/store/admin/orders/${savedCheckout.data.order.id}`, 200, {
        method: "PATCH", cookie: admin, body: { status: "Cancelled" },
    });

    await request(`/store/products/${sku}/reviews`, 200, { method: "PUT", cookie: customer, body: { rating: 5, text: "My cat likes it." } });
    const { data: reviews } = await request(`/store/products/${sku}/reviews`, 200);
    assert.equal(reviews.reviews.length, 1);
    assert.equal(reviews.reviews[0].rating, 5);
    await request("/store/newsletter", 201, { method: "POST", body: { email: customerEmail } });

    const stripePort = await openPort();
    const webhookSecret = "whsec_petcare_integration_test_only";
    stripeApi = startNode([script("app.js")], temporary, {
        ...env, PORT: String(stripePort), STRIPE_SECRET_KEY: "sk_test_petcare_integration_test_only",
        STRIPE_WEBHOOK_SECRET: webhookSecret,
    });
    await stripeApi.waitFor(/PetCare API is ready/);
    const stripeCustomer = await User.findOne({ email: customerEmail });
    const stripeProduct = catalog.products[0];
    const stripeInput = {
        ...orderInput, items: [{ productId: stripeProduct.id, quantity: 1 }], couponCode: "",
        expectedTotal: (Math.round(Number(stripeProduct.price) * 100) + 700) / 100, paymentMethod: "stripe",
    };
    const { order: paid } = await createOrder(stripeCustomer, { ...stripeInput, requestId: randomUUID() }, true);
    const { order: abandoned } = await createOrder(stripeCustomer, { ...stripeInput, requestId: randomUUID() }, true);
    assert(!inbox.messages.some(({ raw }) => raw.includes(paid.id) || raw.includes(abandoned.id)));
    const stripe = new Stripe("sk_test_petcare_integration_test_only");

    const sendCheckoutEvent = async (order, type, paymentStatus, shouldSign = true) => {
        const payload = JSON.stringify({
            type,
            data: { object: {
                id: `cs_test_${order.id}`, client_reference_id: order.id, payment_status: paymentStatus,
                currency: "usd", amount_total: Math.round(order.total * 100),
            } },
        });
        const signature = stripe.webhooks.generateTestHeaderString({ payload, secret: shouldSign ? webhookSecret : "wrong-key" });
        const response = await fetch(`http://127.0.0.1:${stripePort}/store/webhooks/stripe`, {
            method: "POST", headers: { "Content-Type": "application/json", "Stripe-Signature": signature }, body: payload,
        });
        return response.status;
    };
    assert.equal(await sendCheckoutEvent(paid, "checkout.session.completed", "paid", false), 400);
    assert.equal(await sendCheckoutEvent(paid, "checkout.session.completed", "paid"), 200);
    assert.equal(await sendCheckoutEvent(paid, "checkout.session.completed", "paid"), 200);
    assert.equal(await sendCheckoutEvent(abandoned, "checkout.session.expired", "unpaid"), 200);
    assert.equal(await sendCheckoutEvent(abandoned, "checkout.session.expired", "unpaid"), 200);
    assert.equal((await request(`/user/orders/${paid.id}/track`, 200, { cookie: customer })).data.order.paymentStatus, "Paid");
    assert.equal((await request(`/user/orders/${abandoned.id}/track`, 200, { cookie: customer })).data.order.status, "Cancelled");
    assert.equal((await request("/store/products", 200)).data.products.find((product) => product.id === stripeProduct.id).stock, stripeProduct.stock - 1);

    await inbox.waitFor(customerEmail, new RegExp(`We received your order ${paid.id}`));
    await inbox.waitFor(customerEmail, new RegExp(`petcare-invoice-${paid.id}\\.html`));
    assert(!inbox.messages.some(({ raw }) => raw.includes(abandoned.id)));

    await request("/user/password-reset/request", 202, { method: "POST", body: { email: customerEmail } });
    const [, token] = await inbox.waitFor(customerEmail, /#token=(?:3D)?([a-f0-9]{64})/);
    await inbox.waitFor(customerEmail, /<h1[^>]*>Reset your password<\/h1>/);
    const reset = { token, password: "ChangedPassword123!" };
    await request("/user/password-reset/complete", 200, { method: "POST", body: reset });
    await request("/user/password-reset/complete", 400, { method: "POST", body: reset });
    await request("/user/me", 401, { cookie: customer });
    assert(await signIn(customerEmail, reset.password));
});
