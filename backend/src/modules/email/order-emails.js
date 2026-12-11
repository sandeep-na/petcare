import { frontendUrl } from "./mailer.js";
import { enqueueEmail } from "./outbox.js";

const formatAmount = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" });
const money = (amount) => formatAmount.format(amount);

const trackingUrl = (order) => {
    const url = frontendUrl("/track-order");
    url.searchParams.set("order", order.id);
    return url.toString();
};

const orderSummary = (order) => ({
    id: order.id,
    date: order.createdAt.toISOString().slice(0, 10),
    customerName: `${order.billingAddress.firstName} ${order.billingAddress.lastName}`,
    items: order.items.map(({ product, quantity }) => ({
        id: product.id,
        name: product.name,
        quantity,
        amount: money(Number(product.price) * quantity),
    })),
    totals: [
        { label: "Subtotal", amount: money(order.subtotal) },
        { label: "Shipping", amount: money(order.shipping) },
        { label: "Discount", amount: money(order.discount) },
        { label: "Total", amount: `${money(order.total)} USD`, isTotal: true },
    ],
    payment: order.paymentMethod === "cash-on-delivery"
        ? "Cash on Delivery — payment due on delivery."
        : "Online card payment received.",
});

const summaryText = (summary) => [
    ...summary.items.map(({ name, quantity, amount }) => `${quantity} × ${name} — ${amount}`),
    "",
    ...summary.totals.map(({ label, amount }) => `${label}: ${amount}`),
].join("\n");

export const enqueueOrderConfirmation = async (order, email, session) => {
    const name = order.billingAddress.firstName;
    const summary = orderSummary(order);
    const details = summaryText(summary);
    const href = trackingUrl(order);

    await enqueueEmail(`order-confirmed:${order.id}`, {
        to: email,
        subject: `PetCare order confirmed — ${order.id}`,
        text: `Hi ${name},\n\nWe received your order ${order.id}.\n\n${details}\n\n${summary.payment}\n\nTrack your order: ${href}`,
        template: { kind: "confirmation", name, order: summary, href },
    }, session);
    const invoice = [
        `Invoice: ${order.id}`,
        `Date: ${summary.date}`,
        `Bill to: ${summary.customerName}`,
        "",
        details,
        "",
        summary.payment,
    ].join("\n");
    await enqueueEmail(`order-invoice:${order.id}`, {
        to: email,
        subject: `PetCare invoice — ${order.id}`,
        text: `Your itemized invoice is attached.\n\n${invoice}`,
        template: { kind: "invoice", order: summary },
    }, session);
};

export const enqueueShipment = (order, email, session) => {
    const name = order.shippingAddress.firstName;
    const href = trackingUrl(order);
    return enqueueEmail(`order-shipped:${order.id}`, {
        to: email,
        subject: `Your PetCare order has shipped — ${order.id}`,
        text: `Hi ${name},\n\nYour order ${order.id} has shipped.\n\nTrack your order: ${href}`,
        template: { kind: "shipment", name, id: order.id, href },
    }, session);
};
