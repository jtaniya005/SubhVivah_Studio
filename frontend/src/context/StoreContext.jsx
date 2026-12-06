import { createContext, useContext, useEffect, useRef, useState, useCallback } from "react";
import { INIT, VENDORS, SHUBH_MUHURATS, REAL_STORIES, CATEGORY_CARDS, POPULAR_PACKAGES } from "../data/mockData";

export const API_BASE = (import.meta.env.VITE_API_URL || "http://localhost:5000").replace(/\/+$/, "");

const DEFAULT_SITE_CONTENT = {
  hero: {
    eyebrow: "Heritage Wedding Planning Studio",
    titleLine1: "Where Sacred Indian Weddings",
    titleHighlight: "Begin in Grandeur.",
    subtitle:
      "Handpicked heritage palaces, vetted master caterers, Vedic Shubh Muhurats, and clear ceremony planning in one private studio.",
    image: "/images/hero/hero-palace.jpg"
  },
  studioSpotlight: {
    eyebrow: "COUPLE'S COMMAND CENTER",
    title: "The SubhVivah Wedding Studio",
    description:
      "Leave scattered spreadsheets behind. Bring your live wedding countdown, cultural ceremony timelines (Roka, Haldi, Sangeet, Saat Phere), guest seating plan, and real-time budget tracker together in one calm workspace.",
    ctaText: "Enter Wedding Studio & Planner"
  },
  vipBanner: {
    title: "SubhVivah VIP Wedding Director Service",
    description:
      "Need private haveli inspections, Vedic pandit bookings, or bespoke banquet curation? Our Senior Wedding Directors handle every negotiation and on-site detail.",
    ctaText: "Schedule Free 1-on-1 Consultation",
    phoneNumber: "+91 800-SUBH-VIVAH"
  },
  categories: CATEGORY_CARDS,
  stories: REAL_STORIES,
  muhurats: SHUBH_MUHURATS,
  popularPackages: POPULAR_PACKAGES
};

const Ctx = createContext();
export const useStore = () => useContext(Ctx);

