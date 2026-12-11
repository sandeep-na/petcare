import { createHash } from "node:crypto";
import { Router, json } from "express";
import { publicProduct } from "./catalog.js";
import { StoreError } from "./order.service.js";
import { Product } from "./store.model.js";

const router = Router();
const readProductJson = json({ limit: "12mb" });
const MAX_IMAGE_BYTES = 2 * 1024 * 1024;
const MAX_GALLERY_IMAGES = 3;
const IMAGE_TYPES = {
    "image/jpeg": (data) => data.subarray(0, 3).equals(Buffer.from([0xff, 0xd8, 0xff])),
    "image/png": (data) => data.subarray(0, 8).equals(Buffer.from("89504e470d0a1a0a", "hex")),
    "image/webp": (data) => data.toString("ascii", 0, 4) === "RIFF" && data.toString("ascii", 8, 12) === "WEBP",
};
const SKU_PATTERN = /^[a-z0-9][a-z0-9-]{0,79}$/;
const managedImagePath = (id) => `/store/products/${encodeURIComponent(id)}/image`;
const galleryImagePath = (id, key) => `/store/products/${encodeURIComponent(id)}/images/${key}`;
const imageUrlPattern = /^(\/[^/\\\s]|https:\/\/[^\\\s])[^\\\s]*$/i;
const isGalleryImage = (path) => /^\/store\/products\/[^/]+\/images\//.test(path);
const validStock = (stock) => Number.isInteger(stock) && stock >= 0 && stock <= 1000000;
const adminProduct = (product) => ({ ...publicProduct(product), active: product.active, updatedAt: product.updatedAt });

const readProduct = (body) => {
    const { name, category, price, stock, brand = "", description = "", image = "", active, collection, badge } = body ?? {};
    const priceCents = Math.round(Number(price) * 100);
    if (typeof name !== "string" || !name.trim() || name.trim().length > 200 ||
        typeof category !== "string" || !category.trim() || category.trim().length > 80 ||
        !/^\d{1,5}(\.\d{1,2})?$/.test(String(price)) || !Number.isInteger(priceCents) ||
        priceCents < 1 || priceCents > 1000000 || !validStock(stock) || typeof active !== "boolean") {
        throw new StoreError(400, "Enter a valid name, category, price and stock quantity.");
    }

    const details = { name: name.trim(), category: category.trim(), priceCents, stock, active };
    const optional = [["brand", brand, 80], ["description", description, 2000], ["image", image, 500]];
    if (collection !== undefined) optional.push(["featuredCollection", collection, 80]);
    if (badge !== undefined) optional.push(["badge", badge, 20]);
    for (const [field, value, max] of optional) {
        if (typeof value !== "string" || value.trim().length > max) {
            throw new StoreError(400, `Invalid ${field}.`);
        }
        details[field] = value.trim();
    }
    if (details.image && (!imageUrlPattern.test(details.image) || isGalleryImage(details.image))) {
        throw new StoreError(400, "Use a local image path or an HTTPS image URL.");
    }
    return details;
};

const readImage = (upload) => {
    if (typeof upload !== "string" || upload.length > Math.ceil(MAX_IMAGE_BYTES / 3) * 4 + 32) {
        throw new StoreError(400, "Choose a JPG, PNG or WebP image up to 2 MB.");
    }
    const match = /^data:(image\/(?:jpeg|png|webp));base64,([a-zA-Z0-9+/]+={0,2})$/.exec(upload);
    const imageType = match?.[1];
    const imageData = match && Buffer.from(match[2], "base64");
    if (!imageData || imageData.length > MAX_IMAGE_BYTES || imageData.toString("base64") !== match[2] ||
        !IMAGE_TYPES[imageType](imageData)) {
        throw new StoreError(400, "Choose a JPG, PNG or WebP image up to 2 MB.");
    }
    const key = createHash("sha256").update(imageData).digest("hex").slice(0, 16);
    return { key, data: imageData, contentType: imageType };
};

const readCoverImage = (id, upload) => {
    const { key, data, contentType } = readImage(upload);
    return { image: `${managedImagePath(id)}?v=${key}`, imageData: data, imageType: contentType };
};

const isManagedImage = (path) => /^\/store\/products\/[^/]+\/image(?:\?|$)/.test(path);

