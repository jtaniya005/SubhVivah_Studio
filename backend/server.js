import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import path from "path";
import { fileURLToPath } from "url";
import { connectDB, isMongoConnected } from "./config/db.js";
import * as store from "./utils/store.js";
import {
  hashPassword,
  verifyPassword,
  safeEqual,
  signToken,
  requireUser,
  optionalUser,
  requireAdmin
} from "./utils/auth.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: path.join(__dirname, ".env") });
dotenv.config(); // fallback to root .env

const app = express();
const PORT = process.env.PORT || 5000;
if (process.env.VERCEL || process.env.TRUST_PROXY === "1") {
  app.set("trust proxy", 1);
}

const allowedOrigins = new Set(
  [
    process.env.CLIENT_URL,
    "https://subh-vivah-studio-qzpb.vercel.app"
  ]
    .filter(Boolean)
    .flatMap((v) => v.split(",").map((s) => s.trim().replace(/\/+$/, "")))
);
const isLocalDevOrigin = (origin) => /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/i.test(origin);
const isProjectVercelOrigin = (origin) => /^https:\/\/subh-vivah-studio[a-z0-9-]*\.vercel\.app$/i.test(origin);

const corsOptions = {
  origin(origin, callback) {
    if (!origin) return callback(null, true);
    const normalized = origin.replace(/\/+$/, "");
    if (isLocalDevOrigin(normalized) || isProjectVercelOrigin(normalized) || allowedOrigins.has(normalized)) {
      return callback(null, true);
    }
    const err = new Error("CORS policy: Origin not allowed.");
    err.status = 403;
    return callback(err);
  },
  methods: ["GET", "POST", "PUT", "DELETE", "OPTIONS"],
  allowedHeaders: ["Content-Type", "Authorization"]
};

app.use(cors(corsOptions));
app.options("*", cors(corsOptions));
app.use(express.json({ limit: "10mb" }));

// Ensure MongoDB connection is attempted on serverless cold starts
app.use(async (_req, _res, next) => {
  if (!isMongoConnected() && process.env.MONGO_URI) {
    await Promise.race([connectDB(), new Promise((resolve) => setTimeout(resolve, 4000))]);
  }
  next();
});

const getClientIp = (req) => {
  if (process.env.VERCEL || process.env.TRUST_PROXY === "1") {
    return String(req.ip || req.socket?.remoteAddress || "unknown").slice(0, 100);
  }
  return String(req.socket?.remoteAddress || req.ip || "unknown").slice(0, 100);
};

// Lightweight in-memory rate limiter for auth endpoints (25 req / 15 min per IP)
const authRateMap = new Map();
function authRateLimit(req, res, next) {
  const ip = getClientIp(req);
  const key = `${req.path}:${ip}`;
  const now = Date.now();
  const windowMs = 15 * 60 * 1000;
  const maxAttempts = 25;
  if (authRateMap.size > 500) {
    for (const [k, v] of authRateMap.entries()) {
      if (now > v.resetAt) authRateMap.delete(k);
    }
  }
  const entry = authRateMap.get(key);
  if (!entry || now > entry.resetAt) {
    authRateMap.set(key, { count: 1, resetAt: now + windowMs });
    return next();
  }
  entry.count += 1;
  if (entry.count > maxAttempts) {
    const retryMin = Math.max(1, Math.ceil((entry.resetAt - now) / 60000));
    return res.status(429).json({ error: `Too many authentication attempts. Please try again in ${retryMin} minute(s).` });
  }
  return next();
}

const emailRegex = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;

const pickFields = (source, allowed) => {
  const out = {};
  if (!source || typeof source !== "object") return out;
  for (const key of allowed) {
    if (source[key] !== undefined) out[key] = source[key];
  }
  return out;
};

const sanitizeUser = (u) => ({
  id: u._id,
  name: u.name,
  email: u.email,
  phone: u.phone || "",
  role: u.role,
  weddingDetails: u.weddingDetails,
  lastLoginAt: u.lastLoginAt,
  loginCount: u.loginCount || 0,
  createdAt: u.createdAt
});

