import { useEffect, useMemo, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { useStore } from "../context/StoreContext";
import Card from "../components/Card";
import Icon from "../components/Icons";
import Progress from "../components/Progress";
import VendorCard from "../components/VendorCard";
import { VENDORS, CAT_PLAN, POPULAR_PACKAGES, THEMES, CATS } from "../data/mockData";
import { inr, COL, formatDate, days } from "../utils/helpers";

const STANDARD_CITIES = ["Jaipur", "Udaipur", "Delhi", "Goa", "Mumbai", "Jodhpur"];

const THEME_MAPPING = {
  "Royal Heritage": { category: "Royal", desc: "Palatial courtyards, heritage lighting & regal grand stages" },
  "Floral Pastel": { category: "Traditional", desc: "Pastel florals, lotus mandaps & soft daylight palette" },
  "Minimal Modern": { category: "Minimalist", desc: "Contemporary architectural lines & warm organic linens" },
  "Boho Garden": { category: "Destination", desc: "Emerald lawns, fairy-light canopies & sunset outdoor pheras" }
};

function Insights() {
  const { s, set, vendors, siteContent } = useStore();
  const allVendors = vendors && vendors.length > 0 ? vendors : VENDORS;
  const livePackages = siteContent?.popularPackages || POPULAR_PACKAGES;
  const [selectedCatFilter, setSelectedCatFilter] = useState("All");

  const expenses = Array.isArray(s.expenses) ? s.expenses : [];
  const savedList = Array.isArray(s.saved) ? s.saved : [];
  const events = Array.isArray(s.events) ? s.events : [];
  const totalBudget = Number(s.budget) || 0;
  const totalSpent = expenses.reduce((a, e) => a + (Number(e.amt) || 0), 0);
  const budgetDiff = totalBudget - totalSpent;
  const isOverTotalBudget = totalBudget > 0 && totalSpent > totalBudget;
  const spentPercent = totalBudget > 0 ? Math.round((totalSpent / totalBudget) * 100) : 0;

  const availableCities = useMemo(() => {
    const vendorCities = allVendors.map((v) => v.city).filter(Boolean);
    return Array.from(new Set([...vendorCities, ...STANDARD_CITIES, s.city].filter(Boolean)));
  }, [allVendors, s.city]);

  const [shortlistNotice, setShortlistNotice] = useState("");
  const prevSavedRef = useRef(savedList);
  const noticeTimerRef = useRef(null);

  useEffect(() => {
    const prev = prevSavedRef.current || [];
    if (savedList.length > prev.length) {
      const addedId = savedList.find((id) => !prev.some((x) => String(x) === String(id)));
      const addedVendor = allVendors.find((v) => String(v.id) === String(addedId));
      if (addedVendor) {
        setShortlistNotice(`${addedVendor.name} added to your shortlist. Showing your next best match.`);
        if (noticeTimerRef.current) clearTimeout(noticeTimerRef.current);
        noticeTimerRef.current = setTimeout(() => setShortlistNotice(""), 3200);
      }
    }
    prevSavedRef.current = savedList;
  }, [savedList, allVendors]);

  useEffect(() => {
    return () => {
      if (noticeTimerRef.current) clearTimeout(noticeTimerRef.current);
    };
  }, []);

  // 1. PREFERRED WEDDING THEMES ANALYSIS
  const themesData = useMemo(() => {
    const themeScores = {};
    THEMES.forEach((t) => {
      themeScores[t] = 0;
    });

    if (s.theme && themeScores[s.theme] !== undefined) {
      themeScores[s.theme] += 50;
    }

    savedList.forEach((id) => {
      const v = allVendors.find((x) => String(x.id) === String(id));
      if (v?.themes) {
        v.themes.forEach((t) => {
          if (themeScores[t] !== undefined) themeScores[t] += 25;
        });
      }
    });

    const maxThemeScore = Math.max(...Object.values(themeScores), 1);
    return Object.entries(themeScores)
      .sort((a, b) => b[1] - a[1])
      .map(([k, score], i) => {
        const info = THEME_MAPPING[k] || { category: "Custom", desc: "" };
        const percent = Math.min(Math.round((score / maxThemeScore) * 100), 100);
        return {
          themeName: k,
          specName: info.category,
          desc: info.desc,
          score: percent,
          isCurrent: k === s.theme,
          color: COL[i % COL.length]
        };
      });
  }, [s.theme, savedList, allVendors]);

  // 2. CATEGORY INTEREST BREAKDOWN (actual user exploration counts — no fake inflated defaults)
  const { viewsData, totalViews, topViewedCategory } = useMemo(() => {
    const baseViews = { Venue: 0, Decor: 0, Catering: 0, Photography: 0 };
    const rawViews = s.views || {};
    Object.keys(baseViews).forEach((k) => {
      baseViews[k] = Number(rawViews[k]) || 0;
    });

    const sum = Object.values(baseViews).reduce((a, b) => a + b, 0);
    const sorted = Object.entries(baseViews)
      .sort((a, b) => b[1] - a[1])
      .map(([k, count], i) => ({
        category: k,
        count,
        percentage: sum > 0 ? Math.round((count / sum) * 100) : 0,
        isTop: i === 0 && count > 0,
        color: i === 0 && count > 0 ? "var(--teal)" : "var(--plum-deep)"
      }));

    return {
      viewsData: sorted,
      totalViews: sum,
      topViewedCategory: sum > 0 ? sorted[0].category : null
    };
  }, [s.views]);

  // 3. BUDGET ALLOCATION PATTERNS & ALERTS
  const budgetCategories = useMemo(
    () =>
      Object.keys(CAT_PLAN).map((cat) => {
        const allocatedRatio = CAT_PLAN[cat] / 100;
        const allocatedAmt = Math.round(totalBudget * allocatedRatio);
        const catSpent = expenses
          .filter((e) => e.cat === cat)
          .reduce((a, e) => a + (Number(e.amt) || 0), 0);
        const usagePercent = allocatedAmt > 0 ? Math.round((catSpent / allocatedAmt) * 100) : 0;
        const isOverLimit = allocatedAmt > 0 && usagePercent >= 100;
        const isNearLimit = allocatedAmt > 0 && usagePercent >= 80 && !isOverLimit;

        return {
          category: cat,
          benchmarkPercent: CAT_PLAN[cat],
          allocatedAmt,
          catSpent,
          remaining: allocatedAmt - catSpent,
          usagePercent,
          isNearLimit,
          isOverLimit
        };
      }),
    [totalBudget, expenses]
  );

  const budgetAlerts = budgetCategories.filter((c) => c.isNearLimit || c.isOverLimit);

  // 3B. PENDING MILESTONES & AI PLANNING SUGGESTIONS (Budget + Vendor Comparisons + Milestones)
  const { pendingMilestones, totalTasksCount, completedTasksCount, planningSuggestions } = useMemo(() => {
    const sortedEvs = [...events].sort((a, b) =>
      (a.date || "9999-12-31").localeCompare(b.date || "9999-12-31")
    );
    const allTasks = sortedEvs.flatMap((ev) =>
      (ev.tasks || []).map((t) => ({
        ...t,
        eventId: ev.id,
        eventName: ev.name,
        eventDate: ev.date
      }))
    );
    const pending = allTasks.filter((t) => !t.done);
    const completed = allTasks.length - pending.length;

    const suggestions = [];

    // Signal 1: Budget Categories
    if (budgetAlerts.length > 0) {
      const topAlert = budgetAlerts[0];
      suggestions.push({
        id: "budget-alert",
        type: topAlert.isOverLimit ? "over" : "near",
        tag: "Budget Allocation",
        title: topAlert.isOverLimit
          ? `Rebalance ${topAlert.category} spend (${topAlert.usagePercent}% of target)`
          : `${topAlert.category} is nearing its benchmark (${topAlert.usagePercent}%)`,
        detail: topAlert.isOverLimit
          ? `You are over the recommended ${topAlert.category} share by ${inr(Math.abs(topAlert.remaining))}. Review advances or adjust your overall target in Planner.`
          : `Only ${inr(topAlert.remaining)} buffer remains in ${topAlert.category}. Lock final vendor quotes before adding extras.`,
        to: "/planner",
        cta: "Review Budget"
      });
    } else if (totalBudget > 0) {
      suggestions.push({
        id: "budget-healthy",
        type: "ok",
        tag: "Budget Health",
        title: `All category spends are within benchmark (${spentPercent}% committed)`,
        detail: `You have ${inr(Math.max(0, budgetDiff))} remaining across Venue, Catering, Decor, and Photography allocations.`,
        to: "/planner",
        cta: "Open Accounts"
      });
    }

    // Signal 2: Vendor Comparisons & Category Coverage
    const shortlistedVendors = savedList
      .map((id) => allVendors.find((v) => String(v.id) === String(id)))
      .filter(Boolean);
    const coveredCats = new Set(shortlistedVendors.map((v) => v.cat));
    const missingCats = CATS.filter((c) => !coveredCats.has(c));

    if (missingCats.length > 0) {
      suggestions.push({
        id: "vendor-coverage",
        type: "near",
        tag: "Vendor Comparison",
        title: `Shortlist & compare ${missingCats.slice(0, 2).join(" & ")} partners`,
        detail: `You have ${shortlistedVendors.length} shortlisted ${shortlistedVendors.length === 1 ? "partner" : "partners"}, but no saved options yet for ${missingCats.join(", ")}. Compare 2–3 quotes side by side to lock rates early.`,
        to: `/vendors?cat=${missingCats[0]}`,
        cta: `Compare ${missingCats[0]}`
      });
    } else {
      suggestions.push({
        id: "vendor-compare-ready",
        type: "ok",
        tag: "Vendor Comparison",
        title: `All 4 core categories shortlisted (${shortlistedVendors.length} partners)`,
        detail: `Compare your shortlisted partners side by side on verified audit points, ratings, and package inclusions before signing contracts.`,
        to: "/vendors?shortlist=1",
        cta: "Compare Shortlist"
      });
    }

    // Signal 3: Pending Milestones
    if (pending.length > 0) {
      const nextTask = pending[0];
      const daysLeft = days(s.date);
      suggestions.push({
        id: "milestones-pending",
        type: pending.length >= 4 ? "near" : "ok",
        tag: "Pending Milestones",
        title: `${pending.length} pending ${pending.length === 1 ? "ritual task" : "ritual tasks"} remaining (${daysLeft} days to wedding)`,
        detail: `Next priority: "${nextTask.t}" for ${nextTask.eventName} (assigned to ${nextTask.who || "Family"}${nextTask.eventDate ? `, ${formatDate(nextTask.eventDate)}` : ""}).`,
        to: "/planner",
        cta: "Manage Timeline"
      });
    } else {
      suggestions.push({
        id: "milestones-complete",
        type: "ok",
        tag: "Milestones Complete",
        title: allTasks.length > 0 ? "All ceremony milestones completed!" : "Start your cultural ceremony timeline",
        detail:
          allTasks.length > 0
            ? `Every planned task (${completed}/${allTasks.length}) is checked off. Review guest seating and final vendor confirmations.`
            : "Load a cultural ritual pack (North Indian, Marwari, or South Indian) in Planner to track responsibilities.",
        to: "/planner",
        cta: "Open Planner"
      });
    }

    return {
      pendingMilestones: pending,
      totalTasksCount: allTasks.length,
      completedTasksCount: completed,
      planningSuggestions: suggestions
    };
  }, [events, budgetAlerts, totalBudget, spentPercent, budgetDiff, savedList, allVendors, s.date]);

  // 4. CURATED SERVICE PACKAGES
  const displayedPackages = livePackages.filter(
    (p) => selectedCatFilter === "All" || p.category === selectedCatFilter
  );

  // 5. SUGGESTED PARTNERS BY PREFERENCES
  const savedSet = useMemo(() => new Set(savedList.map(String)), [savedList]);
  const estCateringGuests = Math.max(250, (s.guests || []).length);

  const suggestedVendors = useMemo(
    () =>
      allVendors
        .filter((v) => !savedSet.has(String(v.id)))
        .map((v) => {
          let score = 15; // Curated directory baseline
          const matchReasons = [];

          if (v.city === s.city) {
            score += 30;
            matchReasons.push(`Located in your wedding destination (${v.city})`);
          }

          if (v.themes && v.themes.includes(s.theme)) {
            score += 25;
            matchReasons.push(`Matches your ${s.theme} aesthetic`);
          }

          if (topViewedCategory && v.cat === topViewedCategory) {
            score += 15;
            matchReasons.push(`Aligned with your top explored category (${v.cat})`);
          }

          if (totalBudget > 0) {
            const catBudget = (CAT_PLAN[v.cat] ? CAT_PLAN[v.cat] / 100 : 0.2) * totalBudget;
            const estimatedVendorCost = v.cat === "Catering" ? v.base * estCateringGuests : v.base;
            if (estimatedVendorCost <= catBudget) {
              score += 15;
              matchReasons.push(
                v.cat === "Catering"
                  ? `Estimated ${estCateringGuests}-guest catering (${inr(estimatedVendorCost)}) fits your budget`
                  : `Starting rate fits your ${v.cat} allocation`
              );
            }
          }

          if (v.verified) {
            score += 10;
            matchReasons.push("SubhVivah Verified with audited quality guarantee");
          }

          if (v.rating >= 4.7) {
            score += 10;
            matchReasons.push(`Top couple satisfaction (${v.rating}/5 rating)`);
          }

          if (matchReasons.length === 0) {
            matchReasons.push(`Curated ${v.cat.toLowerCase()} partner in ${v.city} (${v.rating}/5 rating)`);
          }

          return {
            vendor: v,
            score: Math.min(99, score),
            matchReasons
          };
        })
        .sort((a, b) => b.score - a.score)
        .slice(0, 3),
    [allVendors, savedSet, s.city, s.theme, topViewedCategory, totalBudget, estCateringGuests]
  );

  return (
    <div className="insights-page">
      {/* Header */}
      <div className="insights-header">
        <span className="section-eyebrow">AI BEHAVIOR &amp; DATA INSIGHTS</span>
        <h1 style={{ margin: "2px 0 6px" }}>AI Styling &amp; Vendor Insights</h1>
        <p className="muted" style={{ fontSize: "0.94rem", margin: 0, maxWidth: "760px", lineHeight: 1.55 }}>
          Rule-based AI planning suggestions across your wedding themes, budget categories, vendor comparisons, and pending ceremony milestones.
        </p>
      </div>

      {/* Quick Interactive Context Bar */}
      <div className="insights-context-bar">
        <div className="insights-context-stats">
          <div>
            <small>Current Aesthetic</small>
            <b>{s.theme || "Floral Pastel"}</b>
          </div>
          <div className="insights-context-sep">
            <small>Destination</small>
            <b>{s.city || "Jaipur"}</b>
          </div>
          <div className="insights-context-sep">
            <small>Total Budget</small>
            <b>{inr(totalBudget)}</b>
          </div>
          <div className="insights-context-sep">
            <small>Shortlisted</small>
            <b>
              {savedList.length} {savedList.length === 1 ? "Partner" : "Partners"}
            </b>
          </div>
        </div>

        <div className="insights-context-controls">
          <div className="insights-switch-field">
            <label htmlFor="insights-city-select">Destination</label>
            <select
              id="insights-city-select"
              value={s.city || availableCities[0]}
              onChange={(e) => set({ city: e.target.value })}
            >
              {availableCities.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>
          <div className="insights-switch-field">
            <label htmlFor="insights-theme-select">Aesthetic</label>
            <select
              id="insights-theme-select"
              value={s.theme || THEMES[0]}
              onChange={(e) => set({ theme: e.target.value })}
            >
              {THEMES.map((t) => (
                <option key={t} value={t}>
                  {t} ({THEME_MAPPING[t]?.category})
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {/* AI Planning Suggestions & Pending Milestones */}
      <div className="grid g2 mb">
        <Card
          title="AI Planning Suggestions"
          aside={<span className="insights-tag-teal">Rule-Based Advisory</span>}
        >
          <p className="muted" style={{ fontSize: "0.86rem", margin: "0 0 14px" }}>
            Actionable recommendations synthesized from your budget categories, vendor comparisons, and upcoming milestones:
          </p>
          <div style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
            {planningSuggestions.map((item) => (
              <div
                key={item.id}
                className={`insights-alert-row ${item.type === "over" ? "is-over" : item.type === "near" ? "is-near" : ""}`}
                style={
                  item.type === "ok"
                    ? {
                        background: "rgba(31, 122, 109, 0.06)",
                        border: "1px solid rgba(31, 122, 109, 0.22)"
                      }
                    : undefined
                }
              >
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ display: "flex", alignItems: "center", gap: "8px", flexWrap: "wrap", marginBottom: "4px" }}>
                    <span className="insights-tag-soft">{item.tag}</span>
                    <b style={{ color: "var(--plum-deep)", fontSize: "0.88rem" }}>{item.title}</b>
                  </div>
                  <p className="muted" style={{ margin: 0, fontSize: "0.82rem", lineHeight: 1.45 }}>
                    {item.detail}
                  </p>
                </div>
                <Link to={item.to} className="btn ghost" style={{ whiteSpace: "nowrap", fontSize: "0.78rem", padding: "6px 12px" }}>
                  {item.cta}
                </Link>
              </div>
            ))}
          </div>
        </Card>

        <Card
          title="Pending Milestones & Readiness"
          aside={
            <Link to="/planner" className="card-aside-link">
              Open Timeline
            </Link>
          }
        >
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", gap: "8px", marginBottom: "8px" }}>
            <div className="num" style={{ margin: 0, fontSize: "1.45rem" }}>
              {completedTasksCount}/{totalTasksCount} <small>milestones done</small>
            </div>
            <span className="muted" style={{ fontSize: "0.82rem", fontWeight: 700 }}>
              {pendingMilestones.length} pending
            </span>
          </div>
          <Progress v={totalTasksCount ? (completedTasksCount / totalTasksCount) * 100 : 0} />

          {pendingMilestones.length === 0 ? (
            <div className="empty" style={{ padding: "18px 12px", marginTop: "12px" }}>
              {totalTasksCount > 0
                ? "All ceremony milestones are complete. You are on track for the celebrations!"
                : "No milestones yet. Add ceremonies or load a ritual pack in Planner."}
            </div>
          ) : (
            <div style={{ display: "flex", flexDirection: "column", gap: "8px", marginTop: "14px" }}>
              {pendingMilestones.slice(0, 4).map((m) => (
                <div
                  key={`${m.eventId}-${m.id}`}
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    gap: "10px",
                    flexWrap: "wrap",
                    padding: "9px 12px",
                    borderRadius: "10px",
                    background: "var(--bg-warm)",
                    border: "1px solid var(--line)"
                  }}
                >
                  <div style={{ minWidth: 0, flex: "1 1 180px" }}>
                    <b style={{ display: "block", fontSize: "0.86rem", color: "var(--plum-deep)" }}>{m.t}</b>
                    <small className="muted" style={{ fontSize: "0.76rem" }}>
                      {m.eventName}
                      {m.eventDate ? ` · ${formatDate(m.eventDate, { day: "numeric", month: "short" })}` : ""}
                    </small>
                  </div>
                  <span className="insights-tag-amber">{m.who || "Family"}</span>
                </div>
              ))}
              {pendingMilestones.length > 4 && (
                <Link to="/planner" className="insights-pkg-link" style={{ marginTop: "4px" }}>
                  <span>View all {pendingMilestones.length} pending milestones</span>
                  <Icon name="arrowRight" size={12} />
                </Link>
              )}
            </div>
          )}
        </Card>
      </div>

      {/* Grid: Theme Affinity & Category Focus */}
      <div className="grid g2 mb">
        {/* Wedding Theme Affinity */}
        <Card title="Wedding Aesthetic Affinity">
          <p className="muted" style={{ fontSize: "0.86rem", margin: "0 0 14px" }}>
            Calculated from your active aesthetic (<b>{s.theme}</b>) and shortlisted partners:
          </p>
          <div className="insights-meter-list">
            {themesData.map((td) => (
              <div key={td.themeName} className={`insights-meter-item ${td.isCurrent ? "is-highlight-gold" : ""}`}>
                <div className="insights-meter-top">
                  <div className="insights-meter-labels">
                    <b>{td.themeName}</b>
                    <span className="insights-tag-soft">{td.specName}</span>
                    {td.isCurrent && <span className="insights-tag-gold">Active</span>}
                  </div>
                  <b style={{ fontSize: "0.84rem", color: td.color }}>{td.score}% Match</b>
                </div>
                <div className="insights-bar-track">
                  <div style={{ width: `${td.score}%`, background: td.color }} />
                </div>
                <small className="muted" style={{ display: "block", marginTop: "4px", fontSize: "0.75rem" }}>
                  {td.desc}
                </small>
              </div>
            ))}
          </div>
        </Card>

        {/* Category Interest Breakdown */}
        <Card title="Category Interest Breakdown">
          <p className="muted" style={{ fontSize: "0.86rem", margin: "0 0 14px" }}>
            {topViewedCategory ? (
              <>
                Based on partner profiles you have explored ({totalViews} total views). Current top focus:{" "}
                <b style={{ color: "var(--teal)" }}>{topViewedCategory}</b>.
              </>
            ) : (
              "Explore partner profiles in the Vendor Directory to build your personalized interest profile."
            )}
          </p>

          <div className="insights-meter-list">
            {viewsData.map((vd) => (
              <div key={vd.category} className={`insights-meter-item ${vd.isTop ? "is-highlight-teal" : ""}`}>
                <div className="insights-meter-top">
                  <div className="insights-meter-labels">
                    <b>{vd.category}</b>
                    {vd.isTop && <span className="insights-tag-teal">Top Focus</span>}
                  </div>
                  <span style={{ fontSize: "0.84rem", fontWeight: 700, color: vd.color }}>
                    {vd.count} {vd.count === 1 ? "view" : "views"} ({vd.percentage}%)
                  </span>
                </div>
                <div className="insights-bar-track">
                  <div style={{ width: `${vd.percentage}%`, background: vd.color }} />
                </div>
              </div>
            ))}
          </div>

          {/* Direct category shortcuts */}
          <div className="insights-shortcuts">
            <small className="muted" style={{ display: "block", marginBottom: "8px", fontSize: "0.78rem" }}>
              Jump directly to curated partners by category:
            </small>
            <div style={{ display: "flex", gap: "6px", flexWrap: "wrap" }}>
              {CATS.map((cat) => (
                <Link
                  key={cat}
                  to={`/vendors?cat=${cat}`}
                  className="btn ghost insights-cat-shortcut"
                >
                  <span>Explore {cat}</span>
                  <Icon name="arrowRight" size={12} />
                </Link>
              ))}
            </div>
          </div>
        </Card>
      </div>

      {/* Budget Allocation & Benchmarks */}
      <Card
        title="Budget Allocation & Category Benchmarks"
        aside={
          <Link to="/planner" className="card-aside-link">
            Adjust in Planner
          </Link>
        }
        className="mb"
      >
        {/* KPI Summary Strip */}
        <div className="insights-kpi-strip">
          <div className="insights-kpi-box is-plum">
            <small>Total Target Budget</small>
            <b>{inr(totalBudget)}</b>
          </div>
          <div className="insights-kpi-box is-rose">
            <small>Committed / Spent</small>
            <b>
              {inr(totalSpent)} ({spentPercent}%)
            </b>
          </div>
          <div className={`insights-kpi-box ${isOverTotalBudget ? "is-rose" : "is-teal"}`}>
            <small>{isOverTotalBudget ? "Over Target Budget" : "Remaining Balance"}</small>
            <b>{isOverTotalBudget ? `+${inr(Math.abs(budgetDiff))}` : inr(Math.max(0, budgetDiff))}</b>
          </div>
        </div>

        {/* Category Limit Alerts */}
        {budgetAlerts.length > 0 && (
          <div style={{ marginBottom: "20px" }}>
            <div style={{ display: "flex", alignItems: "center", gap: "8px", marginBottom: "8px" }}>
              <Icon name="alertTriangle" size={16} color="var(--rose)" />
              <b style={{ fontSize: "0.9rem", color: "var(--rose)" }}>Category Budget Alerts</b>
            </div>
            <div style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
              {budgetAlerts.map((b) => (
                <div
                  key={b.category}
                  className={`insights-alert-row ${b.isOverLimit ? "is-over" : "is-near"}`}
                >
                  <div>
                    <b>{b.category} Budget Notice:</b> Currently at <b>{b.usagePercent}%</b> of recommended allocation (
                    {inr(b.catSpent)} of {inr(b.allocatedAmt)}).
                  </div>
                  <span style={{ fontSize: "0.76rem", fontWeight: 700, color: b.isOverLimit ? "var(--rose)" : "#8A5600" }}>
                    {b.isOverLimit
                      ? `Over by ${inr(Math.abs(b.remaining))}`
                      : `Buffer Remaining: ${inr(b.remaining)}`}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Category Breakdown Table */}
        <div className="scroll">
          <table className="insights-table">
            <thead>
              <tr>
                <th>Category</th>
                <th>Benchmark</th>
                <th>Target Share</th>
                <th>Actual Spend</th>
                <th>Utilization</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {budgetCategories.map((bc) => {
                const barColor = bc.isOverLimit
                  ? "var(--rose)"
                  : bc.isNearLimit
                  ? "var(--gold-rich)"
                  : "var(--teal)";
                return (
                  <tr key={bc.category}>
                    <td style={{ fontWeight: 700, color: "var(--plum-deep)" }}>{bc.category}</td>
                    <td>{bc.benchmarkPercent}%</td>
                    <td>{inr(bc.allocatedAmt)}</td>
                    <td style={{ fontWeight: 600 }}>{inr(bc.catSpent)}</td>
                    <td style={{ minWidth: "150px" }}>
                      <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                        <div className="insights-bar-track" style={{ flex: 1, height: "6px" }}>
                          <div style={{ width: `${Math.min(bc.usagePercent, 100)}%`, background: barColor }} />
                        </div>
                        <span style={{ fontSize: "0.78rem", fontWeight: 700, minWidth: "36px" }}>
                          {bc.usagePercent}%
                        </span>
                      </div>
                    </td>
                    <td>
                      {bc.isOverLimit ? (
                        <span className="insights-status-pill is-over">Over Limit</span>
                      ) : bc.isNearLimit ? (
                        <span className="insights-status-pill is-near">Nearing Limit</span>
                      ) : (
                        <span className="insights-status-pill is-ok">On Track</span>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </Card>

      {/* Curated Wedding Service Packages */}
      <Card title="Curated Wedding Packages" className="mb">
        <div className="insights-pkg-head">
          <p className="muted" style={{ margin: 0, fontSize: "0.86rem" }}>
            Popular partner packages selected for transparent rate cards and verified execution:
          </p>
          <div className="dash-filter-pills" role="tablist" aria-label="Filter packages by category">
            {["All", ...CATS].map((c) => (
              <button
                key={c}
                type="button"
                role="tab"
                aria-selected={selectedCatFilter === c}
                className={`dash-filter-pill ${selectedCatFilter === c ? "active" : ""}`}
                onClick={() => setSelectedCatFilter(c)}
              >
                {c}
              </button>
            ))}
          </div>
        </div>

        {displayedPackages.length === 0 ? (
          <div className="empty" style={{ padding: "20px 12px" }}>
            No curated packages in this category yet.
          </div>
        ) : (
          <div className="insights-pkg-grid">
            {displayedPackages.map((pkg) => {
              const matchedVendor = allVendors.find(
                (v) => (v.name || "").toLowerCase() === (pkg.vendor || "").toLowerCase()
              );
              return (
                <div key={pkg.id} className="insights-pkg-card">
                  <div>
                    <div className="insights-pkg-badges">
                      <span className="insights-tag-soft">{pkg.category}</span>
                      <span className="insights-tag-amber">{pkg.tag}</span>
                    </div>
                    <h4 className="insights-pkg-title">{pkg.name}</h4>
                    <small className="muted" style={{ display: "block", marginBottom: "8px" }}>
                      By {pkg.vendor}
                    </small>
                    <p className="insights-pkg-desc">{pkg.desc}</p>
                  </div>

                  <div className="insights-pkg-foot">
                    <div className="insights-pkg-price-row">
                      <b>{pkg.priceFormatted}</b>
                      <span style={{ fontSize: "0.76rem", fontWeight: 700, color: "var(--teal)" }}>
                        {pkg.selections} Bookings
                      </span>
                    </div>
                    <div className="insights-bar-track" style={{ height: "5px", marginBottom: "10px" }}>
                      <div
                        style={{
                          width: `${Math.min(100, Math.round((pkg.selections / 150) * 100))}%`,
                          background: "var(--gold-rich)"
                        }}
                      />
                    </div>
                    <Link
                      to={matchedVendor ? `/vendors/${matchedVendor.id}` : `/vendors?cat=${pkg.category}`}
                      className="insights-pkg-link"
                    >
                      <span>View Partner Details</span>
                      <Icon name="arrowRight" size={12} />
                    </Link>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </Card>

      {/* Recommended Partners */}
      <Card title={`Recommended Partners for ${s.city || "Jaipur"} · ${s.theme || "Floral Pastel"}`}>
        <p className="muted" style={{ margin: "0 0 16px", fontSize: "0.86rem", lineHeight: 1.5 }}>
          Handpicked partners aligned with your destination city, budget comfort zone, and selected aesthetic.
        </p>

        {shortlistNotice && (
          <div className="ok" role="status" style={{ marginBottom: "14px", display: "inline-flex", alignItems: "center", gap: 6 }}>
            <Icon name="checkCircle" size={15} color="var(--teal)" />
            <span>{shortlistNotice}</span>
          </div>
        )}

        {suggestedVendors.length === 0 ? (
          <div className="empty" style={{ padding: "24px 12px" }}>
            <p style={{ margin: "0 0 12px" }}>
              You have already shortlisted all available partners in the directory!
            </p>
            <Link to="/vendors?shortlist=1" className="btn ghost">
              Review Your Shortlist
            </Link>
          </div>
        ) : (
          <div className="grid g3">
            {suggestedVendors.map(({ vendor, score, matchReasons }) => (
              <div key={vendor.id} style={{ display: "flex", flexDirection: "column" }}>
                <VendorCard v={vendor} />

                <div className="insights-match-box">
                  <div className="insights-match-head">
                    <b>
                      <Icon name="sparkles" size={13} color="var(--teal)" />
                      <span>Why This Matches You</span>
                    </b>
                    <span className="insights-tag-teal">{score}% Match</span>
                  </div>
                  <ul>
                    {matchReasons.map((reason, rIdx) => (
                      <li key={rIdx}>{reason}</li>
                    ))}
                  </ul>
                </div>
              </div>
            ))}
          </div>
        )}
      </Card>
    </div>
  );
}

export default Insights;
