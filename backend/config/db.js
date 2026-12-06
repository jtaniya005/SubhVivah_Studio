import mongoose from "mongoose";

let mongoConnected = false;
let connectPromise = null;
let lastFailedAt = 0;
const RETRY_COOLDOWN_MS = 30000;

export const isMongoConnected = () => mongoConnected && mongoose.connection.readyState === 1;

export const connectDB = async (force = false) => {
  if (isMongoConnected()) return true;
  if (connectPromise) return connectPromise;

  if (!process.env.MONGO_URI) {
    console.warn("⚠️ MONGO_URI not set — using persistent local JSON database (backend/data/local-db.json).");
    mongoConnected = false;
    return false;
  }

  if (!force && lastFailedAt && Date.now() - lastFailedAt < RETRY_COOLDOWN_MS) {
    return false;
  }

  connectPromise = mongoose
    .connect(process.env.MONGO_URI, {
      serverSelectionTimeoutMS: 4000,
      connectTimeoutMS: 4000,
      socketTimeoutMS: 10000
    })
    .then((conn) => {
      mongoConnected = true;
      lastFailedAt = 0;
      console.log(`✅ MongoDB Atlas Connected: ${conn.connection.host} / ${conn.connection.name}`);
      return true;
    })
    .catch((error) => {
      mongoConnected = false;
      lastFailedAt = Date.now();
      console.warn(`⚠️ MongoDB Atlas unavailable (${error.message}).`);
      console.warn("👉 Tip: Whitelist your IP (or 0.0.0.0/0) in MongoDB Atlas → Network Access.");
      console.warn("💾 Running with fallback local JSON database until Atlas is reachable.");
      return false;
    })
    .finally(() => {
      connectPromise = null;
    });

  return connectPromise;
};
