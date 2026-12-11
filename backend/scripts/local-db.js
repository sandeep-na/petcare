import { spawn } from "node:child_process";
import { mkdir } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { setTimeout as delay } from "node:timers/promises";
import mongoose from "mongoose";

const port = Number(process.env.PETCARE_MONGO_PORT ?? 27018);
const dbPath = process.env.PETCARE_DB_PATH ?? fileURLToPath(new URL("../.local-data/mongodb", import.meta.url));
const memberHost = `127.0.0.1:${port}`;
const replicaSet = "petcare";
await mkdir(dbPath, { recursive: true });
const child = spawn("mongod", ["--dbpath", dbPath, "--port", String(port), "--bind_ip", "127.0.0.1", "--replSet", replicaSet], {
    stdio: ["ignore", "ignore", "inherit"],
});
let failed;
child.once("error", (error) => { failed = error; });
const stopped = new Promise((resolve) => child.once("close", resolve));
for (const signal of ["SIGINT", "SIGTERM"]) process.on(signal, () => child.kill("SIGTERM"));

try {
    const uri = `mongodb://${memberHost}/admin?directConnection=true`;
    let ready = false;
    for (let attempts = 0; attempts < 50; attempts++) {
        if (failed) throw failed;
        if (child.exitCode !== null) throw new Error(`mongod exited with code ${child.exitCode}. Check whether port ${port} is in use.`);
        let client;
        try {
            client = new mongoose.mongo.MongoClient(uri, { serverSelectionTimeoutMS: 500 });
            await client.connect();
            const admin = client.db("admin");
            const hello = await admin.command({ hello: 1 });
            if (hello.isWritablePrimary && hello.setName === replicaSet) {
                ready = true;
                break;
            }
            if (hello.isreplicaset && !hello.setName) {
                await admin.command({ replSetInitiate: { _id: replicaSet, members: [{ _id: 0, host: memberHost }] } }).catch((error) => {
                    if (error.code !== 23) throw error;
                });
            }
        } catch (error) {
            if (error.name !== "MongoServerSelectionError") throw error;
        } finally {
            await client?.close();
        }
        await delay(300);
    }
    if (!ready) throw new Error("The local MongoDB replica set did not become ready.");
    console.log(`PetCare MongoDB is ready at mongodb://${memberHost}/petcare?replicaSet=${replicaSet}`);
    process.exitCode = (await stopped) ?? 0;
} catch (error) {
    console.error(error.message);
    child.kill("SIGTERM");
    await stopped;
    process.exitCode = 1;
}
