#!/usr/bin/env tsx
/**
 * Veyora Media Hygiene Migration: Base64 -> Cloudinary
 *
 * Usage:
 *   Dry-run (default): npx tsx scripts/migrate-base64-to-cloudinary.ts
 *   Execute writes:    npx tsx scripts/migrate-base64-to-cloudinary.ts --execute
 *   Custom batch size: npx tsx scripts/migrate-base64-to-cloudinary.ts --execute --batch-size=20
 */
import fs from "node:fs";
import path from "node:path";
import mongoose from "mongoose";
import { v2 as cloudinary } from "cloudinary";
import dotenv from "dotenv";

dotenv.config({ path: path.resolve(__dirname, "../apps/api/.env") });

const EXECUTE = process.argv.includes("--execute");
const BATCH_SIZE_ARG = process.argv.find((a) => a.startsWith("--batch-size="));
const BATCH_SIZE = Math.max(1, Math.min(100, Number(BATCH_SIZE_ARG?.split("=")[1] || 20)));
const CHECKPOINT_DIR = path.resolve(__dirname, "../.migration-checkpoints");
const CHECKPOINT_FILE = path.join(CHECKPOINT_DIR, "base64-to-cloudinary.json");
const BASE64_REGEX = /^data:image\/([a-zA-Z0-9+.-]+);base64,/i;
const UPLOAD_TIMEOUT_MS = 20_000;
const MAX_RETRIES = 3;

interface CheckpointState {
  completedCollections: string[];
  lastProcessedIds: Record<string, string>;
  failures: Array<{ collection: string; id: string; error: string }>;
  migratedAssets: number;
}

function loadCheckpoint(): CheckpointState {
  try {
    if (fs.existsSync(CHECKPOINT_FILE)) {
      return JSON.parse(fs.readFileSync(CHECKPOINT_FILE, "utf-8")) as CheckpointState;
    }
  } catch {
    // Fallback to fresh checkpoint
  }
  return {
    completedCollections: [],
    lastProcessedIds: {},
    failures: [],
    migratedAssets: 0,
  };
}

function saveCheckpoint(state: CheckpointState): void {
  if (!EXECUTE) return;
  fs.mkdirSync(CHECKPOINT_DIR, { recursive: true });
  fs.writeFileSync(CHECKPOINT_FILE, JSON.stringify(state, null, 2), "utf-8");
}

function isBase64Image(val: unknown): val is string {
  return typeof val === "string" && BASE64_REGEX.test(val.trim());
}

async function uploadWithRetry(dataUri: string, folder: string, publicId: string): Promise<string> {
  let lastError: unknown;

  for (let attempt = 1; attempt <= MAX_RETRIES; attempt++) {
    try {
      const result = await cloudinary.uploader.upload(dataUri, {
        folder,
        public_id: publicId,
        overwrite: true,
        resource_type: "image",
        timeout: UPLOAD_TIMEOUT_MS,
      });

      if (!result?.secure_url || !result.secure_url.startsWith("https://")) {
        throw new Error("Cloudinary did not return a valid HTTPS secure_url");
      }
      return result.secure_url;
    } catch (err) {
      lastError = err;
      if (attempt < MAX_RETRIES) {
        const delayMs = 500 * Math.pow(2, attempt - 1);
        await new Promise((r) => setTimeout(r, delayMs));
      }
    }
  }

  throw lastError instanceof Error ? lastError : new Error(String(lastError));
}

async function migrateCollection(
  collectionName: string,
  state: CheckpointState,
  transformDoc: (doc: Record<string, unknown>) => Promise<Record<string, unknown> | null>
): Promise<{ scanned: number; updated: number; assets: number }> {
  if (state.completedCollections.includes(collectionName)) {
    console.log(`[SKIP] ${collectionName} already completed in checkpoint.`);
    return { scanned: 0, updated: 0, assets: 0 };
  }

  const db = mongoose.connection.db!;
  const col = db.collection(collectionName);
  const lastId = state.lastProcessedIds[collectionName];
  const query =
    lastId && mongoose.Types.ObjectId.isValid(lastId)
      ? { _id: { $gt: new mongoose.Types.ObjectId(lastId) } }
      : {};

  const cursor = col.find(query).sort({ _id: 1 }).batchSize(BATCH_SIZE);
  let scanned = 0;
  let updated = 0;
  let assets = 0;

  while (await cursor.hasNext()) {
    const doc = (await cursor.next()) as Record<string, unknown> | null;
    if (!doc) break;
    scanned++;
    const docId = String(doc._id);

    try {
      const patch = await transformDoc(doc);
      if (patch) {
        assets += Number(patch.__assetCount || 0);
        delete patch.__assetCount;

        if (EXECUTE) {
          await col.updateOne({ _id: doc._id }, { $set: patch });
          state.migratedAssets += assets;
          state.lastProcessedIds[collectionName] = docId;
          saveCheckpoint(state);
        }
        updated++;
      }
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      console.error(`[ERROR] ${collectionName}/${docId}: ${message}`);
      state.failures.push({ collection: collectionName, id: docId, error: message });
      saveCheckpoint(state);
    }
  }

  if (EXECUTE) {
    state.completedCollections.push(collectionName);
    saveCheckpoint(state);
  }

  return { scanned, updated, assets };
}