const serializePlan = (plan) => {
  if (!plan) return null;
  const obj = plan.toObject ? plan.toObject() : { ...plan };
  if (obj.views instanceof Map) {
    obj.views = Object.fromEntries(obj.views);
  }
  return {
    couple: obj.couple,
    date: obj.date,
    budget: obj.budget,
    theme: obj.theme,
    tradition: obj.tradition,
    city: obj.city,
    saved: obj.saved || [],
    views: obj.views || {},
    quotes: obj.quotes || [],
    conciergeRequested: !!obj.conciergeRequested,
    conciergeDetails: obj.conciergeDetails || null,
    events: obj.events || [],
    guests: obj.guests || [],
    expenses: obj.expenses || []
  };
};

// ============================================================
// PUBLIC HEALTH & CONTENT ROUTES
// ============================================================

app.get("/", (_req, res) => {
  res.json({
    status: "online",
    service: "SubhVivah Wedding Studio API",
    health: "/api/health"
  });
});

app.get("/api/health", (_req, res) => {
  res.json({
    status: "online",
    dbMode: isMongoConnected() ? "mongodb-atlas" : "local-json",
    message: "SubhVivah Wedding Studio MERN Backend is running!",
    timestamp: new Date().toISOString()
  });
});

app.get("/api/vendors", async (req, res) => {
  try {
    for (const key of ["cat", "city", "theme"]) {
      if (req.query[key] !== undefined && typeof req.query[key] !== "string") {
        return res.status(400).json({ error: `Invalid query parameter: ${key}` });
      }
    }
    const vendors = await store.listVendors(req.query);
    res.json(vendors);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.get("/api/content", async (_req, res) => {
  try {
    const content = await store.getPageContent();
    res.json(content);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// ============================================================
// USER AUTH & PER-USER DATABASE PERSISTENCE ROUTES
// ============================================================

app.post("/api/auth/register", authRateLimit, async (req, res) => {
  try {
    const { name, email, password, phone, role, weddingDetails, rememberMe = true } = req.body || {};
    const cleanEmail = typeof email === "string" ? email.trim().toLowerCase() : "";

    if (!cleanEmail || !emailRegex.test(cleanEmail)) {
      return res.status(400).json({ error: "Please provide a valid email address (e.g. name@domain.com)." });
    }
    if (typeof password !== "string" || !password.trim() || password.trim().length < 6) {
      return res.status(400).json({ error: "Password is required and must be at least 6 non-space characters." });
    }
    if (password.length > 128) {
      return res.status(400).json({ error: "Password must be 128 characters or fewer." });
    }

    const cleanName = typeof name === "string" ? name.trim() : "";
    const cleanCoupleName =
      typeof weddingDetails?.coupleName === "string" ? weddingDetails.coupleName.trim() : "";
    if (!cleanName && !cleanCoupleName) {
      return res.status(400).json({ error: "Please enter your name or couple / studio name." });
    }

    const rawBudget = weddingDetails?.budget !== undefined ? Number(weddingDetails.budget) : 1500000;
    const safeBudget = Number.isFinite(rawBudget) && rawBudget >= 0 ? rawBudget : 1500000;

    const existing = await store.findUserByEmail(cleanEmail);
    if (existing) {
      return res.status(400).json({ error: "An account already exists with this email. Please Sign In." });
    }

    // Never allow public signup as admin
    const safeRole = role === "vendor" ? "vendor" : "couple";
    const resolvedName = cleanName || cleanCoupleName;
    const details = {
      coupleName: cleanCoupleName || resolvedName,
      date: typeof weddingDetails?.date === "string" && weddingDetails.date.trim() ? weddingDetails.date.trim() : "2027-02-14",
      city: typeof weddingDetails?.city === "string" && weddingDetails.city.trim() ? weddingDetails.city.trim() : "Jaipur",
      budget: safeBudget,
      theme: typeof weddingDetails?.theme === "string" && weddingDetails.theme.trim() ? weddingDetails.theme.trim() : "Floral Pastel"
    };

    const now = new Date();
    const ip = getClientIp(req);
    const userAgent = req.headers["user-agent"] || "";

    const user = await store.createUser({
      name: resolvedName,
      email: cleanEmail,
      password: hashPassword(password),
      phone: typeof phone === "string" ? phone.trim() : "",
      role: safeRole,
      weddingDetails: details,
      lastLoginAt: now,
      loginCount: 1,
      loginHistory: [{ loggedInAt: now, ip: String(ip), userAgent: String(userAgent).slice(0, 200) }]
    });

    const plan = await store.getOrCreatePlanForUser(user._id, details);
    const tokenTtl = rememberMe ? 60 * 60 * 24 * 30 : 60 * 60 * 24;
    const token = signToken({ userId: String(user._id), email: user.email, role: user.role }, tokenTtl);

    res.status(201).json({
      message: "Registration successful",
      token,
      user: sanitizeUser(user),
      plan: serializePlan(plan)
    });
  } catch (error) {
    if (error?.code === 11000) {
      return res.status(400).json({ error: "An account already exists with this email. Please Sign In." });
    }
    res.status(500).json({ error: error.message });
  }
});

app.post("/api/auth/login", authRateLimit, async (req, res) => {
  try {
    const { email, password, rememberMe = true } = req.body || {};
    const cleanEmail = typeof email === "string" ? email.trim().toLowerCase() : "";

    if (!cleanEmail || !emailRegex.test(cleanEmail)) {
      return res.status(400).json({ error: "Please provide a valid email address." });
    }
    if (typeof password !== "string" || !password.trim() || password.length < 6) {
      return res.status(400).json({ error: "Password is required and must be at least 6 characters." });
    }

    const now = new Date();
    const ip = getClientIp(req);
    const userAgent = req.headers["user-agent"] || "";

    const user = await store.findUserByEmail(cleanEmail);

    if (!user || !verifyPassword(password, user.password)) {
      return res.status(401).json({
        error: "Invalid email or password. Please check your credentials and try again."
      });
    }

    const patch = {
      lastLoginAt: now,
      loginCount: (user.loginCount || 0) + 1,
      loginHistory: [
        { loggedInAt: now, ip: String(ip), userAgent: String(userAgent).slice(0, 200) },
        ...(user.loginHistory || [])
      ].slice(0, 20)
    };
    if (!user.password.startsWith("scrypt$")) {
      patch.password = hashPassword(password);
    }

    const updatedUser = await store.updateUserById(user._id, patch);
    const plan = await store.getOrCreatePlanForUser(user._id, updatedUser.weddingDetails);
    const tokenTtl = rememberMe ? 60 * 60 * 24 * 30 : 60 * 60 * 24;
    const token = signToken({ userId: String(user._id), email: user.email, role: user.role }, tokenTtl);

    res.json({
      message: "Login successful",
      token,
      user: sanitizeUser(updatedUser),
      plan: serializePlan(plan)
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.get("/api/auth/me", requireUser, async (req, res) => {
  try {
    const user = await store.findUserById(req.user.userId);
    if (!user) return res.status(404).json({ error: "User not found" });
    const plan = await store.getOrCreatePlanForUser(user._id, user.weddingDetails);
    res.json({ user: sanitizeUser(user), plan: serializePlan(plan) });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// --- WEDDING PLAN ROUTES ---
app.get("/api/plan", optionalUser, async (req, res) => {
  try {
    const userId = req.user?.userId || null;
    const user = userId ? await store.findUserById(userId) : null;
    const plan = await store.getOrCreatePlanForUser(userId, user?.weddingDetails);
    res.json(serializePlan(plan));
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.put("/api/plan", requireUser, async (req, res) => {
  try {
    const existingUser = await store.findUserById(req.user.userId);
    if (!existingUser) {
      return res.status(401).json({ error: "Account not found. Please sign in again." });
    }

    const body = req.body || {};
    const allowedFields = [
      "couple",
      "date",
      "budget",
      "theme",
      "tradition",
      "city",
      "saved",
      "views",
      "quotes",
      "conciergeRequested",
      "conciergeDetails",
      "events",
      "guests",
      "expenses"
    ];
    const update = {};
    for (const key of allowedFields) {
      if (body[key] !== undefined) update[key] = body[key];
    }

    if (update.budget !== undefined) {
      const b = Number(update.budget);
      if (!Number.isFinite(b) || b < 0) {
        return res.status(400).json({ error: "Budget must be a non-negative number." });
      }
      update.budget = b;
    }

    if (update.expenses !== undefined) {
      if (!Array.isArray(update.expenses)) {
        return res.status(400).json({ error: "Expenses must be an array." });
      }
      update.expenses = update.expenses
        .filter((e) => e && typeof e.item === "string" && e.item.trim())
        .map((e) => ({
          ...e,
          item: e.item.trim(),
          amt: Math.max(0, Number(e.amt) || 0),
          paid: Boolean(e.paid)
        }));
    }

    if (update.guests !== undefined) {
      if (!Array.isArray(update.guests)) {
        return res.status(400).json({ error: "Guests must be an array." });
      }
      const validSides = new Set(["Bride", "Groom"]);
      const validRsvps = new Set(["Yes", "Pending", "No"]);
      const sanitizedGuests = [];
      for (const g of update.guests) {
        if (!g || typeof g.name !== "string" || !g.name.trim()) continue;
        const side = g.side === undefined ? "Bride" : g.side;
        const rsvp = g.rsvp === undefined ? "Pending" : g.rsvp;
        if (!validSides.has(side)) {
          return res.status(400).json({ error: `Invalid guest side "${side}". Must be Bride or Groom.` });
        }
        if (!validRsvps.has(rsvp)) {
          return res.status(400).json({ error: `Invalid guest RSVP "${rsvp}". Must be Yes, Pending, or No.` });
        }
        const tableNum = g.table === undefined ? 1 : Number(g.table);
        sanitizedGuests.push({
          ...g,
          name: g.name.trim(),
          side,
          rsvp,
          table: Number.isFinite(tableNum) && tableNum >= 1 ? Math.round(tableNum) : 1
        });
      }
      update.guests = sanitizedGuests;
    }

    if (update.events !== undefined) {
      if (!Array.isArray(update.events)) {
        return res.status(400).json({ error: "Events must be an array." });
      }
      update.events = update.events
        .filter((ev) => ev && typeof ev.name === "string" && ev.name.trim())
        .map((ev) => ({
          ...ev,
          name: ev.name.trim(),
          tasks: Array.isArray(ev.tasks)
            ? ev.tasks
                .filter((t) => t && typeof t.t === "string" && t.t.trim())
                .map((t) => ({ ...t, t: t.t.trim(), who: String(t.who || "Couple").trim() || "Couple", done: Boolean(t.done) }))
            : []
        }));
    }

    if (update.saved !== undefined && !Array.isArray(update.saved)) {
      return res.status(400).json({ error: "Saved vendors must be an array." });
    }

    const plan = await store.updatePlanForUser(req.user.userId, update);
    res.json(serializePlan(plan));
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

// ============================================================
// HIDDEN ADMIN PANEL ROUTES (Single Fixed ID & Password)
// ============================================================

app.post("/api/admin/login", authRateLimit, (req, res) => {
  try {
    const { email, password } = req.body || {};
    if (typeof email !== "string" || typeof password !== "string") {
      return res.status(400).json({ error: "Admin email and password must be valid text strings." });
    }
    const expectedEmail = (process.env.ADMIN_EMAIL || "").trim().toLowerCase();
    const expectedPassword = process.env.ADMIN_PASSWORD || "";

    if (!expectedEmail || !expectedPassword) {
      return res.status(500).json({ error: "Admin credentials are not configured on the server." });
    }

    const cleanEmail = email.trim().toLowerCase();
    if (!safeEqual(cleanEmail, expectedEmail) || !safeEqual(password, expectedPassword)) {
      return res.status(401).json({ error: "Invalid admin credentials." });
    }

    const token = signToken({ role: "admin", email: expectedEmail }, 60 * 60 * 12);
    res.json({
      message: "Admin authenticated",
      token,
      admin: { email: expectedEmail }
    });
  } catch (error) {
    res.status(400).json({ error: error.message || "Invalid login request." });
  }
});

app.get("/api/admin/verify", requireAdmin, (req, res) => {
  res.json({ valid: true, admin: { email: req.admin.email } });
});

app.get("/api/admin/overview", requireAdmin, async (_req, res) => {
  try {
    const [users, vendors, content, plans] = await Promise.all([
      store.listAllUsers(),
      store.listVendors(),
      store.getPageContent(),
      store.listAllPlans()
    ]);

    const totalLogins = users.reduce((sum, u) => sum + (u.loginCount || 0), 0);
    const vipRequests = plans.filter((p) => p.conciergeRequested).length;

    res.json({
      dbMode: isMongoConnected() ? "mongodb-atlas" : "local-json",
      stats: {
        totalUsers: users.length,
        totalLogins,
        totalVendors: vendors.length,
        verifiedVendors: vendors.filter((v) => v.verified).length,
        totalStories: (content.stories || []).length,
        totalMuhurats: (content.muhurats || []).length,
        totalPackages: (content.popularPackages || []).length,
        vipRequests
      },
      recentUsers: users.slice(0, 8).map((u) => ({
        id: u._id,
        name: u.name,
        email: u.email,
        role: u.role,
        city: u.weddingDetails?.city || "-",
        budget: u.weddingDetails?.budget || 0,
        loginCount: u.loginCount || 0,
        lastLoginAt: u.lastLoginAt || u.updatedAt || u.createdAt,
        createdAt: u.createdAt
      }))
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.get("/api/admin/users", requireAdmin, async (_req, res) => {
  try {
    const [users, plans] = await Promise.all([store.listAllUsers(), store.listAllPlans()]);
    const planByUser = new Map();
    for (const p of plans) {
      if (p.userId) planByUser.set(String(p.userId), p);
    }

    const enriched = users.map((u) => {
      const plan = planByUser.get(String(u._id));
      return {
        id: u._id,
        name: u.name,
        email: u.email,
        phone: u.phone || "",
        role: u.role,
        weddingDetails: u.weddingDetails || {},
        loginCount: u.loginCount || 0,
        lastLoginAt: u.lastLoginAt || u.updatedAt || u.createdAt,
        loginHistory: u.loginHistory || [],
        createdAt: u.createdAt,
        planSummary: plan
          ? {
              couple: plan.couple,
              city: plan.city,
              date: plan.date,
              budget: plan.budget,
              theme: plan.theme,
              savedCount: (plan.saved || []).length,
              eventsCount: (plan.events || []).length,
              guestsCount: (plan.guests || []).length,
              expensesCount: (plan.expenses || []).length,
              quotesCount: (plan.quotes || []).length,
              conciergeRequested: !!plan.conciergeRequested
            }
          : null
      };
    });

    res.json(enriched);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.delete("/api/admin/users/:id", requireAdmin, async (req, res) => {
  try {
    const deleted = await store.deleteUserById(req.params.id);
    if (!deleted) return res.status(404).json({ error: "User not found." });
    res.json({ message: "User and associated wedding plan deleted." });
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

// --- ADMIN VENDOR CRUD ---
app.post("/api/admin/vendors", requireAdmin, async (req, res) => {
  try {
    const cleanName = typeof req.body?.name === "string" ? req.body.name.trim() : "";
    if (!cleanName) {
      return res.status(400).json({ error: "Vendor name is required." });
    }
    const rawRating = Number(req.body.rating);
    const safeRating = Number.isFinite(rawRating) ? Math.min(5, Math.max(0, rawRating)) : 4.7;
    const rawBase = Number(req.body.base);
    const safeBase = Number.isFinite(rawBase) && rawBase >= 0 ? rawBase : 100000;

    const vendor = await store.createVendor({
      name: cleanName,
      cat: typeof req.body.cat === "string" && req.body.cat.trim() ? req.body.cat.trim() : "Venue",
      city: String(req.body.city || "Jaipur").trim() || "Jaipur",
      rating: safeRating,
      base: safeBase,
      themes: Array.isArray(req.body.themes) ? req.body.themes : ["Royal Heritage"],
      pk: Array.isArray(req.body.pk) ? req.body.pk : [],
      verified: req.body.verified !== undefined ? Boolean(req.body.verified) : true,
      tagline: String(req.body.tagline || "").trim(),
      exp: String(req.body.exp || "5+ yrs").trim() || "5+ yrs",
      verifiedPoints: Array.isArray(req.body.verifiedPoints) ? req.body.verifiedPoints : [],
      image: String(req.body.image || "").trim()
    });
    res.status(201).json(vendor);
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

app.put("/api/admin/vendors/:id", requireAdmin, async (req, res) => {
  try {
    const patch = pickFields(req.body, [
      "name",
      "cat",
      "city",
      "rating",
      "base",
      "themes",
      "pk",
      "verified",
      "tagline",
      "exp",
      "verifiedPoints",
      "image"
    ]);
    if (patch.name !== undefined) {
      patch.name = String(patch.name).trim();
      if (!patch.name) return res.status(400).json({ error: "Vendor name cannot be empty." });
    }
    if (patch.rating !== undefined) {
      const r = Number(patch.rating);
      patch.rating = Number.isFinite(r) ? Math.min(5, Math.max(0, r)) : 4.7;
    }
    if (patch.base !== undefined) {
      const b = Number(patch.base);
      patch.base = Number.isFinite(b) && b >= 0 ? b : 0;
    }
    if (patch.verified !== undefined) patch.verified = Boolean(patch.verified);

    const vendor = await store.updateVendor(req.params.id, patch);
    if (!vendor) return res.status(404).json({ error: "Vendor not found." });
    res.json(vendor);
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

app.delete("/api/admin/vendors/:id", requireAdmin, async (req, res) => {
  try {
    const deleted = await store.deleteVendor(req.params.id);
    if (!deleted) return res.status(404).json({ error: "Vendor not found." });
    res.json({ message: "Vendor deleted.", vendorId: deleted.vendorId });
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

// --- ADMIN PAGE CONTENT CMS ROUTES ---
app.put("/api/admin/content/site", requireAdmin, async (req, res) => {
  try {
    const content = await store.savePageContent((c) => {
      if (req.body.hero) {
        c.hero = {
          ...(c.hero || {}),
          ...pickFields(req.body.hero, ["eyebrow", "titleLine1", "titleHighlight", "subtitle", "image"])
        };
      }
      if (req.body.studioSpotlight) {
        c.studioSpotlight = {
          ...(c.studioSpotlight || {}),
          ...pickFields(req.body.studioSpotlight, ["eyebrow", "title", "description", "ctaText"])
        };
      }
      if (req.body.vipBanner) {
        c.vipBanner = {
          ...(c.vipBanner || {}),
          ...pickFields(req.body.vipBanner, ["title", "description", "ctaText", "phoneNumber"])
        };
      }
      if (Array.isArray(req.body.categories)) {
        c.categories = req.body.categories.map((cat) =>
          pickFields(cat, ["cat", "title", "desc", "price", "image", "icon"])
        );
      }
    });
    res.json(content);
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

app.post("/api/admin/content/stories", requireAdmin, async (req, res) => {
  try {
    const content = await store.savePageContent((c) => {
      const stories = c.stories || [];
      const nextId = stories.reduce((m, x) => Math.max(m, Number(x.id) || 0), 0) + 1;
      const item = {
        id: nextId,
        couple: req.body.couple || "New Couple",
        city: req.body.city || "Jaipur",
        venue: req.body.venue || "",
        theme: req.body.theme || "Royal Heritage",
        date: req.body.date || "2027",
        guests: Number(req.body.guests) || 250,
        spendTier: req.body.spendTier || "₹20L",
        accent: req.body.accent || "#7a1d36",
        quote: req.body.quote || "",
        ceremonies: Array.isArray(req.body.ceremonies) ? req.body.ceremonies : [],
        vendorsUsed: Array.isArray(req.body.vendorsUsed) ? req.body.vendorsUsed : [],
        image: req.body.image || ""
      };
      c.stories = [item, ...stories];
    });
    res.status(201).json(content.stories);
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

app.put("/api/admin/content/stories/:id", requireAdmin, async (req, res) => {
  try {
    const targetId = String(req.params.id);
    const patch = pickFields(req.body, [
      "couple",
      "city",
      "venue",
      "theme",
      "date",
      "guests",
      "spendTier",
      "accent",
      "quote",
      "ceremonies",
      "vendorsUsed",
      "image"
    ]);
    if (patch.guests !== undefined) patch.guests = Number(patch.guests) || 200;
    let found = false;
    const content = await store.savePageContent((c) => {
      c.stories = (c.stories || []).map((st) => {
        if (String(st.id) === targetId) {
          found = true;
          return { ...st, ...patch, id: st.id };
        }
        return st;
      });
    });
    if (!found) return res.status(404).json({ error: "Wedding story not found." });
    res.json(content.stories);
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

app.delete("/api/admin/content/stories/:id", requireAdmin, async (req, res) => {
  try {
    const targetId = String(req.params.id);
    let found = false;
    const content = await store.savePageContent((c) => {
      const before = c.stories || [];
      c.stories = before.filter((st) => {
        if (String(st.id) === targetId) {
          found = true;
          return false;
        }
        return true;
      });
    });
    if (!found) return res.status(404).json({ error: "Wedding story not found." });
    res.json(content.stories);
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

app.post("/api/admin/content/muhurats", requireAdmin, async (req, res) => {
  try {
    const content = await store.savePageContent((c) => {
      const muhurats = c.muhurats || [];
      const item = {
        id: `m${Date.now()}`,
        date: req.body.date || "2027-05-10",
        day: req.body.day || "Monday",
        nakshatra: req.body.nakshatra || "Rohini Nakshatra",
        tithi: req.body.tithi || "Shukla Tritiya",
        muhuratTime: req.body.muhuratTime || "06:00 PM - 11:00 PM",
        season: req.body.season || "Auspicious Season",
        tag: req.body.tag || "Shubh Muhurat",
        highlight: req.body.highlight || ""
      };
      c.muhurats = [...muhurats, item];
    });
    res.status(201).json(content.muhurats);
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

app.put("/api/admin/content/muhurats/:id", requireAdmin, async (req, res) => {
  try {
    const targetId = String(req.params.id);
    const patch = pickFields(req.body, [
      "date",
      "day",
      "nakshatra",
      "tithi",
      "muhuratTime",
      "season",
      "tag",
      "highlight"
    ]);
    let found = false;
    const content = await store.savePageContent((c) => {
      c.muhurats = (c.muhurats || []).map((m) => {
        if (String(m.id) === targetId) {
          found = true;
          return { ...m, ...patch, id: m.id };
        }
        return m;
      });
    });
    if (!found) return res.status(404).json({ error: "Shubh Muhurat not found." });
    res.json(content.muhurats);
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

app.delete("/api/admin/content/muhurats/:id", requireAdmin, async (req, res) => {
  try {
    const targetId = String(req.params.id);
    let found = false;
    const content = await store.savePageContent((c) => {
      c.muhurats = (c.muhurats || []).filter((m) => {
        if (String(m.id) === targetId) {
          found = true;
          return false;
        }
        return true;
      });
    });
    if (!found) return res.status(404).json({ error: "Shubh Muhurat not found." });
    res.json(content.muhurats);
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

app.post("/api/admin/content/packages", requireAdmin, async (req, res) => {
  try {
    const content = await store.savePageContent((c) => {
      const pkgs = c.popularPackages || [];
      const nextId = pkgs.reduce((m, x) => Math.max(m, Number(x.id) || 0), 0) + 1;
      const priceNum = Number(req.body.price) || 100000;
      const item = {
        id: nextId,
        name: req.body.name || "New Package",
        category: req.body.category || "Venue",
        vendor: req.body.vendor || "",
        price: priceNum,
        priceFormatted: req.body.priceFormatted || `₹${priceNum.toLocaleString("en-IN")}`,
        selections: Number(req.body.selections) || 50,
        tag: req.body.tag || "Featured",
        desc: req.body.desc || ""
      };
      c.popularPackages = [item, ...pkgs];
    });
    res.status(201).json(content.popularPackages);
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

app.put("/api/admin/content/packages/:id", requireAdmin, async (req, res) => {
  try {
    const targetId = String(req.params.id);
    const patch = pickFields(req.body, [
      "name",
      "category",
      "vendor",
      "price",
      "priceFormatted",
      "selections",
      "tag",
      "desc"
    ]);
    if (patch.price !== undefined) patch.price = Math.max(0, Number(patch.price) || 0);
    if (patch.selections !== undefined) patch.selections = Math.max(1, Number(patch.selections) || 1);
    let found = false;
    const content = await store.savePageContent((c) => {
      c.popularPackages = (c.popularPackages || []).map((p) => {
        if (String(p.id) !== targetId) return p;
        found = true;
        const nextCat = patch.category || p.category;
        const next = { ...p, ...patch, id: p.id };
        if (patch.price !== undefined && patch.priceFormatted === undefined) {
          const suffix = nextCat === "Catering" || String(p.priceFormatted || "").includes("/plate") ? "/plate" : "";
          next.priceFormatted = `₹${patch.price.toLocaleString("en-IN")}${suffix}`;
        }
        return next;
      });
    });
    if (!found) return res.status(404).json({ error: "Package not found." });
    res.json(content.popularPackages);
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

app.delete("/api/admin/content/packages/:id", requireAdmin, async (req, res) => {
  try {
    const targetId = String(req.params.id);
    let found = false;
    const content = await store.savePageContent((c) => {
      c.popularPackages = (c.popularPackages || []).filter((p) => {
        if (String(p.id) === targetId) {
          found = true;
          return false;
        }
        return true;
      });
    });
    if (!found) return res.status(404).json({ error: "Package not found." });
    res.json(content.popularPackages);
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

// Centralized JSON error handler (CORS rejections, malformed JSON, etc.)
app.use((err, _req, res, _next) => {
  const status = err?.status || err?.statusCode || (err?.type === "entity.parse.failed" ? 400 : 500);
  res.status(status).json({ error: err?.message || "Internal server error." });
});

// Start Server locally (Vercel Serverless imports `app` directly without calling listen)
async function start() {
  const dbInit = connectDB();
  await Promise.race([
    dbInit,
    new Promise((resolve) => setTimeout(resolve, 3500))
  ]);

  app.listen(PORT, () => {
    console.log(`🚀 SubhVivah Server running on http://localhost:${PORT} [${isMongoConnected() ? "MongoDB Atlas" : "Local JSON DB"}]`);
  });
}

if (!process.env.VERCEL && process.env.NODE_ENV !== "test") {
  start();
}

export default app;
