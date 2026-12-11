import nodemailer from "nodemailer";
import { renderEmail, renderInvoice } from "./templates.js";

export const frontendUrl = (path) => new URL(path, process.env.FRONTEND_URL || "http://localhost:5173");

const localPreview = () =>
    (process.env.EMAIL_MODE === "console" || process.env.RESET_EMAIL_MODE === "console") &&
    process.env.NODE_ENV !== "production" &&
    ["localhost", "127.0.0.1", "[::1]"].includes(frontendUrl("/").hostname);

const hasSmtp = () => Boolean(process.env.SMTP_URL && process.env.SMTP_FROM);
export const emailDeliveryMode = () => hasSmtp() ? "smtp" : localPreview() ? "local-preview" : null;
export const emailAvailable = () => Boolean(emailDeliveryMode());

let smtpTransport;
let previewTransport;

export const createSmtpTransport = (url) => nodemailer.createTransport({
    url,
    connectionTimeout: 8000,
    greetingTimeout: 8000,
    socketTimeout: 10000,
    requireTLS: process.env.NODE_ENV === "production",
});

export const sendEmail = async ({ to, template, ...message }) => {
    const delivery = emailDeliveryMode();
    const transport = delivery === "smtp"
        ? smtpTransport ??= createSmtpTransport(process.env.SMTP_URL)
        : delivery === "local-preview"
            ? previewTransport ??= nodemailer.createTransport({ jsonTransport: true })
            : null;
    if (!transport) throw new Error("PetCare email transport is unavailable.");

    if (template) message.html = await renderEmail(template);
    if (template?.kind === "invoice") {
        message.attachments = [{
            filename: `petcare-invoice-${template.order.id}.html`,
            contentType: "text/html; charset=utf-8",
            content: await renderInvoice(template.order),
        }];
    }

    const result = await transport.sendMail({
        ...message,
        from: process.env.SMTP_FROM || "PetCare <no-reply@example.test>",
        to: { address: to },
        disableFileAccess: true,
        disableUrlAccess: true,
    });
    if (transport === previewTransport) {
        console.log(`PetCare local email to ${to}\n${message.subject}\n${message.text}`);
    }
    return result;
};