const readGallery = async (filter, entries) => {
    if (entries === undefined) return {};
    if (!Array.isArray(entries) || entries.length > MAX_GALLERY_IMAGES || entries.some((entry) => typeof entry !== "string")) {
        throw new StoreError(400, "Choose up to three additional product images.");
    }

    const stored = new Map();
    if (filter.updatedAt && entries.some(isGalleryImage)) {
        const product = await Product.findOne(filter).select("id +galleryUploads");
        if (!product) throw new StoreError(409, "The product changed. Reopen it before editing.");
        for (const upload of product.galleryUploads) {
            stored.set(galleryImagePath(filter.id, upload.key), {
                key: upload.key, data: upload.data, contentType: upload.contentType,
            });
        }
    }

    const images = new Set();
    const uploads = new Map();
    for (const entry of entries) {
        const value = entry.trim();
        if (value.startsWith("data:")) {
            const upload = readImage(value);
            const url = galleryImagePath(filter.id, upload.key);
            images.add(url);
            uploads.set(url, upload);
        } else if (isGalleryImage(value)) {
            if (!stored.has(value)) throw new StoreError(400, "Choose an image belonging to this product.");
            images.add(value);
            uploads.set(value, stored.get(value));
        } else {
            if (value.length > 500 || !imageUrlPattern.test(value) || isManagedImage(value)) {
                throw new StoreError(400, "Use a local image path or an HTTPS image URL.");
            }
            images.add(value);
        }
    }
    return { galleryImages: [...images], galleryUploads: [...uploads.values()] };
};

const productVersion = ({ params, body }) => {
    const updatedAt = typeof body?.updatedAt === "string" ? new Date(body.updatedAt) : null;
    if (!updatedAt || !Number.isFinite(updatedAt.getTime())) {
        throw new StoreError(400, "Refresh the product before editing.");
    }
    return { id: params.id, updatedAt };
};

const updateProduct = async (filter, update) => {
    const product = await Product.findOneAndUpdate(filter, update, { new: true, runValidators: true }).lean();
    if (!product) throw new StoreError(409, "The product changed. Reopen it before editing.");
    return { product: adminProduct(product) };
};

const sendImage = (res, data, contentType) => {
    if (!data) throw new StoreError(404, "Product image not found.");
    return res.set({
        "Content-Type": contentType,
        "X-Content-Type-Options": "nosniff",
        "Cache-Control": "public, no-cache",
    }).send(data);
};

export const getProductImage = async (req, res) => {
    const product = await Product.findOne({ id: req.params.id }).select("image +imageData +imageType");
    return sendImage(res, product?.imageData, product?.imageType);
};

export const getGalleryImage = async (req, res) => {
    const { id, key } = req.params;
    const product = await Product.findOne({ id }, { galleryUploads: { $elemMatch: { key } } });
    const upload = product?.galleryUploads?.[0];
    return sendImage(res, upload?.data, upload?.contentType);
};

router.get("/", async (_req, res) => {
    const products = await Product.find().sort({ _id: 1 }).lean();
    return res.json({ products: products.map(adminProduct) });
});

router.post("/", readProductJson, async (req, res) => {
    const id = typeof req.body?.id === "string" ? req.body.id.trim().toLowerCase() : "";
    if (!SKU_PATTERN.test(id)) throw new StoreError(400, "Enter a unique SKU using letters, numbers or hyphens.");
    const details = readProduct(req.body);
    if (req.body.imageUpload != null) Object.assign(details, readCoverImage(id, req.body.imageUpload));
    else if (isManagedImage(details.image)) throw new StoreError(400, "Choose an image file to upload.");
    const gallery = await readGallery({ id }, req.body.galleryImages);
    const product = await Product.create({ id, ...details, ...gallery });
    return res.status(201).json({ product: adminProduct(product) });
});

router.put("/:id", readProductJson, async (req, res) => {
    const filter = productVersion(req);
    const details = readProduct(req.body);
    const update = { $set: details };

    if (req.body.imageUpload != null) Object.assign(details, readCoverImage(filter.id, req.body.imageUpload));
    else if (isManagedImage(details.image)) filter.image = details.image;
    else update.$unset = { imageData: "", imageType: "" };

    Object.assign(details, await readGallery(filter, req.body.galleryImages));
    return res.json(await updateProduct(filter, update));
});

router.patch("/:id", json({ limit: "64kb" }), async (req, res) => {
    const filter = productVersion(req);
    const { stock, active } = req.body;
    if (stock === undefined && active === undefined ||
        stock !== undefined && !validStock(stock) ||
        active !== undefined && typeof active !== "boolean") {
        throw new StoreError(400, "Enter a valid stock quantity or product visibility.");
    }

    const details = {};
    if (stock !== undefined) details.stock = stock;
    if (active !== undefined) details.active = active;
    return res.json(await updateProduct(filter, { $set: details }));
});

export default router;
