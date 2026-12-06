import fs from "fs";
import path from "path";
import crypto from "crypto";
import { fileURLToPath } from "url";
import mongoose from "mongoose";
import { isMongoConnected } from "../config/db.js";
import { User } from "../models/User.js";
import { Vendor } from "../models/Vendor.js";
import { WeddingPlan } from "../models/WeddingPlan.js";
import { PageContent } from "../models/PageContent.js";
import { DEFAULT_VENDORS, DEFAULT_PAGE_CONTENT, createStarterPlan } from "../data/defaultContent.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const LOCAL_DB_PATH = process.env.VERCEL
  ? "/tmp/subhvivah-local-db.json"
  : path.join(__dirname, "..", "data", "local-db.json");

let vendorsBootstrapped = false;

function readLocalDB() {
  if (fs.existsSync(LOCAL_DB_PATH)) {
    const raw = fs.readFileSync(LOCAL_DB_PATH, "utf8");
    const parsed = JSON.parse(raw);
    return {
      users: Array.isArray(parsed.users) ? parsed.users : [],
      vendors: Array.isArray(parsed.vendors) ? parsed.vendors : structuredClone(DEFAULT_VENDORS),
      plans: Array.isArray(parsed.plans) ? parsed.plans : [],
      content: parsed.content || structuredClone(DEFAULT_PAGE_CONTENT)
    };
  }
  const initial = {
    users: [],
    vendors: structuredClone(DEFAULT_VENDORS),
    plans: [],
    content: structuredClone(DEFAULT_PAGE_CONTENT)
  };
  writeLocalDB(initial);
  return initial;
}

function writeLocalDB(db) {
  fs.mkdirSync(path.dirname(LOCAL_DB_PATH), { recursive: true });
  const tmpPath = `${LOCAL_DB_PATH}.${process.pid}.${Date.now()}.tmp`;
  fs.writeFileSync(tmpPath, JSON.stringify(db, null, 2), "utf8");
  fs.renameSync(tmpPath, LOCAL_DB_PATH);
}

const genLocalId = () => crypto.randomBytes(12).toString("hex");

// -------------------- VENDORS --------------------
export async function listVendors(filters = {}) {
  const cat = typeof filters.cat === "string" && filters.cat.trim() ? filters.cat.trim() : "";
  const city = typeof filters.city === "string" && filters.city.trim() ? filters.city.trim() : "";
  const theme = typeof filters.theme === "string" && filters.theme.trim() ? filters.theme.trim() : "";

  if (isMongoConnected()) {
    if (!vendorsBootstrapped) {
      vendorsBootstrapped = true;
      const count = await Vendor.countDocuments();
      if (count === 0) {
        await Vendor.insertMany(DEFAULT_VENDORS, { ordered: false }).catch(() => {});
      }
    }
    const query = {};
    if (cat) query.cat = cat;
    if (city) query.city = city;
    if (theme) query.themes = theme;
    return Vendor.find(query).sort({ vendorId: 1 }).lean();
  }

  const db = readLocalDB();
  return db.vendors
    .filter((v) => {
      if (cat && v.cat !== cat) return false;
      if (city && v.city !== city) return false;
      if (theme && !(v.themes || []).includes(theme)) return false;
      return true;
    })
    .sort((a, b) => (a.vendorId || 0) - (b.vendorId || 0));
}

export async function createVendor(payload) {
  if (isMongoConnected()) {
    if (!vendorsBootstrapped) {
      vendorsBootstrapped = true;
      const count = await Vendor.countDocuments();
      if (count === 0) {
        await Vendor.insertMany(DEFAULT_VENDORS, { ordered: false }).catch(() => {});
      }
    }
    const last = await Vendor.findOne().sort({ vendorId: -1 }).lean();
    const nextVendorId = payload.vendorId ? Number(payload.vendorId) : (last?.vendorId || 0) + 1;
    const doc = await Vendor.create({ ...payload, vendorId: nextVendorId });
    return doc.toObject();
  }

  const db = readLocalDB();
  const maxId = db.vendors.reduce((m, x) => Math.max(m, Number(x.vendorId) || 0), 0);
  const nextVendorId = payload.vendorId ? Number(payload.vendorId) : maxId + 1;
  const item = {
    _id: genLocalId(),
    ...payload,
    vendorId: nextVendorId,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString()
  };
  db.vendors.push(item);
  writeLocalDB(db);
  return item;
}

