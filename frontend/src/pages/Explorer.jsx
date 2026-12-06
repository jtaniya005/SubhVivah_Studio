import { useState, useMemo, useEffect } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { useStore } from "../context/StoreContext";
import Card from "../components/Card";
import Icon from "../components/Icons";
import VendorCard from "../components/VendorCard";
import { VENDORS, CATS, CAT_PLAN } from "../data/mockData";
import { inr } from "../utils/helpers";

function Explorer() {
  const { s, vendors } = useStore();
  const allVendors = vendors && vendors.length > 0 ? vendors : VENDORS;
  const [searchParams, setSearchParams] = useSearchParams();
  const paramCat = searchParams.get("cat");
  const paramCity = searchParams.get("city");
  const paramShortlist = searchParams.get("shortlist") === "1";
  const paramBudget = Number(searchParams.get("budget")) || 0;
  const paramGuests = Number(searchParams.get("guests")) || 250;

  const [q, setQ] = useState("");
  const [cat, setCat] = useState(paramCat || "All");
  const [city, setCity] = useState(paramCity || "All");
  const [sort, setSort] = useState("recommended");
  const [verifiedOnly, setVerifiedOnly] = useState(false);
  const [shortlistOnly, setShortlistOnly] = useState(paramShortlist);
  const [themeOnly, setThemeOnly] = useState(false);
  const [budgetCap, setBudgetCap] = useState(paramBudget);
  const [guestCount, setGuestCount] = useState(paramGuests);
  const [cmp, setCmp] = useState([]);

  useEffect(() => {
    setCat(paramCat || "All");
  }, [paramCat]);

  useEffect(() => {
    setCity(paramCity || "All");
  }, [paramCity]);

  useEffect(() => {
    setShortlistOnly(paramShortlist);
  }, [paramShortlist]);

  useEffect(() => {
    setBudgetCap(paramBudget);
    setGuestCount(paramGuests);
  }, [paramBudget, paramGuests]);

  const savedList = Array.isArray(s.saved) ? s.saved : [];
  const savedSet = useMemo(() => new Set(savedList.map(String)), [savedList]);

  // Only show cities that actually have listed partners
  const availableCities = useMemo(() => {
    const unique = Array.from(new Set(allVendors.map((v) => v.city).filter(Boolean)));
    return ["All", ...unique];
  }, [allVendors]);

  const estVendorCost = (v) => (v.cat === "Catering" ? (Number(v.base) || 0) * guestCount : Number(v.base) || 0);

  const list = useMemo(
    () =>
      allVendors
        .filter((v) => {
          if (cat !== "All" && v.cat !== cat) return false;
          if (city !== "All" && v.city !== city) return false;
          if (verifiedOnly && !v.verified) return false;
          if (shortlistOnly && !savedSet.has(String(v.id))) return false;
          if (themeOnly && s.theme && !(v.themes || []).includes(s.theme)) return false;
          if (budgetCap > 0) {
            const catShare = (CAT_PLAN[v.cat] ? CAT_PLAN[v.cat] / 100 : 0.35) * budgetCap;
            const estCost = estVendorCost(v);
            if (estCost > Math.max(catShare * 1.25, budgetCap * 0.45)) return false;
          }
          const query = q.trim().toLowerCase();
          if (!query) return true;
          return (
            (v.name || "").toLowerCase().includes(query) ||
            (v.tagline || "").toLowerCase().includes(query) ||
            (v.city || "").toLowerCase().includes(query) ||
            (v.cat || "").toLowerCase().includes(query) ||
            (v.themes && v.themes.some((t) => (t || "").toLowerCase().includes(query)))
          );
        })
        .sort((a, b) => {
          if (sort === "recommended") {
            const aMatch = s.theme && (a.themes || []).includes(s.theme) ? 1 : 0;
            const bMatch = s.theme && (b.themes || []).includes(s.theme) ? 1 : 0;
            if (bMatch !== aMatch) return bMatch - aMatch;
            return (b.rating || 0) - (a.rating || 0);
          }
          if (sort === "rating") return (b.rating || 0) - (a.rating || 0);
          if (sort === "price-desc") return estVendorCost(b) - estVendorCost(a);
          return estVendorCost(a) - estVendorCost(b);
        }),
    [allVendors, q, cat, city, sort, verifiedOnly, shortlistOnly, themeOnly, savedSet, budgetCap, guestCount, s.theme]
  );

  const hasActiveFilters =
    Boolean(q.trim()) || cat !== "All" || city !== "All" || verifiedOnly || shortlistOnly || themeOnly || budgetCap > 0;

  const updateUrlParam = (key, value) => {
    const next = new URLSearchParams(searchParams);
    if (!value || value === "All" || value === "0") {
      next.delete(key);
    } else {
      next.set(key, String(value));
    }
    setSearchParams(next, { replace: true });
  };

  const resetAllFilters = () => {
    setQ("");
    setCat("All");
    setCity("All");
    setVerifiedOnly(false);
    setShortlistOnly(false);
    setThemeOnly(false);
    setBudgetCap(0);
    setSearchParams({}, { replace: true });
  };

  const toggle = (id) =>
    setCmp((c) => (c.includes(id) ? c.filter((x) => x !== id) : c.length < 3 ? [...c, id] : c));

  const chosen = allVendors.filter((v) => cmp.includes(v.id));

  return (
    <div className="explorer-page">
      <div className="explorer-header">
        <div>
          <span className="section-eyebrow">CURATED PARTNER DIRECTORY</span>
          <h1 style={{ margin: "2px 0 6px" }}>Vendor Directory</h1>
          <p className="muted" style={{ margin: 0, fontSize: "0.94rem" }}>
            Discover audited heritage palaces, master caterers, floral designers, and wedding filmmakers across India.
          </p>
        </div>

        <div className="explorer-quick-toggles">
          <button
            type="button"
            className={`btn ghost explorer-pill-btn ${shortlistOnly ? "on" : ""}`}
            onClick={() => {
              const nextVal = !shortlistOnly;
              setShortlistOnly(nextVal);
              updateUrlParam("shortlist", nextVal ? "1" : "");
            }}
            aria-pressed={shortlistOnly}
          >
            <Icon name="heart" size={14} color={shortlistOnly ? "var(--rose)" : "currentColor"} />
            <span>Shortlist ({savedList.length})</span>
          </button>

          <button
            type="button"
            className={`btn ghost explorer-pill-btn ${verifiedOnly ? "on" : ""}`}
            onClick={() => setVerifiedOnly((prev) => !prev)}
            aria-pressed={verifiedOnly}
          >
            <Icon name="shield" size={14} />
            <span>{verifiedOnly ? "Verified Only" : "Verified Partners"}</span>
          </button>

          {s.theme && (
            <button
              type="button"
              className={`btn ghost explorer-pill-btn ${themeOnly ? "on" : ""}`}
              onClick={() => setThemeOnly((prev) => !prev)}
              aria-pressed={themeOnly}
            >
              <Icon name="sparkles" size={14} />
              <span>{s.theme}</span>
            </button>
          )}
        </div>
      </div>

      {/* Search & Filter Controls */}
      <div className="filters">
        <div className="explorer-search-wrap">
          <Icon name="search" size={16} color="var(--mut)" className="explorer-search-icon" />
          <input
            type="search"
            placeholder="Search by partner name, city, category, or aesthetic..."
            aria-label="Search partners"
            value={q}
            onChange={(e) => setQ(e.target.value)}
          />
        </div>
        <select
          aria-label="Filter by category"
          value={cat}
          onChange={(e) => {
            setCat(e.target.value);
            updateUrlParam("cat", e.target.value);
          }}
        >
          <option value="All">All Categories</option>
          {CATS.map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </select>
        <select
          aria-label="Filter by city"
          value={city}
          onChange={(e) => {
            setCity(e.target.value);
            updateUrlParam("city", e.target.value);
          }}
        >
          {availableCities.map((c) => (
            <option key={c} value={c}>
              {c === "All" ? "All Destinations" : c}
            </option>
          ))}
        </select>
        <select aria-label="Sort partners" value={sort} onChange={(e) => setSort(e.target.value)}>
          <option value="recommended">Recommended (Theme Match)</option>
          <option value="rating">Highest Rated</option>
          <option value="price-asc">Price: Low to High</option>
          <option value="price-desc">Price: High to Low</option>
        </select>
      </div>

      {/* Results Status & Active Filter Pills */}
      <div className="explorer-status-bar">
        <p className="muted" style={{ margin: 0, fontSize: "0.88rem" }}>
          Showing <b>{list.length}</b> {list.length === 1 ? "partner" : "partners"}
          {s.theme && sort === "recommended" ? (
            <>
              {" "}
              · Prioritizing <b>{s.theme}</b>
            </>
          ) : null}
        </p>

        <div className="explorer-active-chips">
          {budgetCap > 0 && (
            <button
              type="button"
              className="explorer-chip-clear"
              onClick={() => {
                setBudgetCap(0);
                const next = new URLSearchParams(searchParams);
                next.delete("budget");
                next.delete("guests");
                setSearchParams(next, { replace: true });
              }}
              title="Clear budget filter"
            >
              <span>
                Budget: {inr(budgetCap)} · {guestCount} guests
              </span>
              <Icon name="close" size={12} />
            </button>
          )}
          {verifiedOnly && (
            <span className="explorer-verified-note">
              <Icon name="check" size={12} color="var(--teal)" />
              <span>On-site audited &amp; locked rate cards</span>
            </span>
          )}
          {hasActiveFilters && (
            <button type="button" className="auth-text-btn" style={{ fontSize: "0.82rem" }} onClick={resetAllFilters}>
              Reset all
            </button>
          )}
        </div>
      </div>

      {/* Vendor Grid */}
      <div className="grid g4">
        {list.map((v) => (
          <VendorCard
            key={v.id}
            v={v}
            compare={cmp.includes(v.id)}
            compareDisabled={cmp.length >= 3}
            toggleCompare={toggle}
            highlightTheme
          />
        ))}
      </div>

      {list.length === 0 && (
        <div className="empty">
          <p style={{ marginBottom: "14px" }}>
            {shortlistOnly
              ? "No shortlisted partners match your current filters."
              : "No partners match your search or filter criteria."}
          </p>
          <button type="button" className="btn ghost" onClick={resetAllFilters}>
            Reset All Filters
          </button>
        </div>
      )}

      {/* Side-by-Side Comparison Matrix */}
      <Card
        title={`Side-by-Side Comparison (${chosen.length}/3)`}
        aside={
          chosen.length > 0 ? (
            <button
              type="button"
              className="auth-text-btn"
              style={{ fontSize: "0.82rem" }}
              onClick={() => setCmp([])}
            >
              Clear comparison
            </button>
          ) : null
        }
        className="mt"
      >
        {chosen.length < 2 ? (
          <p className="muted" style={{ margin: 0, fontSize: "0.9rem" }}>
            Select 2 or 3 partners using the <b>Compare</b> button on any card to review pricing, audit status, and themes side by side.
          </p>
        ) : (
          <div className="scroll">
            <table>
              <thead>
                <tr>
                  <th>Attribute</th>
                  {chosen.map((v) => (
                    <th key={v.id}>
                      <div className="cmp-th-head">
                        <Link to={`/vendors/${v.id}`}>{v.name}</Link>
                        <button
                          type="button"
                          className="cmp-remove-btn"
                          aria-label={`Remove ${v.name} from comparison`}
                          onClick={() => toggle(v.id)}
                        >
                          <Icon name="close" size={12} />
                        </button>
                      </div>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                <tr>
                  <td>Verification</td>
                  {chosen.map((v) => (
                    <td key={v.id}>
                      {v.verified ? (
                        <span className="verified-tag" style={{ display: "inline-flex", alignItems: "center", gap: 4 }}>
                          <Icon name="shield" size={11} color="var(--emerald)" />
                          <span>SubhVivah Verified</span>
                        </span>
                      ) : (
                        <span style={{ color: "var(--mut)" }}>Standard Partner</span>
                      )}
                    </td>
                  ))}
                </tr>
                <tr>
                  <td>Category</td>
                  {chosen.map((v) => (
                    <td key={v.id}>
                      <b>{v.cat}</b>
                    </td>
                  ))}
                </tr>
                <tr>
                  <td>Destination</td>
                  {chosen.map((v) => (
                    <td key={v.id}>{v.city}</td>
                  ))}
                </tr>
                <tr>
                  <td>Experience</td>
                  {chosen.map((v) => (
                    <td key={v.id}>{v.exp || "5+ yrs"}</td>
                  ))}
                </tr>
                <tr>
                  <td>Rating</td>
                  {chosen.map((v) => (
                    <td key={v.id}>
                      <span style={{ display: "inline-flex", alignItems: "center", gap: 4, fontWeight: 700 }}>
                        <Icon name="star" size={13} color="var(--gold-rich)" />
                        <span>{v.rating} / 5.0</span>
                      </span>
                    </td>
                  ))}
                </tr>
                <tr>
                  <td>Starting Price</td>
                  {chosen.map((v) => (
                    <td key={v.id} style={{ color: "var(--plum)", fontWeight: 700 }}>
                      {v.cat === "Catering"
                        ? `₹${Number(v.base).toLocaleString("en-IN")}/plate`
                        : inr(v.base)}
                      {v.cat === "Catering" && (
                        <small style={{ display: "block", fontWeight: 500, color: "var(--mut)", fontSize: "0.75rem" }}>
                          ~{inr(v.base * guestCount)} for {guestCount} guests
                        </small>
                      )}
                    </td>
                  ))}
                </tr>
                <tr>
                  <td>Aesthetics</td>
                  {chosen.map((v) => (
                    <td key={v.id}>{(v.themes || []).join(", ") || "Custom"}</td>
                  ))}
                </tr>
                <tr>
                  <td>Audit Highlights</td>
                  {chosen.map((v) => (
                    <td key={v.id} style={{ fontSize: "0.82rem" }}>
                      {v.verifiedPoints?.join(" · ") || "Standard verification"}
                    </td>
                  ))}
                </tr>
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </div>
  );
}

export default Explorer;
