import { useState, useEffect, useCallback, useRef } from "react";
import { API_BASE, useStore } from "../context/StoreContext";
import Arch from "../components/Arch";
import Icon from "../components/Icons";
import ImageUploadField from "../components/ImageUploadField";
import { inr } from "../utils/helpers";
import { isLocalFilePath, normalizeImageSrc } from "../utils/imageUtils";

const EMPTY_VENDOR = {
  name: "",
  cat: "Venue",
  city: "",
  rating: "",
  base: "",
  exp: "",
  verified: true,
  tagline: "",
  image: "",
  themesText: "",
  verifiedPointsText: "",
  packagesText: ""
};

const EMPTY_STORY = {
  couple: "",
  city: "",
  venue: "",
  theme: "",
  date: "",
  guests: "",
  spendTier: "",
  accent: "#7a1d36",
  quote: "",
  image: "",
  ceremoniesText: "",
  vendorsUsedText: ""
};

const EMPTY_MUHURAT = {
  date: "",
  day: "",
  nakshatra: "",
  tithi: "",
  muhuratTime: "",
  season: "",
  tag: "",
  highlight: ""
};

const EMPTY_PACKAGE = {
  name: "",
  category: "Venue",
  vendor: "",
  price: "",
  priceFormatted: "",
  selections: "",
  tag: "",
  desc: ""
};

const fmtDateTime = (val) => {
  if (!val) return "—";
  try {
    return new Date(val).toLocaleString("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit"
    });
  } catch {
    return String(val);
  }
};

