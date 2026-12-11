import { createElement as h } from "react";
import { Body, Button, Container, Head, Heading, Html, Preview, Section, Text, render } from "react-email";

const palette = {
    ink: "#17263c",
    muted: "#4c5d72",
    blue: "#075ab3",
    gold: "#ffad12",
    line: "#e0e7ef",
    page: "#f2f5f9",
    tint: "#edf5ff",
    white: "#ffffff",
};

const styles = {
    body: {
        margin: 0, padding: 0, fontFamily: "Arial, Helvetica, sans-serif",
        backgroundColor: palette.page, color: palette.ink,
    },
    page: { maxWidth: "560px", width: "100%", margin: "0 auto" },
    frame: { padding: "26px 14px" },
    card: { backgroundColor: palette.white, border: `1px solid ${palette.line}`, borderTop: `4px solid ${palette.gold}`, borderRadius: "10px" },
    content: { padding: "24px" },
    brand: { margin: "0 0 22px", fontSize: "20px", lineHeight: "26px", fontWeight: 700 },
    brandAccent: { color: palette.blue },
    heading: { margin: "0 0 14px", fontSize: "27px", lineHeight: "34px", color: palette.ink },
    text: { margin: "0 0 14px", fontSize: "15px", lineHeight: "23px", color: palette.muted },
    note: { margin: "14px 0 0", fontSize: "13px", lineHeight: "20px", color: palette.muted },
    button: {
        display: "inline-block", marginTop: "4px", padding: "13px 19px",
        backgroundColor: palette.blue, borderRadius: "6px", color: palette.white,
        fontSize: "15px", fontWeight: 700, textDecoration: "none",
    },
    code: {
        margin: "16px 0", padding: "16px 12px", backgroundColor: palette.tint,
        borderRadius: "6px", color: palette.ink, textAlign: "center",
        fontFamily: "Consolas, Monaco, monospace", fontWeight: 700, fontSize: "31px", lineHeight: "38px", letterSpacing: "6px",
    },
    reference: {
        margin: "0 0 16px", padding: "10px 12px", fontSize: "13px", lineHeight: "20px",
        borderRadius: "6px", backgroundColor: palette.tint, color: palette.ink, overflowWrap: "anywhere",
    },
    table: { width: "100%", borderCollapse: "collapse", fontSize: "14px", lineHeight: "20px", color: palette.ink },
    cell: { padding: "9px 0", borderBottom: `1px solid ${palette.line}`, verticalAlign: "top" },
    amount: { textAlign: "right", whiteSpace: "nowrap", paddingLeft: "12px" },
    total: { fontWeight: 700, fontSize: "16px", paddingTop: "12px" },
};

function EmailLayout({ title, preview, children }) {
    return h(Html, { lang: "en" },
        h(Head, null, h("title", null, title)),
        preview ? h(Preview, null, preview) : null,
        h(Body, { style: styles.body },
            h(Container, { style: styles.page },
                h(Section, { style: styles.frame },
                    h(Section, { style: styles.card },
                        h(Section, { style: styles.content },
                            h(Text, { style: styles.brand }, "Pet", h("span", { style: styles.brandAccent }, "Care")),
                            h(Heading, { as: "h1", style: styles.heading }, title),
                            children,
                        ),
                    ),
                ),
            ),
        ),
    );
}

function VerificationEmail({ code }) {
    return h(EmailLayout, { title: "Verify your email", preview: "Use your PetCare verification code to finish signing up." },
        h(Text, { style: styles.text }, "Enter this code on the signup page to finish creating your PetCare account."),
        h(Text, { style: styles.code }, code),
        h(Text, { style: styles.note }, "The code expires in 10 minutes. If you did not request it, you can ignore this email."),
    );
}

function PasswordResetEmail({ href }) {
    return h(EmailLayout, { title: "Reset your password", preview: "Your PetCare password reset link expires in 30 minutes." },
        h(Text, { style: styles.text }, "Use the button below to choose a new password for your PetCare account."),
        h(Button, { href, style: styles.button }, "Reset password"),
        h(Text, { style: styles.note }, "The link expires in 30 minutes. If you did not request a reset, you can ignore this email."),
    );
}

function WelcomeEmail({ title = "Welcome to PetCare", name, href }) {
    return h(EmailLayout, { title, preview: "Your PetCare account is ready." },
        h(Text, { style: styles.text }, `Hi ${name},`),
        h(Text, { style: styles.text }, "Your email is verified and your PetCare account is ready. You can now sign in with this email address."),
        h(Button, { href, style: styles.button }, "Browse the shop"),
    );
}

function OrderSummary({ order }) {
    return h("table", { style: styles.table, cellPadding: 0, cellSpacing: 0 },
        h("thead", null,
            h("tr", null,
                h("th", { scope: "col", style: { ...styles.cell, textAlign: "left" } }, "Item"),
                h("th", { scope: "col", style: { ...styles.cell, ...styles.amount } }, "Amount"),
            ),
        ),
        h("tbody", null, order.items.map(({ id, name, quantity, amount }) =>
            h("tr", { key: id },
                h("td", { style: styles.cell },
                    name,
                    h("div", { style: { color: palette.muted, fontSize: "13px" } }, `Qty ${quantity}`),
                ),
                h("td", { style: { ...styles.cell, ...styles.amount } }, amount),
            ),
        )),
        h("tfoot", null, order.totals.map(({ label, amount, isTotal }) => {
            const style = isTotal ? { ...styles.cell, ...styles.total } : styles.cell;
            return h("tr", { key: label },
                h("th", { scope: "row", style: { ...style, textAlign: "left" } }, label),
                h("td", { style: { ...style, ...styles.amount } }, amount),
            );
        })),
    );
}

function OrderConfirmationEmail({ name, order, href }) {
    return h(EmailLayout, { title: "Order confirmed", preview: "We received your PetCare order." },
        h(Text, { style: styles.text }, `Hi ${name}, your PetCare order is confirmed.`),
        h(Text, { style: styles.reference }, `Order ${order.id}`),
        h(OrderSummary, { order }),
        h(Text, { style: { ...styles.note, marginBottom: "14px" } }, order.payment),
        h(Button, { href, style: styles.button }, "Track order"),
    );
}

function ShipmentEmail({ name, id, href }) {
    return h(EmailLayout, { title: "Your order has shipped", preview: "Your PetCare order is on its way." },
        h(Text, { style: styles.text }, `Hi ${name}, your PetCare order is on its way.`),
        h(Text, { style: styles.reference }, `Order ${id}`),
        h(Button, { href, style: styles.button }, "Track shipment"),
    );
}

function InvoiceEmail({ order, printable = false }) {
    return h(EmailLayout, { title: "PetCare invoice", preview: printable ? undefined : "Your itemized invoice is attached." },
        printable ? null : h(Text, { style: styles.text }, "Your itemized invoice is attached for your records."),
        h(Text, { style: styles.reference }, `Order ${order.id}`, h("br"), `Issued ${order.date}`),
        h(Text, { style: styles.text }, `Bill to ${order.customerName}`),
        h(OrderSummary, { order }),
        h(Text, { style: styles.note }, order.payment),
    );
}

const templates = {
    verification: VerificationEmail,
    reset: PasswordResetEmail,
    welcome: WelcomeEmail,
    confirmation: OrderConfirmationEmail,
    shipment: ShipmentEmail,
    invoice: InvoiceEmail,
};

export const renderEmail = ({ kind, ...props }) => render(h(templates[kind], props));
export const renderInvoice = (order) => render(h(InvoiceEmail, { order, printable: true }));
