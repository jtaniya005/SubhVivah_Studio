import { useState, useEffect, useMemo, useRef } from "react";
import { Link } from "react-router-dom";
import { useStore } from "../context/StoreContext";
import Card from "../components/Card";
import Icon from "../components/Icons";
import Progress from "../components/Progress";
import { THEMES, VENDORS, SHUBH_MUHURATS } from "../data/mockData";
import { inr, days, formatDate } from "../utils/helpers";

const BUDGET_TIERS = [1000000, 1500000, 2500000, 4500000];
const STANDARD_CITIES = ["Jaipur", "Udaipur", "Delhi", "Goa", "Mumbai", "Jodhpur"];

const nearestTier = (b) =>
  BUDGET_TIERS.reduce(
    (best, cur) => (Math.abs(cur - (b || 1500000)) < Math.abs(best - (b || 1500000)) ? cur : best),
    1500000
  );

function Dashboard({ onOpenVip }) {
  const { s, set, vendors, siteContent } = useStore();
  const allVendors = vendors && vendors.length > 0 ? vendors : VENDORS;
  const liveMuhurats = siteContent?.muhurats || SHUBH_MUHURATS;

  const expenses = Array.isArray(s.expenses) ? s.expenses : [];
  const events = Array.isArray(s.events) ? s.events : [];
  const guestsList = Array.isArray(s.guests) ? s.guests : [];
  const savedIds = Array.isArray(s.saved) ? s.saved : [];
  const quotes = Array.isArray(s.quotes) ? s.quotes : [];

  const totalBudget = Number(s.budget) || 0;
  const spent = expenses.reduce((a, e) => a + (Number(e.amt) || 0), 0);
  const budgetDiff = totalBudget - spent;
  const isOverBudget = totalBudget > 0 && spent > totalBudget;
  const budgetPct = totalBudget > 0 ? Math.round((spent / totalBudget) * 100) : 0;

  const allTasks = events.flatMap((e) =>
    (e.tasks || []).map((t) => ({ ...t, eventId: e.id, eventName: e.name }))
  );
  const doneCount = allTasks.filter((t) => t.done).length;
  const pendingCount = allTasks.length - doneCount;

  const rsvpConfirmed = guestsList.filter((g) => g.rsvp === "Yes").length;
  const rsvpPending = guestsList.filter((g) => g.rsvp === "Pending").length;

  // Prefer the next upcoming ceremony (or earliest with incomplete tasks)
  const nextCeremony = useMemo(() => {
    if (!events.length) return null;
    const todayIso = new Date().toISOString().slice(0, 10);
    const sorted = [...events].sort((a, b) => (a.date || "9999-12-31").localeCompare(b.date || "9999-12-31"));
    return sorted.find((e) => (e.date || "") >= todayIso) || sorted[0];
  }, [events]);

  const savedVendorObjs = useMemo(
    () =>
      savedIds
        .map((id) => allVendors.find((v) => String(v.id) === String(id)))
        .filter(Boolean),
    [savedIds, allVendors]
  );

  // Support all directory cities, standard Indian wedding destinations, and the user's chosen city
  const availableCities = useMemo(() => {
    const vendorCities = allVendors.map((v) => v.city).filter(Boolean);
    return Array.from(new Set([...vendorCities, ...STANDARD_CITIES, s.city].filter(Boolean)));
  }, [allVendors, s.city]);

  // Budget & Cost Estimator states
  const [matchCity, setMatchCity] = useState(() =>
    s.city && availableCities.includes(s.city) ? s.city : availableCities[0]
  );
  const [matchVibe, setMatchVibe] = useState(s.theme || "Floral Pastel");
  const [matchGuests, setMatchGuests] = useState(250);
  const [matchBudget, setMatchBudget] = useState(() => nearestTier(s.budget));
  const [matcherApplied, setMatcherApplied] = useState(false);
  const [taskFilter, setTaskFilter] = useState("all"); // "all" | "pending" | "done"
  const appliedTimerRef = useRef(null);

  useEffect(() => {
    if (s.city && availableCities.includes(s.city)) setMatchCity(s.city);
    if (s.theme) setMatchVibe(s.theme);
    if (s.budget) setMatchBudget(nearestTier(s.budget));
  }, [s.city, s.theme, s.budget, availableCities]);

  useEffect(() => {
    return () => {
      if (appliedTimerRef.current) clearTimeout(appliedTimerRef.current);
    };
  }, []);

  // Category benchmark calculations
  const estVenue = Math.round(matchBudget * 0.35);
  const estCatering = Math.round(matchGuests * (matchCity === "Delhi" ? 1100 : 1400));
  const estDecor = Math.round(matchBudget * 0.18);
  const estPhoto = Math.round(matchBudget * 0.12);
  const estTotal = estVenue + estCatering + estDecor + estPhoto;

  const applyMatcherToBudget = () => {
    set({
      budget: matchBudget,
      theme: matchVibe,
      city: matchCity
    });
    setMatcherApplied(true);
    if (appliedTimerRef.current) clearTimeout(appliedTimerRef.current);
    appliedTimerRef.current = setTimeout(() => setMatcherApplied(false), 2500);
  };

  const filteredTasks = useMemo(() => {
    if (taskFilter === "pending") return allTasks.filter((t) => !t.done);
    if (taskFilter === "done") return allTasks.filter((t) => t.done);
    return allTasks;
  }, [allTasks, taskFilter]);

  const toggleTask = (eventId, taskId) => {
    set((o) => ({
      events: (o.events || []).map((x) =>
        x.id === eventId
          ? {
              ...x,
              tasks: (x.tasks || []).map((y) => (y.id === taskId ? { ...y, done: !y.done } : y))
            }
          : x
      )
    }));
  };

  return (
    <div className="dashboard-page">
      {/* Vendor Partner Role Banner */}
      {s.currentUser?.role === "vendor" && (
        <div className="dash-vendor-banner">
          <div>
            <div className="dash-vendor-eyebrow">
              <Icon name="sparkles" size={13} color="var(--gold-rich)" />
              <span>Vendor Partner Account</span>
            </div>
            <h3 className="dash-vendor-title">
              Welcome, {s.currentUser.name || "Partner Studio"}
            </h3>
            <p className="muted" style={{ margin: 0, fontSize: "0.85rem" }}>
              Explore active partner listings ({allVendors.length}) or track submitted client quotations ({quotes.length}). Contact our concierge desk to update verified rate cards.
            </p>
          </div>
          <div className="dash-vendor-actions">
            <Link to="/vendors" className="btn ghost">
              View Directory
            </Link>
            <button type="button" className="btn" onClick={onOpenVip}>
              Partner Concierge
            </button>
          </div>
        </div>
      )}

      {/* Executive Command Header (Consolidated — no duplicate studio header above) */}
      <section className="dashboard-exec-hero" aria-label="Wedding Workspace Overview">
        <div className="exec-hero-top">
          <div>
            <div className="exec-hero-tag">
              <Icon name="sparkles" size={13} color="var(--gold-rich)" />
              <span>Private Wedding Workspace</span>
            </div>
            <h1 className="exec-hero-title">Wedding Planning Studio</h1>
            <p className="exec-hero-desc">
              Track your ceremony date, aesthetic direction, guest RSVPs, budget allocations, and family rituals in one place.
            </p>
          </div>

          <div className="exec-quick-links">
            <Link to="/planner" className="btn ghost dash-quick-btn">
              <Icon name="planner" size={14} />
              <span>Planner &amp; Seating</span>
            </Link>
            <Link to="/insights" className="btn ghost dash-quick-btn">
              <Icon name="insights" size={14} />
              <span>Budget Insights</span>
            </Link>
          </div>
        </div>

        {/* Theme Selector Strip */}
        <div className="exec-theme-row">
          <span className="exec-theme-label">Wedding Aesthetic</span>
          <div className="chips" role="radiogroup" aria-label="Wedding aesthetic theme">
            {THEMES.map((t) => (
              <button
                key={t}
                type="button"
                role="radio"
                aria-checked={s.theme === t}
                className={`chip ${s.theme === t ? "on" : ""}`}
                onClick={() => set({ theme: t })}
              >
                {t}
              </button>
            ))}
          </div>
        </div>

        {/* 4 Distinct Executive KPI Cards */}
        <div className="exec-kpi-grid">
          {/* KPI 1: Ceremony Date & Countdown */}
          <div className="exec-kpi-card">
            <span className="exec-kpi-label">
              <Icon name="diya" size={13} color="var(--gold-rich)" />
              <span>Ceremony Date</span>
            </span>
            <div className="exec-kpi-val">{formatDate(s.date)}</div>
            <div className="exec-kpi-sub">
              <span style={{ color: "var(--gold)", fontWeight: 700 }}>{days(s.date)} days away</span>
              <span>·</span>
              <input
                type="date"
                aria-label="Update wedding date"
                value={s.date || ""}
                className="exec-date-input"
                onChange={(e) => set({ date: e.target.value })}
                title="Update wedding date"
              />
            </div>
          </div>

          {/* KPI 2: Celebration & City */}
          <div className="exec-kpi-card">
            <label htmlFor="dash-couple-name" className="exec-kpi-label">
              <Icon name="ring" size={13} color="var(--gold-rich)" />
              <span>Celebration</span>
            </label>
            <input
              id="dash-couple-name"
              type="text"
              value={s.couple || ""}
              onChange={(e) => set({ couple: e.target.value })}
              className="exec-couple-input"
              title="Edit couple or celebration name"
              placeholder="e.g. Ananya & Rohan"
            />
            <div className="exec-kpi-sub">
              <label htmlFor="dash-city-select" className="sr-only">Destination city</label>
              <select
                id="dash-city-select"
                value={s.city || availableCities[0]}
                onChange={(e) => set({ city: e.target.value })}
                className="exec-city-select"
              >
                {availableCities.map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
              <span>·</span>
              <span>{s.theme}</span>
            </div>
          </div>

          {/* KPI 3: Guest RSVP Readiness (Distinct from Budget Summary below) */}
          <Link to="/planner" className="exec-kpi-card exec-kpi-link">
            <span className="exec-kpi-label">
              <Icon name="guests" size={13} color="var(--gold-rich)" />
              <span>Guest RSVPs</span>
            </span>
            <div className="exec-kpi-val">
              {rsvpConfirmed}/{guestsList.length}{" "}
              <small className="exec-kpi-unit">confirmed</small>
            </div>
            <div className="exec-kpi-sub">
              <span>{rsvpPending} awaiting reply</span>
              <Icon name="arrowRight" size={12} color="var(--plum)" />
            </div>
          </Link>

          {/* KPI 4: Accessible VIP Concierge Action Button */}
          <button
            type="button"
            className="exec-kpi-card exec-kpi-vip"
            onClick={onOpenVip}
          >
            <span className="exec-kpi-label" style={{ color: "#9C670C" }}>
              <Icon name="crown" size={13} color="var(--gold-rich)" />
              <span>VIP Vivah Concierge</span>
            </span>
            <div className="exec-kpi-val" style={{ fontSize: "1.02rem", color: "var(--plum-deep)" }}>
              {s.conciergeRequested ? "Director Active" : "Book Vivah Director"}
            </div>
            <div className="exec-kpi-sub">
              <span style={{ color: "var(--teal)", fontWeight: 700 }}>
                {s.conciergeRequested
                  ? s.conciergeDetails?.director?.name || "Senior Director"
                  : "Complimentary 1-on-1"}
              </span>
              <Icon name="arrowRight" size={12} color="var(--teal)" />
            </div>
          </button>
        </div>
      </section>

      {/* Active Concierge Dossier Banner (shown only once user has booked VIP Director) */}
      {s.conciergeRequested && s.conciergeDetails && (
        <div className="vip-card-banner vip-active-banner" style={{ marginBottom: "24px", marginTop: 0 }}>
          <div className="vip-banner-content">
            <div className="vip-banner-text">
              <span className="vip-active-tag">
                <span className="pulse-dot-green" />
                ACTIVE WHITE-GLOVE SUPPORT
              </span>
              <h3 style={{ display: "flex", alignItems: "center", gap: 8, margin: "6px 0 4px" }}>
                <Icon name="crown" size={20} color="var(--gold-rich)" />
                <span>Assigned Director: {s.conciergeDetails.director?.name || "Senior Wedding Director"}</span>
              </h3>
              <p style={{ margin: "2px 0 10px", fontSize: "0.9rem", color: "#e8d5e6" }}>
                {s.conciergeDetails.director?.title || "Principal Wedding Director"}
                {s.conciergeDetails.refCode ? ` · Ref: ${s.conciergeDetails.refCode}` : ""}
                {s.conciergeDetails.director?.phone ? ` · Direct: ${s.conciergeDetails.director.phone}` : ""}
              </p>
              <small style={{ color: "var(--gold-soft)", fontSize: "0.8rem", display: "inline-flex", alignItems: "center", gap: 6 }}>
                <Icon name="check" size={13} color="var(--gold-rich)" />
                <span>
                  Palace rate cards &amp; verified contract audits are being prepared for {s.conciergeDetails.city || s.city || "Jaipur"}.
                </span>
              </small>
            </div>
            <button type="button" className="vip-btn" onClick={onOpenVip}>
              View VIP Dossier
            </button>
          </div>
        </div>
      )}

      {/* Core Planning Summary Grids */}
      <div className="grid g3 mb">
        <Card title="Budget Summary" aside={<Link to="/planner" className="card-aside-link">Open Planner</Link>}>
          <div className="num">
            {inr(spent)} <small>of {inr(totalBudget)}</small>
          </div>
          <Progress v={totalBudget > 0 ? Math.min(100, (spent / totalBudget) * 100) : 0} />
          <p className={isOverBudget ? "dash-over-budget" : "muted"} style={{ margin: "6px 0 0", fontSize: "0.86rem" }}>
            {totalBudget <= 0
              ? "Set a target budget to track allocation"
              : isOverBudget
              ? `Over budget by ${inr(Math.abs(budgetDiff))} (${budgetPct}%)`
              : `${inr(budgetDiff)} remaining (${budgetPct}% committed)`}
          </p>
        </Card>

        <Card title="Milestones & Rituals" aside={<Link to="/planner" className="card-aside-link">View Timeline</Link>}>
          <div className="num">
            {doneCount}/{allTasks.length} <small>tasks done</small>
          </div>
          <Progress v={allTasks.length ? (doneCount / allTasks.length) * 100 : 0} />
          <p className="muted" style={{ margin: "6px 0 0", fontSize: "0.86rem" }}>
            {nextCeremony
              ? `Next: ${nextCeremony.name}, ${formatDate(nextCeremony.date, { day: "numeric", month: "short" })}`
              : "Add your first ceremony in Planner"}
          </p>
        </Card>

        <Card title="Shortlisted Partners" aside={<Link to="/vendors" className="card-aside-link">Explore All</Link>}>
          <div className="num">
            {savedVendorObjs.length} <small>shortlisted</small>
          </div>
          {savedVendorObjs.length > 0 ? (
            <div className="dash-saved-chips">
              {savedVendorObjs.map((v) => (
                <Link key={v.id} to={`/vendors/${v.id}`} className="dash-saved-chip">
                  <span>{v.name}</span>
                  <Icon name="arrowRight" size={11} />
                </Link>
              ))}
            </div>
          ) : (
            <p className="muted" style={{ margin: "8px 0 0", fontSize: "0.86rem" }}>
              No partners saved yet. Shortlist venues or caterers to compare side by side.
            </p>
          )}
        </Card>
      </div>

      {/* Interactive Wedding Budget & Cost Estimator */}
      <section className="matcher-box" aria-label="Wedding Budget Estimator">
        <div className="matcher-header">
          <div>
            <h2 className="dash-section-h2">
              <Icon name="sparkles" size={18} color="var(--gold-rich)" />
              <span>Wedding Budget &amp; Cost Estimator</span>
            </h2>
            <p className="muted" style={{ margin: "3px 0 0", fontSize: "0.86rem" }}>
              Adjust destination, aesthetic, and guest count to preview realistic category benchmarks.
            </p>
          </div>
          <span className={`dash-est-pill ${estTotal > matchBudget ? "is-warn" : ""}`}>
            Core Estimate: {inr(estTotal)}
          </span>
        </div>

        <div className="matcher-fields">
          <div className="field-wrap">
            <label htmlFor="est-city">Destination City</label>
            <select id="est-city" value={matchCity} onChange={(e) => setMatchCity(e.target.value)}>
              {availableCities.map((c) => (
                <option key={c} value={c}>{c}</option>
              ))}
            </select>
          </div>
          <div className="field-wrap">
            <label htmlFor="est-vibe">Ceremony Aesthetic</label>
            <select id="est-vibe" value={matchVibe} onChange={(e) => setMatchVibe(e.target.value)}>
              {THEMES.map((t) => (
                <option key={t} value={t}>{t}</option>
              ))}
            </select>
          </div>
          <div className="field-wrap">
            <label htmlFor="est-guests">Guest Count</label>
            <select id="est-guests" value={matchGuests} onChange={(e) => setMatchGuests(+e.target.value)}>
              <option value={100}>Intimate (100 guests)</option>
              <option value={250}>Classic (250 guests)</option>
              <option value={400}>Grand (400 guests)</option>
              <option value={600}>Royal (600+ guests)</option>
            </select>
          </div>
          <div className="field-wrap">
            <label htmlFor="est-budget">Budget Tier</label>
            <select id="est-budget" value={matchBudget} onChange={(e) => setMatchBudget(+e.target.value)}>
              <option value={1000000}>₹10L (Curated)</option>
              <option value={1500000}>₹15L (Balanced)</option>
              <option value={2500000}>₹25L (Premium)</option>
              <option value={4500000}>₹45L (Luxury Royal)</option>
            </select>
          </div>
        </div>

        <div className="matcher-result">
          <div className="matcher-result-text">
            <b>Recommended Breakdown for {matchGuests} Guests in {matchCity}</b>
            <p>
              Venue ~{inr(estVenue)} · Catering ~{inr(estCatering)} · Decor ~{inr(estDecor)} · Photo &amp; Film ~{inr(estPhoto)}
            </p>
            {estTotal > matchBudget ? (
              <small style={{ color: "var(--rose)", fontWeight: 600, display: "block", marginTop: "4px" }}>
                Core estimates ({inr(estTotal)}) exceed {inr(matchBudget)} for {matchGuests} guests — try a higher budget tier or fewer guests.
              </small>
            ) : (
              <small style={{ color: "var(--teal)", fontWeight: 600, display: "block", marginTop: "4px" }}>
                Leaves ~{inr(matchBudget - estTotal)} buffer for attire, hospitality &amp; rituals.
              </small>
            )}
          </div>
          <button type="button" className="btn dash-apply-btn" onClick={applyMatcherToBudget}>
            {matcherApplied ? (
              <>
                <Icon name="check" size={14} />
                <span>Applied to Studio</span>
              </>
            ) : (
              <span>Apply to My Budget</span>
            )}
          </button>
        </div>
      </section>

      {/* Ceremony Checklist with Filter Tabs & Empty States */}
      <Card
        title="Ceremony Checklist & Next Rituals"
        aside={
          <div className="dash-checklist-controls">
            <div className="dash-filter-pills" role="tablist" aria-label="Filter checklist tasks">
              {[
                { id: "all", label: `All (${allTasks.length})` },
                { id: "pending", label: `Pending (${pendingCount})` },
                { id: "done", label: `Done (${doneCount})` }
              ].map((f) => (
                <button
                  key={f.id}
                  type="button"
                  role="tab"
                  aria-selected={taskFilter === f.id}
                  className={`dash-filter-pill ${taskFilter === f.id ? "active" : ""}`}
                  onClick={() => setTaskFilter(f.id)}
                >
                  {f.label}
                </button>
              ))}
            </div>
            <Link to="/planner" className="card-aside-link">
              Manage in Planner
            </Link>
          </div>
        }
        className="mb"
      >
        {filteredTasks.length === 0 ? (
          <div className="empty" style={{ padding: "22px 12px" }}>
            {allTasks.length === 0 ? (
              <>
                No ceremony tasks yet.{" "}
                <Link to="/planner" style={{ fontWeight: 700, textDecoration: "underline" }}>
                  Add your ceremonies in Planner
                </Link>
                .
              </>
            ) : taskFilter === "pending" ? (
              "All ceremony tasks are complete. You are ready for the celebrations!"
            ) : (
              "No completed tasks yet. Check off items as your team finishes them."
            )}
          </div>
        ) : (
          <div className="dash-checklist">
            {filteredTasks.map((t) => (
              <label key={`${t.eventId}-${t.id}`} className="check">
                <input
                  type="checkbox"
                  checked={Boolean(t.done)}
                  onChange={() => toggleTask(t.eventId, t.id)}
                />
                <span className={t.done ? "strike" : ""}>{t.t}</span>
                <small className="muted">
                  {t.eventName} · {t.who}
                </small>
              </label>
            ))}
          </div>
        )}
      </Card>

      {/* Shubh Muhurat Auspicious Calendar (Cleanly Left-Aligned) */}
      <Card
        title={
          <span style={{ display: "inline-flex", alignItems: "center", gap: 8 }}>
            <Icon name="diya" size={19} color="var(--gold-rich)" />
            <span>2027 Shubh Muhurat Dates</span>
          </span>
        }
        aside={<span className="muted" style={{ fontSize: "0.82rem", fontWeight: 600 }}>Hindu Panchang 2027</span>}
      >
        <p className="muted" style={{ margin: "0 0 12px", fontSize: "0.88rem" }}>
          Aligned with sacred Nakshatras and auspicious lagnas. Select any date to update your studio countdown.
        </p>
        <div className="muhurat-grid">
          {liveMuhurats.map((m) => {
            const isCurrent = s.date === m.date;
            return (
              <div key={m.id} className={`muhurat-card ${isCurrent ? "active-date" : ""}`}>
                <span className="muhurat-badge">{m.season}</span>
                <div className="muhurat-date">{formatDate(m.date)}</div>
                <div className="muhurat-nakshatra">
                  <Icon name="sparkles" size={12} color="var(--gold)" />
                  <span>{m.nakshatra}</span>
                </div>
                <div className="muhurat-time">
                  <b>{m.tithi}</b>
                  <br />
                  <span>{m.muhuratTime}</span>
                </div>
                <small className="muhurat-highlight">{m.highlight}</small>
                <button
                  type="button"
                  className={`muhurat-btn ${isCurrent ? "selected" : ""}`}
                  onClick={() => set({ date: m.date })}
                >
                  {isCurrent ? "Active Wedding Date" : "Set as Wedding Date"}
                </button>
              </div>
            );
          })}
        </div>
      </Card>
    </div>
  );
}

export default Dashboard;