export default function Admin() {
  const { refreshSiteData } = useStore();

  const [token, setToken] = useState(() => {
    try {
      return sessionStorage.getItem("subhvivah_admin_token") || "";
    } catch {
      return "";
    }
  });
  const [adminEmail, setAdminEmail] = useState("");
  const [authChecked, setAuthChecked] = useState(false);

  // Admin Login Form
  const [loginEmail, setLoginEmail] = useState("");
  const [loginPassword, setLoginPassword] = useState("");
  const [showPass, setShowPass] = useState(false);
  const [loginError, setLoginError] = useState("");
  const [loginLoading, setLoginLoading] = useState(false);

  // Dashboard State
  const [tab, setTab] = useState("overview");
  const [toast, setToast] = useState(null);
  const [loadingData, setLoadingData] = useState(false);

  const [overview, setOverview] = useState(null);
  const [users, setUsers] = useState([]);
  const [userSearch, setUserSearch] = useState("");
  const [expandedUserId, setExpandedUserId] = useState(null);

  const [vendors, setVendors] = useState([]);
  const [vendorForm, setVendorForm] = useState(EMPTY_VENDOR);
  const [editingVendorId, setEditingVendorId] = useState(null);

  const [content, setContent] = useState(null);
  const [storyForm, setStoryForm] = useState(EMPTY_STORY);
  const [editingStoryId, setEditingStoryId] = useState(null);

  const [muhuratForm, setMuhuratForm] = useState(EMPTY_MUHURAT);
  const [editingMuhuratId, setEditingMuhuratId] = useState(null);

  const [packageForm, setPackageForm] = useState(EMPTY_PACKAGE);
  const [editingPackageId, setEditingPackageId] = useState(null);

  const [siteDraft, setSiteDraft] = useState({
    hero: {},
    studioSpotlight: {},
    vipBanner: {},
    categories: []
  });

  const toastTimerRef = useRef(null);
  const skipNextVerifyRef = useRef(false);
  const showToast = useCallback((msg, type = "success") => {
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    setToast({ msg, type });
    toastTimerRef.current = setTimeout(() => setToast(null), 3600);
  }, []);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    };
  }, []);

  const adminFetch = useCallback(
    async (endpoint, options = {}) => {
      const res = await fetch(`${API_BASE}${endpoint}`, {
        ...options,
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
          ...(options.headers || {})
        }
      });
      const data = await res.json().catch(() => ({}));
      if (res.status === 401) {
        sessionStorage.removeItem("subhvivah_admin_token");
        setToken("");
        setAdminEmail("");
        throw new Error("Admin session expired. Please sign in again.");
      }
      if (!res.ok) {
        throw new Error(data.error || "Request failed.");
      }
      return data;
    },
    [token]
  );

  const loadAllAdminData = useCallback(async () => {
    if (!token) return;
    setLoadingData(true);
    try {
      const fetchJsonOk = async (url) => {
        const r = await fetch(url);
        if (!r.ok) throw new Error(`Failed to fetch ${url} (${r.status})`);
        return r.json();
      };
      const [ov, us, vs, ct] = await Promise.all([
        adminFetch("/api/admin/overview"),
        adminFetch("/api/admin/users"),
        fetchJsonOk(`${API_BASE}/api/vendors`),
        fetchJsonOk(`${API_BASE}/api/content`)
      ]);
      setOverview(ov);
      setUsers(Array.isArray(us) ? us : []);
      setVendors(Array.isArray(vs) ? vs : []);
      setContent(ct);
      setSiteDraft({
        hero: ct?.hero || {},
        studioSpotlight: ct?.studioSpotlight || {},
        vipBanner: ct?.vipBanner || {},
        categories: Array.isArray(ct?.categories) ? ct.categories : []
      });
    } catch (err) {
      showToast(err.message, "error");
    } finally {
      setLoadingData(false);
    }
  }, [token, adminFetch, showToast]);

  // Verify existing admin session token on mount
  useEffect(() => {
    if (!token) {
      setAuthChecked(true);
      return;
    }
    if (skipNextVerifyRef.current) {
      skipNextVerifyRef.current = false;
      setAuthChecked(true);
      return;
    }
    let cancelled = false;
    fetch(`${API_BASE}/api/admin/verify`, {
      headers: { Authorization: `Bearer ${token}` }
    })
      .then((r) => (r.ok ? r.json() : Promise.reject()))
      .then((data) => {
        if (!cancelled) {
          setAdminEmail(data.admin?.email || "");
          setAuthChecked(true);
        }
      })
      .catch(() => {
        if (!cancelled) {
          sessionStorage.removeItem("subhvivah_admin_token");
          setToken("");
          setAdminEmail("");
          setAuthChecked(true);
        }
      });
    return () => {
      cancelled = true;
    };
  }, [token]);

  useEffect(() => {
    if (token && authChecked) {
      loadAllAdminData();
    }
  }, [token, authChecked, loadAllAdminData]);

  const handleAdminLogin = async (e) => {
    e.preventDefault();
    setLoginError("");
    setLoginLoading(true);
    try {
      const res = await fetch(`${API_BASE}/api/admin/login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: loginEmail.trim(),
          password: loginPassword
        })
      });
      const data = await res.json();
      if (!res.ok || !data.token) {
        setLoginError(data.error || "Invalid credentials.");
        setLoginLoading(false);
        return;
      }
      sessionStorage.setItem("subhvivah_admin_token", data.token);
      skipNextVerifyRef.current = true;
      setToken(data.token);
      setAdminEmail(data.admin?.email || loginEmail.trim());
      setLoginPassword("");
    } catch {
      setLoginError(`Cannot connect to backend server (${API_BASE}). Make sure the backend is running.`);
    } finally {
      setLoginLoading(false);
    }
  };

  const handleAdminLogout = () => {
    sessionStorage.removeItem("subhvivah_admin_token");
    setToken("");
    setAdminEmail("");
  };

  // --- VENDOR HANDLERS ---
  const parsePackages = (text) =>
    text
      .split("\n")
      .map((line) => line.trim())
      .filter(Boolean)
      .map((line) => {
        const [name = "Package", priceStr = "100000", desc = ""] = line.split("|").map((x) => x.trim());
        const cleanedPrice = Number(String(priceStr).replace(/[₹,\s]/g, ""));
        return [name, Number.isFinite(cleanedPrice) && cleanedPrice >= 0 ? cleanedPrice : 0, desc];
      });

  const handleSaveVendor = async (e) => {
    e.preventDefault();
    const cleanName = vendorForm.name.trim();
    if (!cleanName) {
      showToast("Vendor name is required.", "error");
      return;
    }
    const parsedRating = vendorForm.rating === "" ? 4.7 : Number(vendorForm.rating);
    if (!Number.isFinite(parsedRating) || parsedRating < 0 || parsedRating > 5) {
      showToast("Rating must be between 0 and 5.", "error");
      return;
    }
    const parsedBase = vendorForm.base === "" ? NaN : Number(vendorForm.base);
    if (!Number.isFinite(parsedBase) || parsedBase < 0) {
      showToast("Base price must be a non-negative number.", "error");
      return;
    }
    if (isLocalFilePath(vendorForm.image)) {
      showToast("Local file paths (like C:\\...) cannot load in browsers. Please click 'Upload Image' to upload the photo.", "error");
      return;
    }
    try {
      const payload = {
        name: cleanName,
        cat: vendorForm.cat,
        city: vendorForm.city.trim() || "Jaipur",
        rating: parsedRating,
        base: parsedBase,
        exp: vendorForm.exp.trim(),
        verified: Boolean(vendorForm.verified),
        tagline: vendorForm.tagline.trim(),
        image: normalizeImageSrc(vendorForm.image),
        themes: vendorForm.themesText.split(",").map((x) => x.trim()).filter(Boolean),
        verifiedPoints: vendorForm.verifiedPointsText.split(",").map((x) => x.trim()).filter(Boolean),
        pk: parsePackages(vendorForm.packagesText)
      };

      if (editingVendorId !== null) {
        await adminFetch(`/api/admin/vendors/${editingVendorId}`, {
          method: "PUT",
          body: JSON.stringify(payload)
        });
        showToast("Vendor updated successfully!");
      } else {
        await adminFetch("/api/admin/vendors", {
          method: "POST",
          body: JSON.stringify(payload)
        });
        showToast("New vendor added successfully!");
      }
      setVendorForm(EMPTY_VENDOR);
      setEditingVendorId(null);
      await loadAllAdminData();
      refreshSiteData();
    } catch (err) {
      showToast(err.message, "error");
    }
  };

  const handleEditVendor = (v) => {
    setEditingVendorId(v.vendorId || v._id);
    setVendorForm({
      name: v.name || "",
      cat: v.cat || "Venue",
      city: v.city || "Jaipur",
      rating: v.rating ?? 4.7,
      base: v.base ?? 100000,
      exp: v.exp || "5+ yrs",
      verified: Boolean(v.verified),
      tagline: v.tagline || "",
      image: v.image || "",
      themesText: (v.themes || []).join(", "),
      verifiedPointsText: (v.verifiedPoints || []).join(", "),
      packagesText: (v.pk || []).map((p) => `${p[0]} | ${p[1]} | ${p[2] || ""}`).join("\n")
    });
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleDeleteVendor = async (v) => {
    if (!window.confirm(`Delete vendor "${v.name}" from the website?`)) return;
    try {
      const targetId = v.vendorId || v._id;
      await adminFetch(`/api/admin/vendors/${targetId}`, { method: "DELETE" });
      if (String(editingVendorId) === String(targetId)) {
        setEditingVendorId(null);
        setVendorForm(EMPTY_VENDOR);
      }
      showToast("Vendor deleted.");
      await loadAllAdminData();
      refreshSiteData();
    } catch (err) {
      showToast(err.message, "error");
    }
  };

  // --- STORY HANDLERS ---
  const handleSaveStory = async (e) => {
    e.preventDefault();
    if (!storyForm.couple.trim() || !storyForm.quote.trim()) {
      showToast("Couple name and quote are required.", "error");
      return;
    }
    if (isLocalFilePath(storyForm.image)) {
      showToast("Local file paths (like C:\\...) cannot load in browsers. Please click 'Upload Image' to upload the photo.", "error");
      return;
    }
    try {
      const payload = {
        couple: storyForm.couple.trim(),
        city: storyForm.city.trim(),
        venue: storyForm.venue.trim(),
        theme: storyForm.theme.trim(),
        date: storyForm.date.trim(),
        guests: Math.max(1, Number(storyForm.guests) || 200),
        spendTier: storyForm.spendTier.trim(),
        accent: storyForm.accent,
        quote: storyForm.quote.trim(),
        image: normalizeImageSrc(storyForm.image),
        ceremonies: storyForm.ceremoniesText.split(",").map((x) => x.trim()).filter(Boolean),
        vendorsUsed: storyForm.vendorsUsedText.split(",").map((x) => x.trim()).filter(Boolean)
      };

      if (editingStoryId !== null) {
        await adminFetch(`/api/admin/content/stories/${editingStoryId}`, {
          method: "PUT",
          body: JSON.stringify(payload)
        });
        showToast("Wedding story updated!");
      } else {
        await adminFetch("/api/admin/content/stories", {
          method: "POST",
          body: JSON.stringify(payload)
        });
        showToast("New wedding story published!");
      }
      setStoryForm(EMPTY_STORY);
      setEditingStoryId(null);
      await loadAllAdminData();
      refreshSiteData();
    } catch (err) {
      showToast(err.message, "error");
    }
  };

  const handleEditStory = (st) => {
    setEditingStoryId(st.id);
    setStoryForm({
      couple: st.couple || "",
      city: st.city || "",
      venue: st.venue || "",
      theme: st.theme || "Royal Heritage",
      date: st.date || "",
      guests: st.guests || 250,
      spendTier: st.spendTier || "₹20L",
      accent: st.accent || "#7a1d36",
      quote: st.quote || "",
      image: st.image || "",
      ceremoniesText: (st.ceremonies || []).join(", "),
      vendorsUsedText: (st.vendorsUsed || []).join(", ")
    });
  };

  const handleDeleteStory = async (id) => {
    if (!window.confirm("Delete this wedding story?")) return;
    try {
      await adminFetch(`/api/admin/content/stories/${id}`, { method: "DELETE" });
      if (String(editingStoryId) === String(id)) {
        setEditingStoryId(null);
        setStoryForm(EMPTY_STORY);
      }
      showToast("Story deleted.");
      await loadAllAdminData();
      refreshSiteData();
    } catch (err) {
      showToast(err.message, "error");
    }
  };

  // --- MUHURAT HANDLERS ---
  const handleSaveMuhurat = async (e) => {
    e.preventDefault();
    try {
      if (editingMuhuratId !== null) {
        await adminFetch(`/api/admin/content/muhurats/${editingMuhuratId}`, {
          method: "PUT",
          body: JSON.stringify(muhuratForm)
        });
        showToast("Shubh Muhurat updated!");
      } else {
        await adminFetch("/api/admin/content/muhurats", {
          method: "POST",
          body: JSON.stringify(muhuratForm)
        });
        showToast("New Shubh Muhurat added!");
      }
      setMuhuratForm(EMPTY_MUHURAT);
      setEditingMuhuratId(null);
      await loadAllAdminData();
      refreshSiteData();
    } catch (err) {
      showToast(err.message, "error");
    }
  };

  const handleDeleteMuhurat = async (id) => {
    if (!window.confirm("Delete this Shubh Muhurat date?")) return;
    try {
      await adminFetch(`/api/admin/content/muhurats/${id}`, { method: "DELETE" });
      if (String(editingMuhuratId) === String(id)) {
        setEditingMuhuratId(null);
        setMuhuratForm(EMPTY_MUHURAT);
      }
      showToast("Muhurat deleted.");
      await loadAllAdminData();
      refreshSiteData();
    } catch (err) {
      showToast(err.message, "error");
    }
  };

  // --- SITE CONTENT & PACKAGES HANDLERS ---
  const handleSaveSiteContent = async (e) => {
    e.preventDefault();
    if (isLocalFilePath(siteDraft.hero?.image)) {
      showToast("Hero image uses a local file path. Please click 'Upload Image' instead.", "error");
      return;
    }
    if ((siteDraft.categories || []).some((c) => isLocalFilePath(c.image))) {
      showToast("A category card uses a local file path. Please click 'Upload Image' instead.", "error");
      return;
    }
    try {
      const normalizedSite = {
        ...siteDraft,
        hero: {
          ...(siteDraft.hero || {}),
          image: normalizeImageSrc(siteDraft.hero?.image || "")
        },
        categories: (siteDraft.categories || []).map((c) => ({
          ...c,
          image: normalizeImageSrc(c.image || "")
        }))
      };
      await adminFetch("/api/admin/content/site", {
        method: "PUT",
        body: JSON.stringify(normalizedSite)
      });
      showToast("Home & site page content saved!");
      await loadAllAdminData();
      refreshSiteData();
    } catch (err) {
      showToast(err.message, "error");
    }
  };

  const handleSavePackage = async (e) => {
    e.preventDefault();
    if (!packageForm.name.trim()) {
      showToast("Package name is required.", "error");
      return;
    }
    try {
      const payload = {
        ...packageForm,
        name: packageForm.name.trim(),
        price: Math.max(0, Number(packageForm.price) || 0),
        selections: Math.max(1, Number(packageForm.selections) || 1)
      };
      if (editingPackageId !== null) {
        await adminFetch(`/api/admin/content/packages/${editingPackageId}`, {
          method: "PUT",
          body: JSON.stringify(payload)
        });
        showToast("Package updated!");
      } else {
        await adminFetch("/api/admin/content/packages", {
          method: "POST",
          body: JSON.stringify(payload)
        });
        showToast("New package added!");
      }
      setPackageForm(EMPTY_PACKAGE);
      setEditingPackageId(null);
      await loadAllAdminData();
      refreshSiteData();
    } catch (err) {
      showToast(err.message, "error");
    }
  };

  const handleDeletePackage = async (id) => {
    if (!window.confirm("Delete this package?")) return;
    try {
      await adminFetch(`/api/admin/content/packages/${id}`, { method: "DELETE" });
      if (String(editingPackageId) === String(id)) {
        setEditingPackageId(null);
        setPackageForm(EMPTY_PACKAGE);
      }
      showToast("Package deleted.");
      await loadAllAdminData();
      refreshSiteData();
    } catch (err) {
      showToast(err.message, "error");
    }
  };

  const handleDeleteUser = async (u) => {
    if (!window.confirm(`Delete user "${u.name}" (${u.email}) and their wedding plan?`)) return;
    try {
      await adminFetch(`/api/admin/users/${u.id}`, { method: "DELETE" });
      showToast("User deleted.");
      await loadAllAdminData();
    } catch (err) {
      showToast(err.message, "error");
    }
  };

  // Styles shared across Admin Panel
  const inputStyle = {
    width: "100%",
    padding: "10px 12px",
    borderRadius: "8px",
    border: "1px solid #DDD2CA",
    fontSize: "0.9rem",
    background: "#FFFFFF",
    color: "#22101F",
    boxSizing: "border-box"
  };

  const labelStyle = {
    display: "block",
    fontSize: "0.78rem",
    fontWeight: 700,
    color: "#533A4E",
    marginBottom: "5px",
    textTransform: "uppercase",
    letterSpacing: "0.4px"
  };

  const cardStyle = {
    background: "#FFFFFF",
    borderRadius: "14px",
    border: "1px solid #EBE2DB",
    padding: "22px",
    boxShadow: "0 4px 16px rgba(42, 8, 38, 0.05)"
  };

  if (!authChecked) {
    return (
      <div style={{ minHeight: "100vh", display: "grid", placeItems: "center", background: "#1A0419", color: "#F6E2B3" }}>
        Verifying secure access...
      </div>
    );
  }

  // ========================================================
  // HIDDEN ADMIN LOGIN GATE (Single Fixed ID & Password)
  // ========================================================
  if (!token) {
    return (
      <div
        style={{
          minHeight: "100vh",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          padding: "24px",
          background: "linear-gradient(155deg, #160315 0%, #2E0A2A 50%, #4C1544 100%)",
          fontFamily: "'Hanken Grotesk', system-ui, sans-serif"
        }}
      >
        <div
          style={{
            width: "100%",
            maxWidth: "420px",
            background: "#FFFFFF",
            borderRadius: "18px",
            padding: "36px 32px",
            boxShadow: "0 24px 60px rgba(0, 0, 0, 0.45)",
            border: "1px solid rgba(232, 171, 48, 0.35)"
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: "12px", marginBottom: "22px" }}>
            <Arch tone="gold" className="mini" />
            <div>
              <h1 style={{ margin: 0, fontFamily: "'Fraunces', serif", fontSize: "1.4rem", fontWeight: 700, color: "#2E0A2A" }}>
                SubhVivah
              </h1>
              <div style={{ fontSize: "0.7rem", fontWeight: 700, letterSpacing: "1.6px", color: "#B87E14", textTransform: "uppercase" }}>
                Restricted Admin Console
              </div>
            </div>
          </div>

          <p style={{ margin: "0 0 20px", fontSize: "0.88rem", color: "#6D5B69", lineHeight: 1.5 }}>
            Authorized administrator access only. Sign in with your master credentials to manage website content and database records.
          </p>

          {loginError && (
            <div
              role="alert"
              aria-live="assertive"
              style={{
                background: "#FEF2F2",
                border: "1px solid #FECACA",
                color: "#B91C1C",
                padding: "10px 12px",
                borderRadius: "8px",
                fontSize: "0.84rem",
                marginBottom: "16px",
                fontWeight: 500
              }}
            >
              {loginError}
            </div>
          )}

          <form onSubmit={handleAdminLogin} style={{ display: "flex", flexDirection: "column", gap: "14px" }}>
            <div>
              <label style={labelStyle}>Admin ID</label>
              <input
                type="email"
                required
                autoComplete="username"
                placeholder="Enter admin email"
                value={loginEmail}
                onChange={(e) => setLoginEmail(e.target.value)}
                style={inputStyle}
              />
            </div>

            <div>
              <label style={labelStyle}>Password</label>
              <div style={{ position: "relative" }}>
                <input
                  type={showPass ? "text" : "password"}
                  required
                  autoComplete="current-password"
                  placeholder="Enter admin password"
                  value={loginPassword}
                  onChange={(e) => setLoginPassword(e.target.value)}
                  style={{ ...inputStyle, paddingRight: "62px" }}
                />
                <button
                  type="button"
                  onClick={() => setShowPass((v) => !v)}
                  style={{
                    position: "absolute",
                    right: "10px",
                    top: "50%",
                    transform: "translateY(-50%)",
                    background: "none",
                    border: "none",
                    color: "#6D5B69",
                    fontSize: "0.78rem",
                    fontWeight: 700,
                    cursor: "pointer"
                  }}
                >
                  {showPass ? "Hide" : "Show"}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={loginLoading}
              style={{
                marginTop: "6px",
                padding: "12px 16px",
                borderRadius: "10px",
                border: "none",
                background: "linear-gradient(135deg, #4C1544, #2E0A2A)",
                color: "#F8DE9C",
                fontWeight: 700,
                fontSize: "0.95rem",
                cursor: loginLoading ? "not-allowed" : "pointer",
                opacity: loginLoading ? 0.7 : 1
              }}
            >
              {loginLoading ? "Authenticating..." : "Sign In to Admin Panel"}
            </button>
          </form>

          <div style={{ marginTop: "18px", textAlign: "center" }}>
            <a href="/#/" style={{ fontSize: "0.82rem", color: "#6D5B69", fontWeight: 600, textDecoration: "none" }}>
              ← Back to SubhVivah Website
            </a>
          </div>
        </div>
      </div>
    );
  }

  const filteredUsers = users.filter((u) => {
    const q = userSearch.trim().toLowerCase();
    if (!q) return true;
    return (
      (u.name || "").toLowerCase().includes(q) ||
      (u.email || "").toLowerCase().includes(q) ||
      (u.weddingDetails?.city || "").toLowerCase().includes(q)
    );
  });

  // ========================================================
  // AUTHENTICATED ADMIN CMS DASHBOARD
  // ========================================================
  return (
    <div style={{ minHeight: "100vh", background: "#F7F3EF", fontFamily: "'Hanken Grotesk', system-ui, sans-serif", color: "#22101F" }}>
      {/* Top Bar */}
      <header
        style={{
          background: "linear-gradient(135deg, #1E051D 0%, #3F1039 100%)",
          color: "#FFFFFF",
          padding: "14px 28px",
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          flexWrap: "wrap",
          gap: "12px",
          position: "sticky",
          top: 0,
          zIndex: 50,
          boxShadow: "0 4px 18px rgba(0,0,0,0.22)"
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
          <Arch tone="gold" className="mini" />
          <div>
            <div style={{ fontFamily: "'Fraunces', serif", fontSize: "1.2rem", fontWeight: 700, color: "#FFFFFF" }}>
              SubhVivah Admin CMS
            </div>
            <div style={{ fontSize: "0.72rem", color: "#E8C36A", letterSpacing: "0.8px" }}>
              BACKEND CONTENT &amp; DATABASE CONTROL · {adminEmail}
            </div>
          </div>
        </div>

        <div style={{ display: "flex", alignItems: "center", gap: "10px", flexWrap: "wrap" }}>
          {overview?.dbMode && (
            <span
              style={{
                padding: "5px 10px",
                borderRadius: "999px",
                fontSize: "0.74rem",
                fontWeight: 700,
                background: overview.dbMode === "mongodb-atlas" ? "rgba(22, 163, 74, 0.2)" : "rgba(234, 179, 8, 0.2)",
                color: overview.dbMode === "mongodb-atlas" ? "#86EFAC" : "#FDE047",
                border: `1px solid ${overview.dbMode === "mongodb-atlas" ? "rgba(134, 239, 172, 0.4)" : "rgba(253, 224, 71, 0.4)"}`
              }}
              title={
                overview.dbMode === "mongodb-atlas"
                  ? "Connected live to MongoDB Atlas cloud database"
                  : "MongoDB Atlas IP not whitelisted — persisting locally in backend/data/local-db.json"
              }
            >
              {overview.dbMode === "mongodb-atlas" ? "● MongoDB Atlas Live" : "● Local DB (Whitelist Atlas IP)"}
            </span>
          )}
          <button
            onClick={loadAllAdminData}
            style={{
              padding: "7px 14px",
              borderRadius: "8px",
              border: "1px solid rgba(232, 195, 106, 0.45)",
              background: "rgba(255,255,255,0.08)",
              color: "#F6E2B3",
              fontSize: "0.82rem",
              fontWeight: 600,
              cursor: "pointer"
            }}
          >
            {loadingData ? "Syncing..." : "Refresh DB"}
          </button>
          <a
            href="/#/"
            target="_blank"
            rel="noreferrer"
            style={{
              padding: "7px 14px",
              borderRadius: "8px",
              background: "#E8AB30",
              color: "#2E0A2A",
              textDecoration: "none",
              fontSize: "0.82rem",
              fontWeight: 700
            }}
          >
            View Live Website ↗
          </a>
          <button
            onClick={handleAdminLogout}
            style={{
              padding: "7px 14px",
              borderRadius: "8px",
              border: "1px solid rgba(255,255,255,0.25)",
              background: "transparent",
              color: "#FFFFFF",
              fontSize: "0.82rem",
              fontWeight: 600,
              cursor: "pointer"
            }}
          >
            Sign Out
          </button>
        </div>
      </header>

      {/* Toast Notification */}
      {toast && (
        <div
          style={{
            position: "fixed",
            bottom: "24px",
            right: "24px",
            zIndex: 999,
            padding: "12px 18px",
            borderRadius: "10px",
            background: toast.type === "error" ? "#B91C1C" : "#14532D",
            color: "#FFFFFF",
            fontWeight: 600,
            fontSize: "0.88rem",
            boxShadow: "0 10px 30px rgba(0,0,0,0.25)"
          }}
        >
          {toast.msg}
        </div>
      )}

      {/* Tabs Navigation */}
      <div style={{ background: "#FFFFFF", borderBottom: "1px solid #E7DDD6", padding: "0 28px" }}>
        <div style={{ maxWidth: "1280px", margin: "0 auto", display: "flex", gap: "4px", flexWrap: "wrap" }}>
          {[
            { id: "overview", label: "Overview" },
            { id: "users", label: `Users & Logins (${users.length})` },
            { id: "vendors", label: `Vendors (${vendors.length})` },
            { id: "stories", label: `Real Stories (${content?.stories?.length || 0})` },
            { id: "muhurats", label: `Shubh Muhurats (${content?.muhurats?.length || 0})` },
            { id: "site", label: "Home & Packages CMS" }
          ].map((item) => {
            const active = tab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => setTab(item.id)}
                style={{
                  padding: "13px 14px",
                  border: "none",
                  borderBottom: active ? "3px solid #4C1544" : "3px solid transparent",
                  background: "transparent",
                  color: active ? "#4C1544" : "#6D5B69",
                  fontWeight: active ? 700 : 600,
                  fontSize: "0.86rem",
                  cursor: "pointer",
                  whiteSpace: "nowrap"
                }}
              >
                {item.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Main Content Container */}
      <main style={{ maxWidth: "1280px", margin: "0 auto", padding: "24px 28px 60px" }}>
        {/* ================= TAB 1: OVERVIEW ================= */}
        {tab === "overview" && (
          <div style={{ display: "flex", flexDirection: "column", gap: "22px" }}>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))", gap: "16px" }}>
              {[
                { label: "Registered Users", value: overview?.stats?.totalUsers ?? users.length, accent: "#4C1544" },
                { label: "Total User Logins", value: overview?.stats?.totalLogins ?? 0, accent: "#166050" },
                { label: "Live Vendors", value: overview?.stats?.totalVendors ?? vendors.length, accent: "#B87E14" },
                { label: "Real Stories", value: overview?.stats?.totalStories ?? 0, accent: "#9B1C31" },
                { label: "Shubh Muhurats", value: overview?.stats?.totalMuhurats ?? 0, accent: "#4338CA" },
                { label: "VIP Concierge Requests", value: overview?.stats?.vipRequests ?? 0, accent: "#0F766E" }
              ].map((stat) => (
                <div key={stat.label} style={{ ...cardStyle, borderTop: `4px solid ${stat.accent}` }}>
                  <div style={{ fontSize: "0.78rem", color: "#6D5B69", fontWeight: 700, textTransform: "uppercase" }}>
                    {stat.label}
                  </div>
                  <div style={{ fontSize: "2rem", fontWeight: 700, color: stat.accent, marginTop: "6px" }}>
                    {stat.value}
                  </div>
                </div>
              ))}
            </div>

            <div style={cardStyle}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "14px" }}>
                <h3 style={{ margin: 0, color: "#2E0A2A" }}>
                  Recent User Login Activity ({overview?.dbMode === "mongodb-atlas" ? "MongoDB Atlas" : "Local JSON DB"})
                </h3>
                <button
                  onClick={() => setTab("users")}
                  style={{ background: "none", border: "none", color: "#4C1544", fontWeight: 700, cursor: "pointer" }}
                >
                  View All Users →
                </button>
              </div>
              {(!overview?.recentUsers || overview.recentUsers.length === 0) ? (
                <p style={{ color: "#6D5B69", margin: 0 }}>No registered users yet. When users sign up or log in, their records appear here immediately.</p>
              ) : (
                <div style={{ overflowX: "auto" }}>
                  <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "0.88rem" }}>
                    <thead>
                      <tr style={{ textAlign: "left", borderBottom: "2px solid #EFE7E1", color: "#6D5B69" }}>
                        <th style={{ padding: "10px 8px" }}>Name</th>
                        <th style={{ padding: "10px 8px" }}>Email</th>
                        <th style={{ padding: "10px 8px" }}>Role</th>
                        <th style={{ padding: "10px 8px" }}>City</th>
                        <th style={{ padding: "10px 8px" }}>Logins</th>
                        <th style={{ padding: "10px 8px" }}>Last Login</th>
                      </tr>
                    </thead>
                    <tbody>
                      {overview.recentUsers.map((u) => (
                        <tr key={u.id} style={{ borderBottom: "1px solid #F3ECE7" }}>
                          <td style={{ padding: "10px 8px", fontWeight: 600 }}>{u.name}</td>
                          <td style={{ padding: "10px 8px" }}>{u.email}</td>
                          <td style={{ padding: "10px 8px", textTransform: "capitalize" }}>{u.role}</td>
                          <td style={{ padding: "10px 8px" }}>{u.city}</td>
                          <td style={{ padding: "10px 8px", fontWeight: 700, color: "#166050" }}>{u.loginCount}</td>
                          <td style={{ padding: "10px 8px", color: "#6D5B69" }}>{fmtDateTime(u.lastLoginAt)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
        )}

        {/* ================= TAB 2: USERS & LOGINS ================= */}
        {tab === "users" && (
          <div style={cardStyle}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "12px", marginBottom: "18px" }}>
              <div>
                <h2 style={{ margin: 0, color: "#2E0A2A" }}>Registered Users &amp; Login Database</h2>
                <p style={{ margin: "4px 0 0", fontSize: "0.86rem", color: "#6D5B69" }}>
                  Every user registration, login timestamp, and synced wedding plan stored in {overview?.dbMode === "mongodb-atlas" ? "MongoDB Atlas" : "the persistent local database"}.
                </p>
              </div>
              <input
                type="text"
                placeholder="Search by name, email, or city..."
                value={userSearch}
                onChange={(e) => setUserSearch(e.target.value)}
                style={{ ...inputStyle, maxWidth: "280px" }}
              />
            </div>

            {filteredUsers.length === 0 ? (
              <p style={{ color: "#6D5B69" }}>No users found.</p>
            ) : (
              <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
                {filteredUsers.map((u) => {
                  const expanded = expandedUserId === u.id;
                  return (
                    <div
                      key={u.id}
                      style={{
                        border: "1px solid #EAE0D8",
                        borderRadius: "10px",
                        padding: "14px 16px",
                        background: "#FCF9F7"
                      }}
                    >
                      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "12px" }}>
                        <div>
                          <div style={{ display: "flex", alignItems: "center", gap: "8px", flexWrap: "wrap" }}>
                            <strong style={{ fontSize: "1rem", color: "#2E0A2A" }}>{u.name}</strong>
                            <span style={{ fontSize: "0.75rem", padding: "2px 8px", borderRadius: "999px", background: "#EFE4EC", color: "#4C1544", fontWeight: 700, textTransform: "uppercase" }}>
                              {u.role}
                            </span>
                            {u.planSummary?.conciergeRequested && (
                              <span style={{ fontSize: "0.74rem", padding: "2px 8px", borderRadius: "999px", background: "#FEF3C7", color: "#92400E", fontWeight: 700 }}>
                                VIP Concierge Requested
                              </span>
                            )}
                          </div>
                          <div style={{ fontSize: "0.85rem", color: "#533A4E", marginTop: "3px" }}>
                            {u.email} · Joined: {fmtDateTime(u.createdAt)} ·{" "}
                            <b>
                              {u.loginCount} {u.loginCount === 1 ? "login" : "logins"}
                            </b>{" "}
                            · Last: {fmtDateTime(u.lastLoginAt)}
                          </div>
                          {u.planSummary && (
                            <div style={{ fontSize: "0.82rem", color: "#6D5B69", marginTop: "5px" }}>
                              Plan: <b>{u.planSummary.couple}</b> ({u.planSummary.city}, {u.planSummary.theme}, Budget {inr(u.planSummary.budget)}) ·{" "}
                              {u.planSummary.eventsCount} events · {u.planSummary.guestsCount} guests · {u.planSummary.quotesCount} quotes
                            </div>
                          )}
                        </div>

                        <div style={{ display: "flex", gap: "8px" }}>
                          <button
                            onClick={() => setExpandedUserId(expanded ? null : u.id)}
                            style={{ padding: "6px 12px", borderRadius: "8px", border: "1px solid #D5C8BF", background: "#FFFFFF", cursor: "pointer", fontSize: "0.8rem", fontWeight: 600 }}
                          >
                            {expanded ? "Hide History" : `Login History (${u.loginHistory?.length || 0})`}
                          </button>
                          <button
                            onClick={() => handleDeleteUser(u)}
                            style={{ padding: "6px 12px", borderRadius: "8px", border: "1px solid #FECACA", background: "#FEF2F2", color: "#B91C1C", cursor: "pointer", fontSize: "0.8rem", fontWeight: 600 }}
                          >
                            Delete
                          </button>
                        </div>
                      </div>

                      {expanded && (
                        <div style={{ marginTop: "12px", paddingTop: "10px", borderTop: "1px dashed #DFD3CA" }}>
                          <div style={{ fontSize: "0.78rem", fontWeight: 700, color: "#533A4E", marginBottom: "6px" }}>
                            RECENT LOGIN LOGS
                          </div>
                          {(!u.loginHistory || u.loginHistory.length === 0) ? (
                            <div style={{ fontSize: "0.82rem", color: "#6D5B69" }}>No individual login entries recorded yet.</div>
                          ) : (
                            <div style={{ display: "flex", flexDirection: "column", gap: "4px", fontSize: "0.8rem", color: "#533A4E" }}>
                              {u.loginHistory.map((h, i) => (
                                <div key={i}>
                                  • <b>{fmtDateTime(h.loggedInAt)}</b> — IP: {h.ip || "local"} — {h.userAgent?.slice(0, 75) || "Browser"}
                                </div>
                              ))}
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* ================= TAB 3: VENDORS CRUD ================= */}
        {tab === "vendors" && (
          <div className="admin-split-grid">
            <form onSubmit={handleSaveVendor} style={{ ...cardStyle, display: "flex", flexDirection: "column", gap: "12px" }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                <h3 style={{ margin: 0, color: "#2E0A2A" }}>
                  {editingVendorId !== null ? `Edit Vendor #${editingVendorId}` : "Add New Vendor"}
                </h3>
                {editingVendorId !== null && (
                  <button
                    type="button"
                    onClick={() => {
                      setEditingVendorId(null);
                      setVendorForm(EMPTY_VENDOR);
                    }}
                    style={{ background: "none", border: "none", color: "#B91C1C", fontWeight: 700, cursor: "pointer", fontSize: "0.82rem" }}
                  >
                    Cancel Edit
                  </button>
                )}
              </div>

              <div>
                <label style={labelStyle}>Vendor Name *</label>
                <input required value={vendorForm.name} onChange={(e) => setVendorForm({ ...vendorForm, name: e.target.value })} style={inputStyle} placeholder="e.g. Umaid Heritage Haveli" />
              </div>

              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "10px" }}>
                <div>
                  <label style={labelStyle}>Category</label>
                  <select value={vendorForm.cat} onChange={(e) => setVendorForm({ ...vendorForm, cat: e.target.value })} style={inputStyle}>
                    {["Venue", "Catering", "Decor", "Photography"].map((c) => <option key={c} value={c}>{c}</option>)}
                  </select>
                </div>
                <div>
                  <label style={labelStyle}>City *</label>
                  <input required value={vendorForm.city} onChange={(e) => setVendorForm({ ...vendorForm, city: e.target.value })} style={inputStyle} placeholder="e.g. Jaipur" />
                </div>
              </div>

              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: "10px" }}>
                <div>
                  <label style={labelStyle}>Base Price (₹) *</label>
                  <input type="number" required value={vendorForm.base} onChange={(e) => setVendorForm({ ...vendorForm, base: e.target.value })} style={inputStyle} placeholder="e.g. 250000" />
                </div>
                <div>
                  <label style={labelStyle}>Rating</label>
                  <input type="number" step="0.1" min="1" max="5" value={vendorForm.rating} onChange={(e) => setVendorForm({ ...vendorForm, rating: e.target.value })} style={inputStyle} placeholder="e.g. 4.8" />
                </div>
                <div>
                  <label style={labelStyle}>Experience</label>
                  <input value={vendorForm.exp} onChange={(e) => setVendorForm({ ...vendorForm, exp: e.target.value })} style={inputStyle} placeholder="e.g. 8+ yrs" />
                </div>
              </div>

              <div>
                <label style={labelStyle}>Tagline</label>
                <input value={vendorForm.tagline} onChange={(e) => setVendorForm({ ...vendorForm, tagline: e.target.value })} style={inputStyle} placeholder="Short editorial description" />
              </div>

              <ImageUploadField
                label="Vendor Image (Upload or URL / Path)"
                value={vendorForm.image}
                onChange={(val) => setVendorForm({ ...vendorForm, image: val })}
                placeholder="/images/vendors/rang-mahal.jpg or https://..."
                inputStyle={inputStyle}
                labelStyle={labelStyle}
                onErrorToast={showToast}
              />

              <div>
                <label style={labelStyle}>Themes (comma-separated)</label>
                <input value={vendorForm.themesText} onChange={(e) => setVendorForm({ ...vendorForm, themesText: e.target.value })} style={inputStyle} placeholder="e.g. Royal Heritage, Floral Pastel" />
              </div>

              <div>
                <label style={labelStyle}>Verified Audit Points (comma-separated)</label>
                <input value={vendorForm.verifiedPointsText} onChange={(e) => setVendorForm({ ...vendorForm, verifiedPointsText: e.target.value })} style={inputStyle} placeholder="e.g. Studio Audited, Fixed-Price Guarantee" />
              </div>

              <div>
                <label style={labelStyle}>Packages (1 per line: Name | Price | Description)</label>
                <textarea rows={3} value={vendorForm.packagesText} onChange={(e) => setVendorForm({ ...vendorForm, packagesText: e.target.value })} style={{ ...inputStyle, fontFamily: "inherit" }} placeholder={"Standard Package | 250000 | Full day service\nRoyal Package | 450000 | Multi-day luxury coverage"} />
              </div>

              <label style={{ display: "flex", alignItems: "center", gap: "8px", fontSize: "0.86rem", fontWeight: 600, cursor: "pointer" }}>
                <input type="checkbox" checked={vendorForm.verified} onChange={(e) => setVendorForm({ ...vendorForm, verified: e.target.checked })} />
                <span>SubhVivah Verified™ Partner</span>
              </label>

              <button
                type="submit"
                style={{
                  padding: "11px 16px",
                  borderRadius: "10px",
                  border: "none",
                  background: "#4C1544",
                  color: "#F8DE9C",
                  fontWeight: 700,
                  cursor: "pointer"
                }}
              >
                {editingVendorId !== null ? "Update Vendor" : "Publish Vendor to Website"}
              </button>
            </form>

            <div style={cardStyle}>
              <h3 style={{ margin: "0 0 14px", color: "#2E0A2A" }}>Live Vendors ({vendors.length})</h3>
              <div style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
                {vendors.map((v) => (
                  <div
                    key={v._id || v.vendorId}
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "center",
                      gap: "12px",
                      padding: "12px 14px",
                      borderRadius: "10px",
                      border: "1px solid #EAE0D8",
                      background: "#FCF9F7"
                    }}
                  >
                    <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
                      {normalizeImageSrc(v.image) ? (
                        <img
                          src={normalizeImageSrc(v.image)}
                          alt={v.name}
                          onError={(e) => {
                            e.currentTarget.style.display = "none";
                          }}
                          style={{ width: "54px", height: "54px", borderRadius: "8px", objectFit: "cover", flexShrink: 0 }}
                        />
                      ) : (
                        <div
                          style={{
                            width: "54px",
                            height: "54px",
                            borderRadius: "8px",
                            background: "#EFE4EC",
                            color: "#4C1544",
                            display: "grid",
                            placeItems: "center",
                            fontWeight: 700,
                            fontSize: "0.9rem",
                            flexShrink: 0
                          }}
                        >
                          {(v.name || "SV").split(" ").map((w) => w[0]).slice(0, 2).join("")}
                        </div>
                      )}
                      <div>
                        <div style={{ fontWeight: 700, color: "#2E0A2A" }}>
                          #{v.vendorId} · {v.name} {v.verified && <span style={{ color: "#166050", fontSize: "0.76rem" }}>✓ Verified</span>}
                        </div>
                        <div style={{ fontSize: "0.82rem", color: "#6D5B69" }}>
                          {v.cat} · {v.city} · ★ {v.rating} · {v.cat === "Catering" ? `₹${v.base}/plate` : inr(v.base)}
                        </div>
                      </div>
                    </div>
                    <div style={{ display: "flex", gap: "8px", flexShrink: 0 }}>
                      <button
                        onClick={() => handleEditVendor(v)}
                        style={{ padding: "6px 12px", borderRadius: "8px", border: "1px solid #D5C8BF", background: "#FFFFFF", cursor: "pointer", fontSize: "0.8rem", fontWeight: 600 }}
                      >
                        Edit
                      </button>
                      <button
                        onClick={() => handleDeleteVendor(v)}
                        style={{ padding: "6px 12px", borderRadius: "8px", border: "1px solid #FECACA", background: "#FEF2F2", color: "#B91C1C", cursor: "pointer", fontSize: "0.8rem", fontWeight: 600 }}
                      >
                        Delete
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* ================= TAB 4: REAL STORIES CRUD ================= */}
        {tab === "stories" && (
          <div className="admin-split-grid">
            <form onSubmit={handleSaveStory} style={{ ...cardStyle, display: "flex", flexDirection: "column", gap: "12px" }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                <h3 style={{ margin: 0, color: "#2E0A2A" }}>
                  {editingStoryId !== null ? "Edit Wedding Story" : "Add Real Wedding Story"}
                </h3>
                {editingStoryId !== null && (
                  <button type="button" onClick={() => { setEditingStoryId(null); setStoryForm(EMPTY_STORY); }} style={{ background: "none", border: "none", color: "#B91C1C", fontWeight: 700, cursor: "pointer" }}>
                    Cancel
                  </button>
                )}
              </div>

              <div>
                <label style={labelStyle}>Couple Name *</label>
                <input required value={storyForm.couple} onChange={(e) => setStoryForm({ ...storyForm, couple: e.target.value })} style={inputStyle} placeholder="e.g. Kritika & Aarav" />
              </div>

              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "10px" }}>
                <div>
                  <label style={labelStyle}>City</label>
                  <input value={storyForm.city} onChange={(e) => setStoryForm({ ...storyForm, city: e.target.value })} style={inputStyle} placeholder="e.g. Jaipur" />
                </div>
                <div>
                  <label style={labelStyle}>Venue</label>
                  <input value={storyForm.venue} onChange={(e) => setStoryForm({ ...storyForm, venue: e.target.value })} style={inputStyle} placeholder="e.g. Rang Mahal Palace" />
                </div>
              </div>

              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "10px" }}>
                <div>
                  <label style={labelStyle}>Theme</label>
                  <input value={storyForm.theme} onChange={(e) => setStoryForm({ ...storyForm, theme: e.target.value })} style={inputStyle} placeholder="e.g. Royal Heritage" />
                </div>
                <div>
                  <label style={labelStyle}>Date Label</label>
                  <input value={storyForm.date} onChange={(e) => setStoryForm({ ...storyForm, date: e.target.value })} style={inputStyle} placeholder="e.g. December 2026" />
                </div>
              </div>

              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "10px" }}>
                <div>
                  <label style={labelStyle}>Guests</label>
                  <input type="number" value={storyForm.guests} onChange={(e) => setStoryForm({ ...storyForm, guests: e.target.value })} style={inputStyle} placeholder="e.g. 300" />
                </div>
                <div>
                  <label style={labelStyle}>Spend Tier</label>
                  <input value={storyForm.spendTier} onChange={(e) => setStoryForm({ ...storyForm, spendTier: e.target.value })} style={inputStyle} placeholder="e.g. ₹28L" />
                </div>
              </div>

              <div>
                <label style={labelStyle}>Quote *</label>
                <textarea rows={3} required value={storyForm.quote} onChange={(e) => setStoryForm({ ...storyForm, quote: e.target.value })} style={{ ...inputStyle, fontFamily: "inherit" }} placeholder="Share couple's experience..." />
              </div>

              <ImageUploadField
                label="Story Image (Upload or URL / Path)"
                value={storyForm.image}
                onChange={(val) => setStoryForm({ ...storyForm, image: val })}
                placeholder="/images/stories/tanvi-siddharth.jpg or https://..."
                inputStyle={inputStyle}
                labelStyle={labelStyle}
                onErrorToast={showToast}
              />

              <div>
                <label style={labelStyle}>Vendors Used (comma-separated)</label>
                <input value={storyForm.vendorsUsedText} onChange={(e) => setStoryForm({ ...storyForm, vendorsUsedText: e.target.value })} style={inputStyle} placeholder="e.g. Rang Mahal Palace, Frame Stories" />
              </div>

              <button type="submit" style={{ padding: "11px 16px", borderRadius: "10px", border: "none", background: "#4C1544", color: "#F8DE9C", fontWeight: 700, cursor: "pointer" }}>
                {editingStoryId !== null ? "Update Story" : "Publish Story"}
              </button>
            </form>

            <div style={cardStyle}>
              <h3 style={{ margin: "0 0 14px", color: "#2E0A2A" }}>Published Real Wedding Stories</h3>
              <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
                {(content?.stories || []).map((st) => (
                  <div key={st.id} style={{ padding: "14px", borderRadius: "10px", border: "1px solid #EAE0D8", background: "#FCF9F7" }}>
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: "10px" }}>
                      <div>
                        <strong style={{ color: "#2E0A2A" }}>{st.couple}</strong> · <span style={{ fontSize: "0.84rem", color: "#6D5B69" }}>{st.venue}, {st.city} ({st.date})</span>
                        <p style={{ margin: "6px 0", fontSize: "0.86rem", fontStyle: "italic", color: "#432E3F" }}>"{st.quote}"</p>
                        <div style={{ fontSize: "0.78rem", color: "#6D5B69" }}>{st.theme} · {st.guests} guests · {st.spendTier}</div>
                      </div>
                      <div style={{ display: "flex", gap: "6px" }}>
                        <button onClick={() => handleEditStory(st)} style={{ padding: "6px 10px", borderRadius: "8px", border: "1px solid #D5C8BF", background: "#FFF", cursor: "pointer", fontSize: "0.78rem", fontWeight: 600 }}>Edit</button>
                        <button onClick={() => handleDeleteStory(st.id)} style={{ padding: "6px 10px", borderRadius: "8px", border: "1px solid #FECACA", background: "#FEF2F2", color: "#B91C1C", cursor: "pointer", fontSize: "0.78rem", fontWeight: 600 }}>Delete</button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* ================= TAB 5: SHUBH MUHURATS CRUD ================= */}
        {tab === "muhurats" && (
          <div className="admin-split-grid">
            <form onSubmit={handleSaveMuhurat} style={{ ...cardStyle, display: "flex", flexDirection: "column", gap: "12px" }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                <h3 style={{ margin: 0, color: "#2E0A2A" }}>
                  {editingMuhuratId !== null ? "Edit Shubh Muhurat" : "Add Shubh Muhurat Date"}
                </h3>
                {editingMuhuratId !== null && (
                  <button type="button" onClick={() => { setEditingMuhuratId(null); setMuhuratForm(EMPTY_MUHURAT); }} style={{ background: "none", border: "none", color: "#B91C1C", fontWeight: 700, cursor: "pointer" }}>
                    Cancel
                  </button>
                )}
              </div>

              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "10px" }}>
                <div>
                  <label style={labelStyle}>Date (YYYY-MM-DD)</label>
                  <input
                    type="date"
                    required
                    value={muhuratForm.date}
                    onChange={(e) => {
                      const nextDate = e.target.value;
                      let nextDay = muhuratForm.day;
                      if (/^\d{4}-\d{2}-\d{2}$/.test(nextDate)) {
                        const [y, m, d] = nextDate.split("-").map(Number);
                        const dt = new Date(y, m - 1, d);
                        if (!Number.isNaN(dt.getTime())) {
                          nextDay = dt.toLocaleDateString("en-US", { weekday: "long" });
                        }
                      }
                      setMuhuratForm({ ...muhuratForm, date: nextDate, day: nextDay });
                    }}
                    style={inputStyle}
                  />
                </div>
                <div>
                  <label style={labelStyle}>Day</label>
                  <input value={muhuratForm.day} onChange={(e) => setMuhuratForm({ ...muhuratForm, day: e.target.value })} style={inputStyle} placeholder="Auto-filled from date" />
                </div>
              </div>

              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "10px" }}>
                <div>
                  <label style={labelStyle}>Nakshatra</label>
                  <input value={muhuratForm.nakshatra} onChange={(e) => setMuhuratForm({ ...muhuratForm, nakshatra: e.target.value })} style={inputStyle} placeholder="e.g. Rohini Nakshatra" />
                </div>
                <div>
                  <label style={labelStyle}>Tithi</label>
                  <input value={muhuratForm.tithi} onChange={(e) => setMuhuratForm({ ...muhuratForm, tithi: e.target.value })} style={inputStyle} placeholder="e.g. Shukla Tritiya" />
                </div>
              </div>

              <div>
                <label style={labelStyle}>Muhurat Timing</label>
                <input value={muhuratForm.muhuratTime} onChange={(e) => setMuhuratForm({ ...muhuratForm, muhuratTime: e.target.value })} style={inputStyle} placeholder="e.g. 06:30 PM - 11:45 PM" />
              </div>

              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "10px" }}>
                <div>
                  <label style={labelStyle}>Season Badge</label>
                  <input value={muhuratForm.season} onChange={(e) => setMuhuratForm({ ...muhuratForm, season: e.target.value })} style={inputStyle} placeholder="e.g. Summer Auspicious" />
                </div>
                <div>
                  <label style={labelStyle}>Tag</label>
                  <input value={muhuratForm.tag} onChange={(e) => setMuhuratForm({ ...muhuratForm, tag: e.target.value })} style={inputStyle} placeholder="e.g. Auspicious Lagna" />
                </div>
              </div>

              <div>
                <label style={labelStyle}>Highlight Note</label>
                <input value={muhuratForm.highlight} onChange={(e) => setMuhuratForm({ ...muhuratForm, highlight: e.target.value })} style={inputStyle} placeholder="e.g. Ideal for Royal Courtyard & Evening Pheras" />
              </div>

              <button type="submit" style={{ padding: "11px 16px", borderRadius: "10px", border: "none", background: "#4C1544", color: "#F8DE9C", fontWeight: 700, cursor: "pointer" }}>
                {editingMuhuratId !== null ? "Update Muhurat" : "Add Muhurat Date"}
              </button>
            </form>

            <div style={cardStyle}>
              <h3 style={{ margin: "0 0 14px", color: "#2E0A2A" }}>Active Shubh Muhurat Calendar</h3>
              <div style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
                {(content?.muhurats || []).map((m) => (
                  <div key={m.id} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "12px", padding: "12px 14px", borderRadius: "10px", border: "1px solid #EAE0D8", background: "#FCF9F7" }}>
                    <div>
                      <strong style={{ color: "#2E0A2A" }}>{m.date} ({m.day})</strong> · <span style={{ color: "#B87E14", fontWeight: 700 }}>{m.nakshatra}</span>
                      <div style={{ fontSize: "0.82rem", color: "#533A4E" }}>{m.tithi} · {m.muhuratTime}</div>
                      <div style={{ fontSize: "0.78rem", color: "#6D5B69" }}>{m.season} — {m.highlight}</div>
                    </div>
                    <div style={{ display: "flex", gap: "6px", flexShrink: 0 }}>
                      <button
                        onClick={() => {
                          setEditingMuhuratId(m.id);
                          setMuhuratForm({
                            date: m.date || "",
                            day: m.day || "",
                            nakshatra: m.nakshatra || "",
                            tithi: m.tithi || "",
                            muhuratTime: m.muhuratTime || "",
                            season: m.season || "",
                            tag: m.tag || "",
                            highlight: m.highlight || ""
                          });
                        }}
                        style={{ padding: "6px 10px", borderRadius: "8px", border: "1px solid #D5C8BF", background: "#FFF", cursor: "pointer", fontSize: "0.78rem", fontWeight: 600 }}
                      >
                        Edit
                      </button>
                      <button onClick={() => handleDeleteMuhurat(m.id)} style={{ padding: "6px 10px", borderRadius: "8px", border: "1px solid #FECACA", background: "#FEF2F2", color: "#B91C1C", cursor: "pointer", fontSize: "0.78rem", fontWeight: 600 }}>
                        Delete
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* ================= TAB 6: HOME & PACKAGES CMS ================= */}
        {tab === "site" && (
          <div style={{ display: "flex", flexDirection: "column", gap: "22px" }}>
            <form onSubmit={handleSaveSiteContent} style={{ ...cardStyle, display: "flex", flexDirection: "column", gap: "18px" }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "10px" }}>
                <div>
                  <h3 style={{ margin: 0, color: "#2E0A2A" }}>Home Page &amp; Site Content Editor</h3>
                  <p style={{ margin: "4px 0 0", fontSize: "0.84rem", color: "#6D5B69" }}>
                    Update hero headlines, studio spotlight, VIP banner, and category cards directly from the backend.
                  </p>
                </div>
                <button type="submit" style={{ padding: "10px 18px", borderRadius: "10px", border: "none", background: "#4C1544", color: "#F8DE9C", fontWeight: 700, cursor: "pointer" }}>
                  Save All Home Changes
                </button>
              </div>

              <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))", gap: "14px" }}>
                <div>
                  <label style={labelStyle}>Hero Badge / Eyebrow</label>
                  <input value={siteDraft.hero?.eyebrow || ""} onChange={(e) => setSiteDraft({ ...siteDraft, hero: { ...siteDraft.hero, eyebrow: e.target.value } })} style={inputStyle} />
                </div>
                <div>
                  <label style={labelStyle}>Hero Title Line 1</label>
                  <input value={siteDraft.hero?.titleLine1 || ""} onChange={(e) => setSiteDraft({ ...siteDraft, hero: { ...siteDraft.hero, titleLine1: e.target.value } })} style={inputStyle} />
                </div>
                <div>
                  <label style={labelStyle}>Hero Highlight Text</label>
                  <input value={siteDraft.hero?.titleHighlight || ""} onChange={(e) => setSiteDraft({ ...siteDraft, hero: { ...siteDraft.hero, titleHighlight: e.target.value } })} style={inputStyle} />
                </div>
              </div>

              <ImageUploadField
                label="Hero Background Image (Upload or URL / Path)"
                value={siteDraft.hero?.image || ""}
                onChange={(val) => setSiteDraft({ ...siteDraft, hero: { ...siteDraft.hero, image: val } })}
                placeholder="/images/hero/hero-palace.jpg or https://..."
                inputStyle={inputStyle}
                labelStyle={labelStyle}
                onErrorToast={showToast}
              />

              <div>
                <label style={labelStyle}>Hero Subtitle</label>
                <textarea rows={2} value={siteDraft.hero?.subtitle || ""} onChange={(e) => setSiteDraft({ ...siteDraft, hero: { ...siteDraft.hero, subtitle: e.target.value } })} style={{ ...inputStyle, fontFamily: "inherit" }} />
              </div>

              <hr style={{ border: "none", borderTop: "1px solid #EFE7E1" }} />

              <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(260px, 1fr))", gap: "14px" }}>
                <div>
                  <label style={labelStyle}>Studio Spotlight Title</label>
                  <input value={siteDraft.studioSpotlight?.title || ""} onChange={(e) => setSiteDraft({ ...siteDraft, studioSpotlight: { ...siteDraft.studioSpotlight, title: e.target.value } })} style={inputStyle} />
                </div>
                <div>
                  <label style={labelStyle}>Studio Spotlight CTA Button</label>
                  <input value={siteDraft.studioSpotlight?.ctaText || ""} onChange={(e) => setSiteDraft({ ...siteDraft, studioSpotlight: { ...siteDraft.studioSpotlight, ctaText: e.target.value } })} style={inputStyle} />
                </div>
                <div>
                  <label style={labelStyle}>VIP Banner Title</label>
                  <input value={siteDraft.vipBanner?.title || ""} onChange={(e) => setSiteDraft({ ...siteDraft, vipBanner: { ...siteDraft.vipBanner, title: e.target.value } })} style={inputStyle} />
                </div>
                <div>
                  <label style={labelStyle}>VIP Banner CTA Button</label>
                  <input value={siteDraft.vipBanner?.ctaText || ""} onChange={(e) => setSiteDraft({ ...siteDraft, vipBanner: { ...siteDraft.vipBanner, ctaText: e.target.value } })} style={inputStyle} />
                </div>
                <div>
                  <label style={labelStyle}>Direct Phone Number (Footer)</label>
                  <input value={siteDraft.vipBanner?.phoneNumber || ""} onChange={(e) => setSiteDraft({ ...siteDraft, vipBanner: { ...siteDraft.vipBanner, phoneNumber: e.target.value } })} style={inputStyle} />
                </div>
              </div>

              <div>
                <label style={labelStyle}>Studio Spotlight Description</label>
                <textarea rows={2} value={siteDraft.studioSpotlight?.description || ""} onChange={(e) => setSiteDraft({ ...siteDraft, studioSpotlight: { ...siteDraft.studioSpotlight, description: e.target.value } })} style={{ ...inputStyle, fontFamily: "inherit" }} />
              </div>

              <div>
                <label style={labelStyle}>VIP Banner Description</label>
                <textarea rows={2} value={siteDraft.vipBanner?.description || ""} onChange={(e) => setSiteDraft({ ...siteDraft, vipBanner: { ...siteDraft.vipBanner, description: e.target.value } })} style={{ ...inputStyle, fontFamily: "inherit" }} />
              </div>

              <hr style={{ border: "none", borderTop: "1px solid #EFE7E1" }} />

              <div>
                <h4 style={{ margin: "0 0 10px", color: "#2E0A2A" }}>Home Category Cards</h4>
                <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(250px, 1fr))", gap: "12px" }}>
                  {(siteDraft.categories || []).map((catItem, idx) => (
                    <div key={catItem.cat || idx} style={{ padding: "12px", borderRadius: "10px", border: "1px solid #EAE0D8", background: "#FCF9F7", display: "flex", flexDirection: "column", gap: "8px" }}>
                      <strong style={{ color: "#4C1544", fontSize: "0.85rem" }}>{catItem.cat}</strong>
                      <input
                        value={catItem.title || ""}
                        onChange={(e) => {
                          const next = [...siteDraft.categories];
                          next[idx] = { ...next[idx], title: e.target.value };
                          setSiteDraft({ ...siteDraft, categories: next });
                        }}
                        style={inputStyle}
                        placeholder="Title"
                      />
                      <input
                        value={catItem.price || ""}
                        onChange={(e) => {
                          const next = [...siteDraft.categories];
                          next[idx] = { ...next[idx], price: e.target.value };
                          setSiteDraft({ ...siteDraft, categories: next });
                        }}
                        style={inputStyle}
                        placeholder="Starting price label"
                      />
                      <textarea
                        rows={2}
                        value={catItem.desc || ""}
                        onChange={(e) => {
                          const next = [...siteDraft.categories];
                          next[idx] = { ...next[idx], desc: e.target.value };
                          setSiteDraft({ ...siteDraft, categories: next });
                        }}
                        style={{ ...inputStyle, fontFamily: "inherit" }}
                        placeholder="Description"
                      />
                      <ImageUploadField
                        label={`${catItem.cat} Card Image`}
                        value={catItem.image || ""}
                        onChange={(val) => {
                          const next = [...siteDraft.categories];
                          next[idx] = { ...next[idx], image: val };
                          setSiteDraft({ ...siteDraft, categories: next });
                        }}
                        placeholder="/images/categories/cat-venues.jpg"
                        inputStyle={inputStyle}
                        labelStyle={labelStyle}
                        onErrorToast={showToast}
                      />
                    </div>
                  ))}
                </div>
              </div>
            </form>

            {/* Popular Packages Manager */}
            <div className="admin-split-grid">
              <form onSubmit={handleSavePackage} style={{ ...cardStyle, display: "flex", flexDirection: "column", gap: "10px" }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                  <h3 style={{ margin: 0, color: "#2E0A2A" }}>
                    {editingPackageId !== null ? "Edit Popular Package" : "Add Popular Package"}
                  </h3>
                  {editingPackageId !== null && (
                    <button type="button" onClick={() => { setEditingPackageId(null); setPackageForm(EMPTY_PACKAGE); }} style={{ background: "none", border: "none", color: "#B91C1C", fontWeight: 700, cursor: "pointer" }}>
                      Cancel
                    </button>
                  )}
                </div>
                <div>
                  <label style={labelStyle}>Package Name *</label>
                  <input required value={packageForm.name} onChange={(e) => setPackageForm({ ...packageForm, name: e.target.value })} style={inputStyle} placeholder="e.g. Full Weekend Heritage Suite" />
                </div>
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "10px" }}>
                  <div>
                    <label style={labelStyle}>Category</label>
                    <select value={packageForm.category} onChange={(e) => setPackageForm({ ...packageForm, category: e.target.value })} style={inputStyle}>
                      {["Venue", "Catering", "Decor", "Photography"].map((c) => <option key={c} value={c}>{c}</option>)}
                    </select>
                  </div>
                  <div>
                    <label style={labelStyle}>Vendor</label>
                    <input value={packageForm.vendor} onChange={(e) => setPackageForm({ ...packageForm, vendor: e.target.value })} style={inputStyle} placeholder="e.g. Rang Mahal Palace" />
                  </div>
                </div>
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "10px" }}>
                  <div>
                    <label style={labelStyle}>Price Number</label>
                    <input
                      type="number"
                      value={packageForm.price}
                      onChange={(e) => {
                        const raw = e.target.value;
                        const num = Number(raw);
                        const suffix = packageForm.category === "Catering" ? "/plate" : "";
                        setPackageForm({
                          ...packageForm,
                          price: raw,
                          priceFormatted:
                            raw !== "" && Number.isFinite(num) && num >= 0
                              ? `₹${num.toLocaleString("en-IN")}${suffix}`
                              : packageForm.priceFormatted
                        });
                      }}
                      style={inputStyle}
                      placeholder="e.g. 200000"
                    />
                  </div>
                  <div>
                    <label style={labelStyle}>Display Price</label>
                    <input value={packageForm.priceFormatted} onChange={(e) => setPackageForm({ ...packageForm, priceFormatted: e.target.value })} style={inputStyle} placeholder="e.g. ₹2,00,000" />
                  </div>
                </div>
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "10px" }}>
                  <div>
                    <label style={labelStyle}>Tag</label>
                    <input value={packageForm.tag} onChange={(e) => setPackageForm({ ...packageForm, tag: e.target.value })} style={inputStyle} placeholder="e.g. Featured" />
                  </div>
                  <div>
                    <label style={labelStyle}>Selections Count</label>
                    <input type="number" value={packageForm.selections} onChange={(e) => setPackageForm({ ...packageForm, selections: e.target.value })} style={inputStyle} placeholder="e.g. 50" />
                  </div>
                </div>
                <div>
                  <label style={labelStyle}>Description</label>
                  <textarea rows={2} value={packageForm.desc} onChange={(e) => setPackageForm({ ...packageForm, desc: e.target.value })} style={{ ...inputStyle, fontFamily: "inherit" }} placeholder="Short package summary" />
                </div>
                <button type="submit" style={{ padding: "10px 16px", borderRadius: "10px", border: "none", background: "#4C1544", color: "#F8DE9C", fontWeight: 700, cursor: "pointer" }}>
                  {editingPackageId !== null ? "Update Package" : "Add Package"}
                </button>
              </form>

              <div style={cardStyle}>
                <h3 style={{ margin: "0 0 14px", color: "#2E0A2A" }}>Popular Service Packages (Insights Page)</h3>
                <div style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
                  {(content?.popularPackages || []).map((p) => (
                    <div key={p.id} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "10px", padding: "12px 14px", borderRadius: "10px", border: "1px solid #EAE0D8", background: "#FCF9F7" }}>
                      <div>
                        <strong style={{ color: "#2E0A2A" }}>{p.name}</strong> · <span style={{ color: "#166050", fontWeight: 700 }}>{p.priceFormatted}</span>
                        <div style={{ fontSize: "0.82rem", color: "#6D5B69" }}>{p.category} · {p.vendor} · {p.tag} ({p.selections} selections)</div>
                        <div style={{ fontSize: "0.8rem", color: "#533A4E" }}>{p.desc}</div>
                      </div>
                      <div style={{ display: "flex", gap: "6px", flexShrink: 0 }}>
                        <button
                          onClick={() => {
                            setEditingPackageId(p.id);
                            setPackageForm({
                              name: p.name || "",
                              category: p.category || "Venue",
                              vendor: p.vendor || "",
                              price: p.price || 0,
                              priceFormatted: p.priceFormatted || "",
                              selections: p.selections || 1,
                              tag: p.tag || "",
                              desc: p.desc || ""
                            });
                          }}
                          style={{ padding: "6px 10px", borderRadius: "8px", border: "1px solid #D5C8BF", background: "#FFF", cursor: "pointer", fontSize: "0.78rem", fontWeight: 600 }}
                        >
                          Edit
                        </button>
                        <button onClick={() => handleDeletePackage(p.id)} style={{ padding: "6px 10px", borderRadius: "8px", border: "1px solid #FECACA", background: "#FEF2F2", color: "#B91C1C", cursor: "pointer", fontSize: "0.78rem", fontWeight: 600 }}>
                          Delete
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
