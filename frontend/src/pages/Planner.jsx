import { useEffect, useMemo, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { useStore } from "../context/StoreContext";
import Card from "../components/Card";
import Icon from "../components/Icons";
import Progress from "../components/Progress";
import Donut from "../components/Donut";
import { VENDORS, CAT_PLAN, TRADITIONS } from "../data/mockData";
import { inr, newId, formatDate, parseLocalDate } from "../utils/helpers";

const TABLES = [1, 2, 3, 4];
const RSVP_CYCLE = { Pending: "Yes", Yes: "No", No: "Pending" };

const ceremonyMatchKey = (name) => {
  const clean = String(name || "").trim().toLowerCase();
  if (clean.includes("saat phere")) return "saat-phere";
  if (clean.includes("mehendi") && clean.includes("sangeet")) return "mehendi-sangeet";
  return clean;
};

const toLocalIsoDate = (dt) => {
  const y = dt.getFullYear();
  const m = String(dt.getMonth() + 1).padStart(2, "0");
  const d = String(dt.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
};

function Planner() {
  const { s, set, vendors } = useStore();
  const allVendors = vendors && vendors.length > 0 ? vendors : VENDORS;

  const events = Array.isArray(s.events) ? s.events : [];
  const guests = Array.isArray(s.guests) ? s.guests : [];
  const expenses = Array.isArray(s.expenses) ? s.expenses : [];
  const quotes = Array.isArray(s.quotes) ? s.quotes : [];
  const totalBudget = Number(s.budget) || 0;

  const [tab, setTab] = useState("timeline");
  const [ev, setEv] = useState("");
  const [evd, setEvd] = useState("");
  const [evErr, setEvErr] = useState("");
  const [confirmRemoveEv, setConfirmRemoveEv] = useState(null);

  const [g, setG] = useState("");
  const [gSide, setGSide] = useState("Bride");
  const [guestErr, setGuestErr] = useState("");
  const [guestFilter, setGuestFilter] = useState("all"); // "all" | "Bride" | "Groom" | "Pending"

  const [ex, setEx] = useState({ item: "", cat: "Venue", amt: "" });
  const [expenseErr, setExpenseErr] = useState("");
  const [budgetDraft, setBudgetDraft] = useState(() => String(s.budget ?? 0));

  const [packFeedback, setPackFeedback] = useState("");
  const feedbackTimerRef = useRef(null);

  useEffect(() => {
    setBudgetDraft(String(s.budget ?? 0));
  }, [s.budget]);

  useEffect(() => {
    return () => {
      if (feedbackTimerRef.current) clearTimeout(feedbackTimerRef.current);
    };
  }, []);

  const showPackMessage = (msg) => {
    setPackFeedback(msg);
    if (feedbackTimerRef.current) clearTimeout(feedbackTimerRef.current);
    feedbackTimerRef.current = setTimeout(() => setPackFeedback(""), 4200);
  };

  const spent = expenses.reduce((a, e) => a + (Number(e.amt) || 0), 0);
  const paidTotal = expenses.filter((e) => e.paid).reduce((a, e) => a + (Number(e.amt) || 0), 0);
  const dueTotal = Math.max(0, spent - paidTotal);
  const budgetDiff = totalBudget - spent;
  const isOverBudget = totalBudget > 0 && spent > totalBudget;

  const byCat = useMemo(() => {
    const knownKeys = new Set(Object.keys(CAT_PLAN));
    return Object.keys(CAT_PLAN)
      .map((k) => ({
        k,
        v: expenses
          .filter((e) => (knownKeys.has(e.cat) ? e.cat === k : k === "Other"))
          .reduce((a, e) => a + (Number(e.amt) || 0), 0)
      }))
      .filter((d) => d.v > 0);
  }, [expenses]);

  const sortedEvents = useMemo(
    () => [...events].sort((a, b) => (a.date || "9999-12-31").localeCompare(b.date || "9999-12-31")),
    [events]
  );

  const filteredGuests = useMemo(() => {
    if (guestFilter === "Bride" || guestFilter === "Groom") {
      return guests.filter((x) => x.side === guestFilter);
    }
    if (guestFilter === "Pending") {
      return guests.filter((x) => x.rsvp === "Pending");
    }
    return guests;
  }, [guests, guestFilter]);

  const tabs = [
    ["timeline", "Ceremonies & Rituals", "diya"],
    ["guests", `Guests & Seating (${guests.length})`, "guests"],
    ["budget", "Budget & Accounts", "rupee"],
    ["quotes", `Vendor Quotes (${quotes.length})`, "mail"]
  ];

  // Load a full cultural tradition ritual pack (skips ceremonies already present)
  const loadTraditionPack = (traditionName) => {
    const pack = TRADITIONS[traditionName];
    if (!pack) return;

    const baseWeddingDate = parseLocalDate(s.date || "2027-02-14") || new Date(2027, 1, 14);

    const existingKeys = new Set(events.map((evItem) => ceremonyMatchKey(evItem.name)));
    const freshCeremonies = pack.filter((ceremony) => !existingKeys.has(ceremonyMatchKey(ceremony.name)));

    if (freshCeremonies.length === 0) {
      set({ tradition: traditionName });
      showPackMessage(`All ${traditionName} ceremonies are already in your timeline.`);
      return;
    }

    const newEvents = freshCeremonies.map((ceremony) => {
      const ceremonyDate = new Date(
        baseWeddingDate.getFullYear(),
        baseWeddingDate.getMonth(),
        baseWeddingDate.getDate() - (ceremony.daysBefore || 0)
      );
      const dateStr = toLocalIsoDate(ceremonyDate);

      return {
        id: newId(),
        name: ceremony.name,
        date: dateStr,
        tasks: ceremony.tasks.map((task) => ({
          id: newId(),
          t: task.t,
          who: task.who,
          done: false
        }))
      };
    });

    set((o) => ({
      tradition: traditionName,
      events: [...(o.events || []), ...newEvents]
    }));

    showPackMessage(`Added ${newEvents.length} ${newEvents.length === 1 ? "ceremony" : "ceremonies"} for ${traditionName}.`);
  };

  return (
    <div className="planner-page">
      <div className="planner-header">
        <div>
          <span className="section-eyebrow">CEREMONIES, GUESTS &amp; BUDGET</span>
          <h1 style={{ margin: "2px 0 6px" }}>Wedding Planner &amp; Budget</h1>
          <p className="muted" style={{ margin: 0, fontSize: "0.94rem" }}>
            Coordinate ceremony timelines, guest RSVPs, banquet seating, accounts, and partner quotes in one workspace.
          </p>
        </div>
      </div>

      <div className="tabs" role="tablist" aria-label="Planner sections">
        {tabs.map(([k, label, iconName]) => (
          <button
            key={k}
            type="button"
            role="tab"
            aria-selected={tab === k}
            className={tab === k ? "on" : ""}
            onClick={() => setTab(k)}
            style={{ display: "inline-flex", alignItems: "center", gap: 7 }}
          >
            <Icon name={iconName} size={14} />
            <span>{label}</span>
          </button>
        ))}
      </div>

      {/* Tab 1: Ceremonies & Cultural Rituals */}
      {tab === "timeline" && (
        <>
          {/* Tradition Pack Loader Card */}
          <div className="tradition-box">
            <div className="tradition-text">
              <b style={{ display: "inline-flex", alignItems: "center", gap: 6 }}>
                <Icon name="diya" size={16} color="var(--gold-rich)" />
                <span>Cultural Ritual Pack Loader</span>
              </b>
              <p>
                Choose your family tradition to add milestone ceremonies (Roka, Haldi, Chooda, Bhaat, Saat Phere) with suggested family responsibilities.
              </p>
            </div>
            <div style={{ display: "flex", gap: "8px", flexWrap: "wrap", alignItems: "center" }}>
              <select
                aria-label="Select cultural tradition"
                value={s.tradition || "North Indian / Punjabi"}
                onChange={(e) => set({ tradition: e.target.value })}
                style={{ background: "#fff", fontWeight: 600 }}
              >
                {Object.keys(TRADITIONS).map((tr) => (
                  <option key={tr} value={tr}>
                    {tr}
                  </option>
                ))}
              </select>
              <button
                type="button"
                className="btn"
                onClick={() => loadTraditionPack(s.tradition || "North Indian / Punjabi")}
              >
                + Load Tradition Rituals
              </button>
            </div>
          </div>

          {packFeedback && (
            <div className="ok" role="status" style={{ marginBottom: "18px", display: "inline-flex", alignItems: "center", gap: 7 }}>
              <Icon name="checkCircle" size={15} color="var(--teal)" />
              <span>{packFeedback}</span>
            </div>
          )}

          {/* Add custom ceremony form */}
          <form
            className="inline"
            noValidate
            onSubmit={(e) => {
              e.preventDefault();
              setEvErr("");
              const cleanEv = ev.trim();
              if (!cleanEv) {
                setEvErr("Please enter a ceremony name (e.g. Sufi Night or Haldi).");
                return;
              }
              if (!evd) {
                setEvErr("Please select a date for this ceremony.");
                return;
              }
              set((o) => ({
                events: [...(o.events || []), { id: newId(), name: cleanEv, date: evd, tasks: [] }]
              }));
              setEv("");
              setEvd("");
            }}
          >
            <input
              aria-label="Custom ceremony name"
              placeholder="Custom ceremony (e.g. Sufi Night, Cocktail)"
              value={ev}
              onChange={(e) => {
                setEv(e.target.value);
                if (evErr) setEvErr("");
              }}
              style={{ flex: 1, minWidth: "220px" }}
            />
            <input
              type="date"
              aria-label="Ceremony date"
              value={evd}
              onChange={(e) => {
                setEvd(e.target.value);
                if (evErr) setEvErr("");
              }}
            />
            <button type="submit" className="btn">
              Add Ceremony
            </button>
          </form>
          {evErr && (
            <p role="alert" className="planner-inline-err">
              {evErr}
            </p>
          )}

          {/* Timeline of Ceremonies */}
          {sortedEvents.length === 0 ? (
            <Card className="mt">
              <div className="empty">
                <p style={{ margin: "0 0 8px" }}>No ceremonies in your timeline yet.</p>
                <p className="muted" style={{ margin: 0, fontSize: "0.86rem" }}>
                  Load a cultural ritual pack above or add your first custom ceremony.
                </p>
              </div>
            </Card>
          ) : (
            <div className="timeline">
              {sortedEvents.map((e) => {
                const tasks = Array.isArray(e.tasks) ? e.tasks : [];
                const d = tasks.filter((t) => t.done).length;
                const confirming = confirmRemoveEv === e.id;

                return (
                  <Card
                    key={e.id}
                    title={e.name}
                    aside={
                      <div style={{ display: "inline-flex", alignItems: "center", gap: "8px", flexWrap: "wrap" }}>
                        <small className="muted" style={{ fontWeight: 600 }}>
                          {formatDate(e.date)}
                        </small>
                        {confirming ? (
                          <div style={{ display: "inline-flex", gap: "4px", alignItems: "center" }}>
                            <button
                              type="button"
                              className="planner-confirm-del"
                              onClick={() => {
                                set((o) => ({ events: (o.events || []).filter((x) => x.id !== e.id) }));
                                setConfirmRemoveEv(null);
                              }}
                            >
                              Confirm
                            </button>
                            <button
                              type="button"
                              className="planner-cancel-del"
                              onClick={() => setConfirmRemoveEv(null)}
                            >
                              Cancel
                            </button>
                          </div>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setConfirmRemoveEv(e.id)}
                            aria-label={`Remove ceremony ${e.name}`}
                            className="planner-remove-btn"
                          >
                            Remove
                          </button>
                        )}
                      </div>
                    }
                  >
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "6px" }}>
                      <small className="muted">
                        {d}/{tasks.length} {tasks.length === 1 ? "ritual" : "rituals"} completed
                      </small>
                    </div>
                    <Progress v={tasks.length ? (d / tasks.length) * 100 : 0} />

                    {tasks.length === 0 ? (
                      <p className="muted" style={{ fontSize: "0.84rem", margin: "10px 0" }}>
                        No tasks added yet. Add a ritual or responsibility below.
                      </p>
                    ) : (
                      tasks.map((t) => (
                        <div key={t.id} className="check">
                          <label style={{ display: "flex", alignItems: "center", gap: "10px", flex: 1, cursor: "pointer" }}>
                            <input
                              type="checkbox"
                              checked={Boolean(t.done)}
                              onChange={() =>
                                set((o) => ({
                                  events: (o.events || []).map((x) =>
                                    x.id === e.id
                                      ? {
                                          ...x,
                                          tasks: (x.tasks || []).map((y) => (y.id === t.id ? { ...y, done: !y.done } : y))
                                        }
                                      : x
                                  )
                                }))
                              }
                            />
                            <span className={t.done ? "strike" : ""}>{t.t}</span>
                            <small className="muted">{t.who}</small>
                          </label>
                          <button
                            type="button"
                            onClick={() =>
                              set((o) => ({
                                events: (o.events || []).map((x) =>
                                  x.id === e.id ? { ...x, tasks: (x.tasks || []).filter((y) => y.id !== t.id) } : x
                                )
                              }))
                            }
                            aria-label={`Delete task ${t.t}`}
                            title="Delete task"
                            className="planner-icon-del"
                          >
                            <Icon name="x" size={13} />
                          </button>
                        </div>
                      ))
                    )}

                    <form
                      className="inline"
                      style={{ marginTop: "12px", marginBottom: 0 }}
                      onSubmit={(x) => {
                        x.preventDefault();
                        const f = new FormData(x.target);
                        const t = String(f.get("t") || "").trim();
                        const w = String(f.get("w") || "").trim();
                        if (!t) return;
                        set((o) => ({
                          events: (o.events || []).map((y) =>
                            y.id === e.id
                              ? {
                                  ...y,
                                  tasks: [...(y.tasks || []), { id: newId(), t, who: w || "Family", done: false }]
                                }
                              : y
                          )
                        }));
                        x.target.reset();
                      }}
                    >
                      <input name="t" aria-label={`Add task to ${e.name}`} placeholder="Add ritual or task..." style={{ flex: 1 }} />
                      <input name="w" aria-label="Assigned person" placeholder="Assigned to" style={{ width: "130px" }} />
                      <button type="submit" className="btn ghost">
                        Add
                      </button>
                    </form>
                  </Card>
                );
              })}
            </div>
          )}
        </>
      )}

      {/* Tab 2: Guests & Seating Studio */}
      {tab === "guests" && (
        <>
          <div className="grid g3">
            {["Yes", "Pending", "No"].map((r) => {
              const count = guests.filter((x) => x.rsvp === r).length;
              return (
                <Card key={r} title={r === "Yes" ? "Confirmed" : r === "Pending" ? "Awaiting Reply" : "Declined"}>
                  <div className="num">
                    {count} <small>{count === 1 ? "guest" : "guests"}</small>
                  </div>
                  <small className="muted">
                    {r === "Yes" && "Confirmed attendance"}
                    {r === "Pending" && "Follow-up recommended"}
                    {r === "No" && "Sent warm wishes"}
                  </small>
                </Card>
              );
            })}
          </div>

          <form
            className="inline mt"
            noValidate
            onSubmit={(e) => {
              e.preventDefault();
              setGuestErr("");
              if (!g.trim()) {
                setGuestErr("Please enter a guest or family name.");
                return;
              }
              set((o) => ({
                guests: [
                  ...(o.guests || []),
                  { id: newId(), name: g.trim(), side: gSide, rsvp: "Pending", table: 1 }
                ]
              }));
              setG("");
            }}
          >
            <input
              aria-label="Guest or family name"
              placeholder="Guest or family name (e.g. Sharma Family)"
              value={g}
              onChange={(e) => {
                setG(e.target.value);
                if (guestErr) setGuestErr("");
              }}
              style={{ flex: 1, minWidth: "220px" }}
            />
            <select aria-label="Family side" value={gSide} onChange={(e) => setGSide(e.target.value)}>
              <option value="Bride">Bride&apos;s Side</option>
              <option value="Groom">Groom&apos;s Side</option>
            </select>
            <button type="submit" className="btn">
              Add to Guest List
            </button>
          </form>
          {guestErr && (
            <p role="alert" className="planner-inline-err">
              {guestErr}
            </p>
          )}

          <Card
            title="Guest Directory & Table Assignments"
            aside={
              <div className="dash-filter-pills" role="tablist" aria-label="Filter guests">
                {[
                  { id: "all", label: `All (${guests.length})` },
                  { id: "Bride", label: "Bride's Side" },
                  { id: "Groom", label: "Groom's Side" },
                  { id: "Pending", label: "Pending" }
                ].map((f) => (
                  <button
                    key={f.id}
                    type="button"
                    role="tab"
                    aria-selected={guestFilter === f.id}
                    className={`dash-filter-pill ${guestFilter === f.id ? "active" : ""}`}
                    onClick={() => setGuestFilter(f.id)}
                  >
                    {f.label}
                  </button>
                ))}
              </div>
            }
            className="mt"
          >
            {filteredGuests.length === 0 ? (
              <div className="empty" style={{ padding: "20px 12px" }}>
                {guests.length === 0
                  ? "No guests added yet. Add family members or friends above to begin seating assignments."
                  : "No guests match this filter."}
              </div>
            ) : (
              filteredGuests.map((x) => (
                <div key={x.id} className="guest">
                  <span>
                    <b>{x.name}</b> <small className="muted">({x.side}&apos;s Side)</small>
                  </span>
                  <button
                    type="button"
                    className={`rsvp ${x.rsvp}`}
                    onClick={() =>
                      set((o) => ({
                        guests: (o.guests || []).map((y) =>
                          y.id === x.id ? { ...y, rsvp: RSVP_CYCLE[y.rsvp] || "Pending" } : y
                        )
                      }))
                    }
                    title="Click to cycle RSVP status"
                  >
                    {x.rsvp}
                  </button>
                  <select
                    aria-label={`Table for ${x.name}`}
                    value={x.table}
                    onChange={(e) =>
                      set((o) => ({
                        guests: (o.guests || []).map((y) => (y.id === x.id ? { ...y, table: +e.target.value } : y))
                      }))
                    }
                  >
                    {TABLES.map((t) => (
                      <option key={t} value={t}>
                        Round Table T{t}
                      </option>
                    ))}
                  </select>
                  <button
                    type="button"
                    onClick={() => set((o) => ({ guests: (o.guests || []).filter((y) => y.id !== x.id) }))}
                    aria-label={`Remove guest ${x.name}`}
                    title="Remove guest"
                    className="planner-del-box"
                  >
                    <Icon name="x" size={13} />
                  </button>
                </div>
              ))
            )}
          </Card>

          <Card title="Visual Banquet Seating Layout" className="mt">
            <div className="planner-seating-legend">
              <span><i className="legend-dot Yes" /> Confirmed</span>
              <span><i className="legend-dot Pending" /> Pending</span>
              <span><i className="legend-dot No" /> Declined</span>
            </div>
            <div className="seats">
              {TABLES.map((t) => {
                const seated = guests.filter((x) => x.table === t);
                return (
                  <div key={t} className="table">
                    <b>Table T{t}</b>
                    <small className="table-count-label">
                      {seated.length} {seated.length === 1 ? "guest" : "guests"}
                    </small>
                    <div className="table-dots">
                      {seated.length === 0 ? (
                        <small className="muted" style={{ fontSize: "0.72rem" }}>Open</small>
                      ) : (
                        seated.map((x) => (
                          <span key={x.id} className={`dot ${x.rsvp}`} title={`${x.name} (${x.rsvp})`}>
                            {((x.name || "?").trim()[0] || "?").toUpperCase()}
                          </span>
                        ))
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </Card>
        </>
      )}

      {/* Tab 3: Budget & Accounts */}
      {tab === "budget" && (
        <>
          <div className="grid g2">
            <Card title="Expenditure Breakdown by Category">
              <Donut data={byCat} />
            </Card>
            <Card title="Overall Budget Health">
              <div className="num">
                {inr(spent)} <small>committed of {inr(totalBudget)}</small>
              </div>
              <Progress v={totalBudget > 0 ? Math.min(100, (spent / totalBudget) * 100) : 0} />
              <div className="planner-budget-stats">
                <span>
                  Paid: <b style={{ color: "var(--teal)" }}>{inr(paidTotal)}</b>
                </span>
                <span>·</span>
                <span>
                  Payment Due: <b style={{ color: "#9C670C" }}>{inr(dueTotal)}</b>
                </span>
                <span>·</span>
                <span className={isOverBudget ? "dash-over-budget" : ""}>
                  {isOverBudget ? `Over by ${inr(Math.abs(budgetDiff))}` : `${inr(Math.max(0, budgetDiff))} remaining`}
                </span>
              </div>

              <div style={{ marginTop: "16px" }}>
                <label
                  htmlFor="planner-budget-target"
                  className="muted"
                  style={{ display: "block", fontSize: "0.84rem", fontWeight: 600, marginBottom: "5px" }}
                >
                  Target Wedding Budget (₹)
                </label>
                <input
                  id="planner-budget-target"
                  type="number"
                  min="0"
                  step="50000"
                  value={budgetDraft}
                  onChange={(e) => {
                    const val = e.target.value;
                    setBudgetDraft(val);
                    if (val !== "") {
                      const num = Number(val);
                      if (Number.isFinite(num) && num >= 0) {
                        set({ budget: num });
                      }
                    }
                  }}
                  onBlur={() => {
                    if (budgetDraft === "" || !Number.isFinite(Number(budgetDraft)) || Number(budgetDraft) < 0) {
                      setBudgetDraft(String(s.budget ?? 0));
                    }
                  }}
                  style={{ width: "100%", maxWidth: "260px" }}
                />
              </div>
            </Card>
          </div>

          <form
            className="inline mt"
            noValidate
            onSubmit={(e) => {
              e.preventDefault();
              setExpenseErr("");
              const cleanItem = ex.item.trim();
              const parsedAmt = Number(ex.amt);
              if (!cleanItem) {
                setExpenseErr("Please enter an expense description.");
                return;
              }
              if (!Number.isFinite(parsedAmt) || parsedAmt <= 0) {
                setExpenseErr("Expense amount must be greater than ₹0.");
                return;
              }
              set((o) => ({
                expenses: [
                  ...(o.expenses || []),
                  { id: newId(), item: cleanItem, cat: ex.cat, amt: parsedAmt, paid: false }
                ]
              }));
              setEx({ item: "", cat: "Venue", amt: "" });
            }}
          >
            <input
              aria-label="Expense description"
              placeholder="Expense description (e.g. Safa & Pagri booking)"
              value={ex.item}
              onChange={(e) => {
                setEx({ ...ex, item: e.target.value });
                if (expenseErr) setExpenseErr("");
              }}
              style={{ flex: 1, minWidth: "220px" }}
            />
            <select
              aria-label="Expense category"
              value={ex.cat}
              onChange={(e) => setEx({ ...ex, cat: e.target.value })}
            >
              {Object.keys(CAT_PLAN).map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
            <input
              type="number"
              aria-label="Expense amount in rupees"
              min="1"
              placeholder="Amount ₹"
              value={ex.amt}
              onChange={(e) => {
                setEx({ ...ex, amt: e.target.value });
                if (expenseErr) setExpenseErr("");
              }}
              style={{ width: "150px" }}
            />
            <button type="submit" className="btn">
              Add Expense
            </button>
          </form>
          {expenseErr && (
            <p role="alert" className="planner-inline-err">
              {expenseErr}
            </p>
          )}

          <Card title="Itemized Wedding Accounts & Advances" className="mt">
            {expenses.length === 0 ? (
              <div className="empty" style={{ padding: "20px 12px" }}>
                No expenses recorded yet. Add your first advance or vendor quote above to start tracking payments.
              </div>
            ) : (
              expenses.map((e) => (
                <div key={e.id} className="guest">
                  <span>
                    <b>{e.item}</b> <small className="muted">· {e.cat}</small>
                  </span>
                  <b>{inr(e.amt)}</b>
                  <button
                    type="button"
                    className={`rsvp ${e.paid ? "Yes" : "Pending"}`}
                    onClick={() =>
                      set((o) => ({
                        expenses: (o.expenses || []).map((y) => (y.id === e.id ? { ...y, paid: !y.paid } : y))
                      }))
                    }
                    title="Click to toggle Paid/Due status"
                  >
                    {e.paid ? "Paid" : "Payment Due"}
                  </button>
                  <button
                    type="button"
                    onClick={() => set((o) => ({ expenses: (o.expenses || []).filter((y) => y.id !== e.id) }))}
                    aria-label={`Delete expense ${e.item}`}
                    title="Delete expense"
                    className="planner-del-box"
                  >
                    <Icon name="x" size={13} />
                  </button>
                </div>
              ))
            )}
          </Card>
        </>
      )}

      {/* Tab 4: Vendor Quotes */}
      {tab === "quotes" && (
        <Card title="Submitted Quotation Inquiries">
          {quotes.length === 0 ? (
            <div className="empty">
              <p style={{ margin: "0 0 8px", fontWeight: 600, color: "var(--plum-deep)" }}>
                No quote inquiries submitted yet.
              </p>
              <p className="muted" style={{ margin: "0 0 16px" }}>
                Browse the Vendor Directory, open any partner profile, and request a direct quote for your dates.
              </p>
              <Link to="/vendors" className="btn">
                Explore Vendor Directory
              </Link>
            </div>
          ) : (
            quotes.map((q) => {
              const matchedVendor = allVendors.find((v) => String(v.id) === String(q.vid));
              return (
                <div key={q.id} className="guest">
                  <div>
                    {matchedVendor ? (
                      <Link to={`/vendors/${matchedVendor.id}`} style={{ fontWeight: 700, color: "var(--plum-deep)" }}>
                        {matchedVendor.name}
                      </Link>
                    ) : (
                      <b>{q.vendorName || "Vendor Partner"}</b>
                    )}
                    <span className="muted" style={{ display: "block", fontSize: "0.84rem" }}>
                      Package: {q.pkg}
                      {q.date ? ` · Sent ${formatDate(q.date)}` : ""}
                    </span>
                    <small style={{ color: "var(--mut)", fontStyle: "italic" }}>&ldquo;{q.note}&rdquo;</small>
                  </div>
                  <div style={{ display: "inline-flex", alignItems: "center", gap: "8px" }}>
                    <span className="rsvp Pending">Awaiting Reply</span>
                    <button
                      type="button"
                      onClick={() => set((o) => ({ quotes: (o.quotes || []).filter((y) => y.id !== q.id) }))}
                      aria-label="Remove quote inquiry"
                      title="Remove quote inquiry"
                      className="planner-del-box"
                    >
                      <Icon name="x" size={13} />
                    </button>
                  </div>
                </div>
              );
            })
          )}
        </Card>
      )}
    </div>
  );
}

export default Planner;
