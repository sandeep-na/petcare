import { readFile } from "node:fs/promises";
import { Coupon, Product } from "./store.model.js";

export const ensureCatalog = async () => {
    await Product.init();
    const seed = JSON.parse(await readFile(new URL("./catalog.seed.json", import.meta.url), "utf8"));
    const now = new Date();
    await Product.bulkWrite(seed.flatMap((product) => [
        {
            updateOne: {
                filter: { id: product.id },
                update: { $setOnInsert: { ...product, createdAt: now, updatedAt: now } },
                upsert: true,
                timestamps: false,
            },
        },
        {
            updateOne: {
                filter: { id: product.id, featuredCollection: { $exists: false } },
                update: { $set: { featuredCollection: product.featuredCollection } },
                timestamps: false,
            },
        },
        ...["image", "galleryImages"].filter((field) => product[field]).map((field) => ({
            updateOne: {
                filter: { id: product.id, name: product.name, [field]: { $exists: false } },
                update: { $set: { [field]: product[field] } },
                timestamps: false,
            },
        })),
    ]), { ordered: false });
};

export const ensureCoupons = async () => {
    await Coupon.init();
    await Coupon.updateOne(
        { code: "PET10" },
        { $setOnInsert: { percent: 10, active: true, expiresAt: null, createdAt: new Date(), updatedAt: new Date() } },
        { upsert: true, timestamps: false },
    );
};

export const publicProduct = ({ id, priceCents, stock, name, category, brand, description, image, galleryImages, visual, package: packageIcon, badge, featuredCollection, rating }) => ({
    id, name, category, brand, description, image, galleryImages, visual, package: packageIcon, badge, collection: featuredCollection, rating, stock,
    price: (priceCents / 100).toFixed(2),
});