export async function updateVendor(idParam, payload) {
  if (isMongoConnected()) {
    const isNumeric = /^\d+$/.test(idParam);
    if (!isNumeric && !mongoose.Types.ObjectId.isValid(idParam)) return null;
    const query = isNumeric ? { vendorId: Number(idParam) } : { _id: idParam };
    return Vendor.findOneAndUpdate(query, payload, { new: true, runValidators: true }).lean();
  }

  const db = readLocalDB();
  const idx = db.vendors.findIndex((v) =>
    /^\d+$/.test(idParam) ? Number(v.vendorId) === Number(idParam) : String(v._id) === String(idParam)
  );
  if (idx === -1) return null;
  db.vendors[idx] = { ...db.vendors[idx], ...payload, vendorId: db.vendors[idx].vendorId, updatedAt: new Date().toISOString() };
  writeLocalDB(db);
  return db.vendors[idx];
}

export async function deleteVendor(idParam) {
  if (isMongoConnected()) {
    const isNumeric = /^\d+$/.test(idParam);
    if (!isNumeric && !mongoose.Types.ObjectId.isValid(idParam)) return null;
    const query = isNumeric ? { vendorId: Number(idParam) } : { _id: idParam };
    return Vendor.findOneAndDelete(query).lean();
  }

  const db = readLocalDB();
  const idx = db.vendors.findIndex((v) =>
    /^\d+$/.test(idParam) ? Number(v.vendorId) === Number(idParam) : String(v._id) === String(idParam)
  );
  if (idx === -1) return null;
  const [removed] = db.vendors.splice(idx, 1);
  writeLocalDB(db);
  return removed;
}

// -------------------- PAGE CONTENT (CMS) --------------------
export async function getPageContent() {
  if (isMongoConnected()) {
    let content = await PageContent.findOne({ key: "main" }).lean();
    if (!content) {
      const created = await PageContent.create(DEFAULT_PAGE_CONTENT);
      content = created.toObject();
    }
    return content;
  }

  const db = readLocalDB();
  return db.content;
}

export async function savePageContent(mutator) {
  if (isMongoConnected()) {
    let content = await PageContent.findOne({ key: "main" });
    if (!content) content = await PageContent.create(DEFAULT_PAGE_CONTENT);
    mutator(content);
    content.markModified("hero");
    content.markModified("studioSpotlight");
    content.markModified("vipBanner");
    content.markModified("categories");
    content.markModified("stories");
    content.markModified("muhurats");
    content.markModified("popularPackages");
    await content.save();
    return content.toObject();
  }

  const db = readLocalDB();
  mutator(db.content);
  db.content.updatedAt = new Date().toISOString();
  writeLocalDB(db);
  return db.content;
}

// -------------------- USERS --------------------
export async function findUserByEmail(email) {
  if (isMongoConnected()) {
    return User.findOne({ email }).lean();
  }
  const db = readLocalDB();
  return db.users.find((u) => u.email === email) || null;
}

export async function findUserById(id) {
  if (isMongoConnected()) {
    if (!mongoose.Types.ObjectId.isValid(id)) return null;
    return User.findById(id).lean();
  }
  const db = readLocalDB();
  return db.users.find((u) => String(u._id) === String(id)) || null;
}

export async function listAllUsers() {
  if (isMongoConnected()) {
    return User.find().sort({ lastLoginAt: -1, createdAt: -1 }).lean();
  }
  const db = readLocalDB();
  return [...db.users].sort((a, b) => new Date(b.lastLoginAt || b.createdAt) - new Date(a.lastLoginAt || a.createdAt));
}