export function StoreProvider({ children }) {
  const [authToken, setAuthToken] = useState(() => {
    try {
      return localStorage.getItem("subhvivah_token") || sessionStorage.getItem("subhvivah_token") || "";
    } catch {
      return "";
    }
  });

  const [s, setS] = useState(() => {
    try {
      const storedToken =
        localStorage.getItem("subhvivah_token") || sessionStorage.getItem("subhvivah_token") || "";
      const raw = localStorage.getItem("subhvivah") || localStorage.getItem("subh_vivah");
      if (!raw) return { ...INIT, currentUser: { isLoggedIn: false } };
      const parsed = JSON.parse(raw);
      if (!parsed.couple) {
        parsed.couple = "Royal Wedding Celebration";
      }
      // Never allow a cached localStorage state to appear logged in without an active auth token
      if (!storedToken) {
        parsed.currentUser = { isLoggedIn: false };
      }
      return { ...INIT, ...parsed };
    } catch {
      return { ...INIT, currentUser: { isLoggedIn: false } };
    }
  });

  // Live Backend CMS States
  const [vendors, setVendors] = useState(VENDORS);
  const [siteContent, setSiteContent] = useState(DEFAULT_SITE_CONTENT);
  const [backendConnected, setBackendConnected] = useState(false);

  // Prevent syncing back immediately after hydrating from server or re-hydrating right after login
  const skipNextPlanSyncRef = useRef(true);
  const skipNextHydrateRef = useRef(false);

  // Persist local cache
  useEffect(() => {
    try {
      localStorage.setItem("subhvivah", JSON.stringify(s));
    } catch {}
  }, [s]);

  // Fetch live vendors + live page content from MongoDB backend
  const refreshSiteData = useCallback(async () => {
    try {
      const [vendorRes, contentRes] = await Promise.all([
        fetch(`${API_BASE}/api/vendors`),
        fetch(`${API_BASE}/api/content`)
      ]);

      if (vendorRes.ok) {
        const liveVendors = await vendorRes.json();
        if (Array.isArray(liveVendors)) {
          const formatted = liveVendors.map((v) => ({
            ...v,
            id: v.vendorId || v.id || v._id
          }));
          setVendors(formatted);
          setBackendConnected(true);
        }
      }

      if (contentRes.ok) {
        const liveContent = await contentRes.json();
        if (liveContent) {
          setSiteContent({
            hero: { ...DEFAULT_SITE_CONTENT.hero, ...(liveContent.hero || {}) },
            studioSpotlight: { ...DEFAULT_SITE_CONTENT.studioSpotlight, ...(liveContent.studioSpotlight || {}) },
            vipBanner: { ...DEFAULT_SITE_CONTENT.vipBanner, ...(liveContent.vipBanner || {}) },
            categories: Array.isArray(liveContent.categories) && liveContent.categories.length > 0 ? liveContent.categories : CATEGORY_CARDS,
            stories: Array.isArray(liveContent.stories) ? liveContent.stories : REAL_STORIES,
            muhurats: Array.isArray(liveContent.muhurats) ? liveContent.muhurats : SHUBH_MUHURATS,
            popularPackages: Array.isArray(liveContent.popularPackages) ? liveContent.popularPackages : POPULAR_PACKAGES
          });
          setBackendConnected(true);
        }
      }
    } catch {
      console.info("Live backend server offline, running with fallback dataset.");
    }
  }, []);

  useEffect(() => {
    refreshSiteData();
  }, [refreshSiteData]);

  // Verify stored user token & hydrate per-user WeddingPlan from MongoDB on load
  useEffect(() => {
    if (!authToken || authToken.startsWith("local:")) return;
    if (skipNextHydrateRef.current) {
      skipNextHydrateRef.current = false;
      return;
    }
    let cancelled = false;

    const hydrateUserSession = async () => {
      try {
        const res = await fetch(`${API_BASE}/api/auth/me`, {
          headers: { Authorization: `Bearer ${authToken}` }
        });
        if (!res.ok) {
          if ((res.status === 401 || res.status === 404) && !cancelled) {
            try {
              localStorage.removeItem("subhvivah_token");
              sessionStorage.removeItem("subhvivah_token");
              localStorage.removeItem("subhvivah");
            } catch {}
            setAuthToken("");
            skipNextPlanSyncRef.current = true;
            setS({ ...INIT, currentUser: { isLoggedIn: false } });
          }
          return;
        }
        const data = await res.json();
        if (!cancelled && data.user) {
          skipNextPlanSyncRef.current = true;
          setS({
            ...INIT,
            ...(data.plan || {}),
            currentUser: {
              id: data.user.id,
              name: data.user.name,
              email: data.user.email,
              role: data.user.role,
              isLoggedIn: true
            }
          });
          setBackendConnected(true);
        }
      } catch {
        // Backend offline; keep local state
      }
    };

    hydrateUserSession();
    return () => {
      cancelled = true;
    };
  }, [authToken]);

  // Debounced sync of user's wedding plan changes back to MongoDB (or per-user localStorage when offline)
  useEffect(() => {
    if (!authToken || !s.currentUser?.isLoggedIn) return;
    if (skipNextPlanSyncRef.current) {
      skipNextPlanSyncRef.current = false;
      return;
    }

    const payload = {
      couple: s.couple,
      date: s.date,
      budget: s.budget,
      theme: s.theme,
      tradition: s.tradition,
      city: s.city,
      saved: s.saved,
      views: s.views,
      quotes: s.quotes,
      conciergeRequested: s.conciergeRequested,
      conciergeDetails: s.conciergeDetails || null,
      events: s.events,
      guests: s.guests,
      expenses: s.expenses
    };

    if (authToken.startsWith("local:")) {
      try {
        const emailKey = (s.currentUser?.email || "").toLowerCase();
        if (emailKey) {
          const allPlans = JSON.parse(localStorage.getItem("subhvivah_local_plans") || "{}");
          allPlans[emailKey] = payload;
          localStorage.setItem("subhvivah_local_plans", JSON.stringify(allPlans));
        }
      } catch {}
      return;
    }

    const timer = setTimeout(async () => {
      try {
        const res = await fetch(`${API_BASE}/api/plan`, {
          method: "PUT",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${authToken}`
          },
          body: JSON.stringify(payload)
        });
        if (res.status === 401) {
          try {
            localStorage.removeItem("subhvivah_token");
            sessionStorage.removeItem("subhvivah_token");
            localStorage.removeItem("subhvivah");
          } catch {}
          skipNextPlanSyncRef.current = true;
          setAuthToken("");
          setS({ ...INIT, currentUser: { isLoggedIn: false } });
        }
      } catch {
        // Ignore transient offline sync failure
      }
    }, 700);

    return () => clearTimeout(timer);
  }, [
    authToken,
    s.currentUser?.isLoggedIn,
    s.couple,
    s.date,
    s.budget,
    s.theme,
    s.tradition,
    s.city,
    s.saved,
    s.views,
    s.quotes,
    s.conciergeRequested,
    s.conciergeDetails,
    s.events,
    s.guests,
    s.expenses
  ]);

  const loginWithSession = useCallback((token, user, plan, rememberMe = true) => {
    try {
      if (rememberMe) {
        localStorage.setItem("subhvivah_token", token);
        sessionStorage.removeItem("subhvivah_token");
      } else {
        sessionStorage.setItem("subhvivah_token", token);
        localStorage.removeItem("subhvivah_token");
      }
    } catch {}
    skipNextPlanSyncRef.current = true;
    skipNextHydrateRef.current = true;
    setAuthToken(token);
    setS({
      ...INIT,
      ...(plan || {}),
      currentUser: {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
        isLoggedIn: true
      }
    });
  }, []);

  const logout = useCallback(() => {
    try {
      localStorage.removeItem("subhvivah_token");
      sessionStorage.removeItem("subhvivah_token");
      localStorage.removeItem("subhvivah");
      localStorage.removeItem("subh_vivah");
    } catch {}
    skipNextPlanSyncRef.current = true;
    setAuthToken("");
    setS({
      ...INIT,
      currentUser: { isLoggedIn: false }
    });
  }, []);

  const set = (p) => setS((o) => ({ ...o, ...(typeof p === "function" ? p(o) : p) }));

  return (
    <Ctx.Provider
      value={{
        s,
        set,
        vendors,
        siteContent,
        backendConnected,
        authToken,
        loginWithSession,
        logout,
        refreshSiteData
      }}
    >
      {children}
    </Ctx.Provider>
  );
}
