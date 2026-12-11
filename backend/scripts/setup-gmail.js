import { randomUUID } from "node:crypto";
import { mkdir, readFile, rename, rm, writeFile } from "node:fs/promises";
import { stdin, stdout } from "node:process";
import { createInterface } from "node:readline/promises";
import { Writable } from "node:stream";
import { createSmtpTransport } from "../src/modules/email/mailer.js";

const envFile = new URL("../.env.local", import.meta.url);

const promptForSender = async () => {
    if (!stdin.isTTY || !stdout.isTTY) throw new Error("Run npm run setup:gmail in an interactive terminal.");

    let hidden = false;
    const output = new Writable({
        write(chunk, encoding, callback) {
            if (hidden) callback();
            else stdout.write(chunk, encoding, callback);
        },
    });
    output.isTTY = true;
    const prompt = createInterface({ input: stdin, output, terminal: true });
    try {
        const email = (await prompt.question("Sender Gmail address: ")).trim().toLowerCase();
        if (!/^[a-z0-9.+_-]+@gmail\.com$/.test(email)) throw new Error("Enter a Gmail address.");

        stdout.write("Google App Password (hidden): ");
        hidden = true;
        const password = (await prompt.question("")).replace(/\s/g, "");
        stdout.write("\n");
        if (password.length !== 16) throw new Error("Enter the 16-character Google App Password.");
        return { email, password };
    } finally {
        prompt.close();
    }
};

const saveConfig = async (url, email) => {
    const existing = await readFile(envFile, "utf8").catch((error) => {
        if (error.code === "ENOENT") return "";
        throw error;
    });
    const retained = existing.split(/\r?\n/)
        .filter((line) => !/^\s*(?:export\s+)?SMTP_(?:URL|FROM)\s*=/.test(line))
        .join("\n").trimEnd();
    const settings = `SMTP_URL=${JSON.stringify(url)}\nSMTP_FROM=${JSON.stringify(`PetCare <${email}>`)}\n`;
    const privateDirectory = new URL("../.local-data/", import.meta.url);
    await mkdir(privateDirectory, { recursive: true, mode: 0o700 });
    const temporary = new URL(`smtp.${randomUUID()}.tmp`, privateDirectory);
    try {
        await writeFile(temporary, retained ? `${retained}\n\n${settings}` : settings, { mode: 0o600, flag: "wx" });
        await rename(temporary, envFile);
    } finally {
        await rm(temporary, { force: true });
    }
};

try {
    const { email, password } = await promptForSender();
    const url = new URL("smtps://smtp.gmail.com:465");
    url.username = email;
    url.password = password;
    try {
        await createSmtpTransport(url.href).verify();
    } catch (error) {
        const reason = /^[A-Z][A-Z_]+$/.test(error.code ?? "") ? error.code : "SMTP";
        throw new Error(`Gmail SMTP verification failed (${reason}). Check the sender and App Password.`);
    }
    await saveConfig(url.href, email);
    console.log("Gmail SMTP verified and saved in backend/.env.local. Restart the backend to activate email delivery.");
} catch (error) {
    console.error(error.message);
    process.exitCode = 1;
}