export async function createUser(userDoc) {
  if (isMongoConnected()) {
    const created = await User.create(userDoc);
    return created.toObject();
  }
  const db = readLocalDB();
  const now = new Date().toISOString();
  const item = { _id: genLocalId(), ...userDoc, createdAt: now, updatedAt: now };
  db.users.push(item);
  writeLocalDB(db);
  return item;
}

export async function updateUserById(id, patch) {
  if (isMongoConnected()) {
    if (!mongoose.Types.ObjectId.isValid(id)) return null;
    return User.findByIdAndUpdate(id, { $set: patch }, { new: true }).lean();
  }
  const db = readLocalDB();
  const idx = db.users.findIndex((u) => String(u._id) === String(id));
  if (idx === -1) return null;
  db.users[idx] = { ...db.users[idx], ...patch, updatedAt: new Date().toISOString() };
  writeLocalDB(db);
  return db.users[idx];
}

export async function deleteUserById(id) {
  if (isMongoConnected()) {
    if (!mongoose.Types.ObjectId.isValid(id)) return null;
    const deleted = await User.findByIdAndDelete(id).lean();
    if (deleted) await WeddingPlan.deleteMany({ userId: deleted._id });
    return deleted;
  }
  const db = readLocalDB();
  const idx = db.users.findIndex((u) => String(u._id) === String(id));
  if (idx === -1) return null;
  const [deleted] = db.users.splice(idx, 1);
  db.plans = db.plans.filter((p) => String(p.userId) !== String(id));
  writeLocalDB(db);
  return deleted;
}

// -------------------- WEDDING PLANS --------------------
export async function getOrCreatePlanForUser(userId, weddingDetails = {}) {
  if (isMongoConnected()) {
    let plan = await WeddingPlan.findOne({ userId: userId || null }).lean();
    if (!plan) {
      const created = await WeddingPlan.create(createStarterPlan(userId || null, weddingDetails));
      plan = created.toObject();
    }
    return plan;
  }
  const db = readLocalDB();
  let plan = db.plans.find((p) => String(p.userId || "") === String(userId || ""));
  if (!plan) {
    plan = { _id: genLocalId(), ...createStarterPlan(userId || null, weddingDetails), createdAt: new Date().toISOString() };
    db.plans.push(plan);
    writeLocalDB(db);
  }
  return plan;
}

export async function updatePlanForUser(userId, update) {
  if (isMongoConnected()) {
    let plan = await WeddingPlan.findOne({ userId });
    if (!plan) {
      plan = await WeddingPlan.create({ ...createStarterPlan(userId), ...update, userId });
    } else {
      Object.assign(plan, update);
      await plan.save();
    }
    await User.findByIdAndUpdate(userId, {
      $set: {
        "weddingDetails.coupleName": plan.couple,
        "weddingDetails.date": plan.date,
        "weddingDetails.city": plan.city,
        "weddingDetails.budget": plan.budget,
        "weddingDetails.theme": plan.theme
      }
    });
    return plan.toObject();
  }

  const db = readLocalDB();
  let idx = db.plans.findIndex((p) => String(p.userId) === String(userId));
  if (idx === -1) {
    const created = { _id: genLocalId(), ...createStarterPlan(userId), ...update, userId, updatedAt: new Date().toISOString() };
    db.plans.push(created);
    idx = db.plans.length - 1;
  } else {
    db.plans[idx] = { ...db.plans[idx], ...update, updatedAt: new Date().toISOString() };
  }
  const plan = db.plans[idx];
  const uIdx = db.users.findIndex((u) => String(u._id) === String(userId));
  if (uIdx !== -1) {
    db.users[uIdx].weddingDetails = {
      ...(db.users[uIdx].weddingDetails || {}),
      coupleName: plan.couple,
      date: plan.date,
      city: plan.city,
      budget: plan.budget,
      theme: plan.theme
    };
  }
  writeLocalDB(db);
  return plan;
}

export async function listAllPlans() {
  if (isMongoConnected()) {
    return WeddingPlan.find().lean();
  }
  const db = readLocalDB();
  return db.plans;
}