async function resolveFieldUrl(
  value: unknown,
  folder: string,
  publicId: string
): Promise<{ url: string; changed: boolean }> {
  if (!isBase64Image(value)) {
    return { url: typeof value === "string" ? value : "", changed: false };
  }
  if (!EXECUTE) {
    return {
      url: `[DRY-RUN: https://res.cloudinary.com/.../${folder}/${publicId}]`,
      changed: true,
    };
  }
  const uploaded = await uploadWithRetry(value.trim(), folder, publicId);
  return { url: uploaded, changed: true };
}

async function main(): Promise<void> {
  const mongoUri = process.env.MONGODB_URI;
  if (!mongoUri) {
    throw new Error("MONGODB_URI is required.");
  }

  if (EXECUTE) {
    const cloudName = process.env.CLOUDINARY_CLOUD_NAME;
    const apiKey = process.env.CLOUDINARY_API_KEY;
    const apiSecret = process.env.CLOUDINARY_API_SECRET;
    if (!cloudName || !apiKey || !apiSecret) {
      throw new Error(
        "CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, and CLOUDINARY_API_SECRET are required for --execute."
      );
    }
    cloudinary.config({
      cloud_name: cloudName,
      api_key: apiKey,
      api_secret: apiSecret,
      secure: true,
    });
  }

  console.log(`=== Veyora Base64 -> Cloudinary Migration (${EXECUTE ? "EXECUTE" : "DRY-RUN"}) ===`);
  await mongoose.connect(mongoUri, { maxPoolSize: 5, serverSelectionTimeoutMS: 5000 });

  const state = loadCheckpoint();
  const baseFolder = process.env.CLOUDINARY_UPLOAD_FOLDER || "veyora";

  const productStats = await migrateCollection("products", state, async (doc) => {
    const id = String(doc._id);
    let changedCount = 0;

    const images = Array.isArray(doc.images) ? [...doc.images] : [];
    for (let i = 0; i < images.length; i++) {
      const img = images[i] as Record<string, unknown>;
      const res = await resolveFieldUrl(
        img?.url,
        `${baseFolder}/migrated/products`,
        `${id}-img-${i}`
      );
      if (res.changed) {
        images[i] = { ...img, url: res.url };
        changedCount++;
      }
    }

    const variants = Array.isArray(doc.variants) ? [...doc.variants] : [];
    for (let i = 0; i < variants.length; i++) {
      const v = variants[i] as Record<string, unknown>;
      const res = await resolveFieldUrl(
        v?.image,
        `${baseFolder}/migrated/variants`,
        `${id}-var-${i}`
      );
      if (res.changed) {
        variants[i] = { ...v, image: res.url };
        changedCount++;
      }
    }

    if (changedCount === 0) return null;
    return { images, variants, __assetCount: changedCount };
  });

  const singleImageCollections: Array<{ col: string; field: string; folder: string }> = [
    { col: "categories", field: "image", folder: `${baseFolder}/migrated/categories` },
    { col: "brands", field: "logo", folder: `${baseFolder}/migrated/brands` },
    { col: "collections", field: "image", folder: `${baseFolder}/migrated/collections` },
  ];

  const singleStats: Record<string, { scanned: number; updated: number; assets: number }> = {};
  for (const cfg of singleImageCollections) {
    singleStats[cfg.col] = await migrateCollection(cfg.col, state, async (doc) => {
      const id = String(doc._id);
      const res = await resolveFieldUrl(doc[cfg.field], cfg.folder, id);
      if (!res.changed) return null;
      return { [cfg.field]: res.url, __assetCount: 1 };
    });
  }

  const dualImageCollections: Array<{ col: string; folder: string }> = [
    { col: "heroslides", folder: `${baseFolder}/migrated/hero-slides` },
    { col: "promotionalbanners", folder: `${baseFolder}/migrated/banners` },
  ];

  for (const cfg of dualImageCollections) {
    singleStats[cfg.col] = await migrateCollection(cfg.col, state, async (doc) => {
      const id = String(doc._id);
      let count = 0;
      const patch: Record<string, unknown> = {};
      const desktop = await resolveFieldUrl(doc.desktopImage, cfg.folder, `${id}-desktop`);
      if (desktop.changed) {
        patch.desktopImage = desktop.url;
        count++;
      }
      const mobile = await resolveFieldUrl(doc.mobileImage, cfg.folder, `${id}-mobile`);
      if (mobile.changed) {
        patch.mobileImage = mobile.url;
        count++;
      }
      if (count === 0) return null;
      return { ...patch, __assetCount: count };
    });
  }

  console.log(
    "Migration Summary:",
    JSON.stringify(
      { execute: EXECUTE, products: productStats, ...singleStats, failures: state.failures.length },
      null,
      2
    )
  );
  await mongoose.disconnect();
}

main().catch(async (err) => {
  console.error("Migration fatal error:", err);
  await mongoose.disconnect().catch(() => undefined);
  process.exit(1);
});
