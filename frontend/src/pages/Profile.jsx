import { useState, useEffect, useRef } from "react";
import { Link, useParams } from "react-router-dom";
import { useStore } from "../context/StoreContext";
import Arch from "../components/Arch";
import Icon from "../components/Icons";
import Stars from "../components/Stars";
import { VENDORS } from "../data/mockData";
import { inr, newId, toneForId } from "../utils/helpers";
import { normalizeImageSrc } from "../utils/imageUtils";

function Profile() {
  const { id } = useParams();
  const { s, set, vendors } = useStore();
  const allVendors = vendors && vendors.length > 0 ? vendors : VENDORS;
  const v = allVendors.find((x) => String(x.id) === String(id) || String(x._id) === String(id));
  const [pk, setPk] = useState(0);
  const [note, setNote] = useState("");
  const [quoteErr, setQuoteErr] = useState("");
  const [submittedPkg, setSubmittedPkg] = useState("");
  const [imgFailed, setImgFailed] = useState(false);
  const lastTrackedIdRef = useRef(null);

  const heroImageSrc = normalizeImageSrc(v?.image);

  useEffect(() => {
    setPk(0);
    setNote("");
    setSubmittedPkg("");
    setQuoteErr("");
    setImgFailed(false);
  }, [id, v?.image]);

  useEffect(() => {
    if (v && lastTrackedIdRef.current !== String(v.id)) {
      lastTrackedIdRef.current = String(v.id);
      set((o) => ({
        views: { ...(o.views || {}), [v.cat]: ((o.views || {})[v.cat] || 0) + 1 }
      }));
    }
  }, [v?.id, v?.cat]); // eslint-disable-line react-hooks/exhaustive-deps

  if (!v) {
    return (
      <div className="empty">
        <h2>Partner Not Found</h2>
        <p>The partner profile you requested does not exist or has moved.</p>
        <Link to="/vendors" className="btn">
          Back to Vendor Directory
        </Link>
      </div>
    );
  }

  const packages =
    Array.isArray(v.pk) && v.pk.length > 0
      ? v.pk
      : [["Custom Package", v.base || 100000, "Bespoke wedding service tailored to your celebration"]];
  const activePkg = packages[pk] || packages[0];
  const isSaved = (s.saved || []).some((x) => String(x) === String(v.id));
  const themeMatches = Boolean(s.theme && (v.themes || []).includes(s.theme));
  const vendorQuotes = (s.quotes || []).filter((q) => String(q.vid) === String(v.id));

  const formatPkgPrice = (amt) => {
    const num = Number(amt);
    const safeNum = Number.isFinite(num) ? num : 0;
    return v.cat === "Catering" ? `₹${safeNum.toLocaleString("en-IN")}/plate` : inr(safeNum);
  };

  const submit = (e) => {
    e.preventDefault();
    setQuoteErr("");
    const cleanNote = note.trim();
    if (!cleanNote) {
      setQuoteErr("Please share your wedding dates, guest count, or event requirements.");
      return;
    }
    const chosenPkgName = activePkg[0] || "Custom Package";
    set((o) => ({
      quotes: [
        ...(o.quotes || []),
        {
          id: newId(),
          vid: v.id,
          vendorName: v.name,
          pkg: chosenPkgName,
          note: cleanNote,
          date: new Date().toISOString()
        }
      ]
    }));
    setNote("");
    setSubmittedPkg(chosenPkgName);
  };

  return (
    <div className="profile-page">
      <div className="profile-top-bar">
        <Link to="/vendors" className="profile-back-link">
          <Icon name="arrowLeft" size={15} />
          <span>Back to Vendor Directory</span>
        </Link>
        <span className="section-eyebrow" style={{ margin: 0 }}>
          PARTNER PROFILE &amp; QUOTATIONS
        </span>
      </div>

      <div className="profile">
        <div className="profile-hero-media">
          {heroImageSrc && !imgFailed ? (
            <img
              src={heroImageSrc}
              alt={v.name}
              className="profile-hero-img"
              onError={() => setImgFailed(true)}
            />
          ) : (
            <Arch tone={toneForId(v.id)} className="pArch">
              <span style={{ fontSize: "2rem", marginBottom: "8px" }}>
                {(v.name || "SV").split(" ").map((w) => w[0]).slice(0, 2).join("")}
              </span>
              <b style={{ fontSize: "1.4rem" }}>{v.name}</b>
            </Arch>
          )}
          <div className="profile-hero-overlay">
            <span className="profile-hero-cat">{v.exp || "10+ yrs"} Experience</span>
            {v.verified && (
              <span className="profile-hero-exp">
                <Icon name="shield" size={11} color="var(--plum-deep)" style={{ marginRight: 4 }} />
                Audited
              </span>
            )}
          </div>
        </div>

        <div>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", flexWrap: "wrap", gap: "12px" }}>
            <div>
              <div style={{ display: "flex", alignItems: "center", gap: "10px", marginBottom: "4px", flexWrap: "wrap" }}>
                <small className="muted" style={{ textTransform: "uppercase", letterSpacing: "1px", fontWeight: 700 }}>
                  {v.cat} · {v.city}
                </small>
                {v.verified && (
                  <span className="verified-tag" style={{ display: "inline-flex", alignItems: "center", gap: 4 }}>
                    <Icon name="shield" size={12} color="var(--emerald)" />
                    <span>SubhVivah Verified</span>
                  </span>
                )}
              </div>
              <h1 style={{ margin: "4px 0 8px" }}>{v.name}</h1>
              {v.tagline && <p className="muted" style={{ fontSize: "1.02rem", margin: "0 0 10px" }}>{v.tagline}</p>}
            </div>

            <button
              type="button"
              className={`btn ghost ${isSaved ? "on" : ""}`}
              onClick={() =>
                set((o) => ({
                  saved: isSaved
                    ? (o.saved || []).filter((x) => String(x) !== String(v.id))
                    : [...(o.saved || []), v.id]
                }))
              }
              aria-pressed={isSaved}
              style={{ display: "inline-flex", alignItems: "center", gap: 6 }}
            >
              <Icon name="heart" size={14} color={isSaved ? "var(--rose)" : "currentColor"} />
              <span>{isSaved ? "Saved in Shortlist" : "Save to Shortlist"}</span>
            </button>
          </div>

          <div style={{ display: "flex", gap: "12px", alignItems: "center", flexWrap: "wrap", margin: "8px 0 16px" }}>
            <Stars r={v.rating} />
            {themeMatches ? (
              <span className="profile-theme-match">
                <Icon name="check" size={12} color="var(--teal)" />
                <span>Matches your {s.theme} aesthetic</span>
              </span>
            ) : (
              <span className="muted" style={{ fontSize: "0.88rem" }}>
                · Specializes in <b>{(v.themes || ["Royal Heritage"]).join(" & ")}</b>
              </span>
            )}
          </div>

          {/* SubhVivah Verified Trust Box */}
          {v.verified && (
            <div className="verified-audit-box">
              <b style={{ display: "flex", alignItems: "center", gap: 6 }}>
                <Icon name="shield" size={16} color="var(--gold-rich)" />
                <span>SubhVivah Verified Guarantee &amp; Audited Credentials</span>
              </b>
              <div className="verified-audit-list">
                {v.verifiedPoints?.map((p, idx) => (
                  <div key={idx} className="audit-item" style={{ display: "flex", alignItems: "center", gap: 6 }}>
                    <Icon name="check" size={12} color="var(--emerald)" />
                    <span>{p}</span>
                  </div>
                ))}
                <div className="audit-item" style={{ display: "flex", alignItems: "center", gap: 6 }}>
                  <Icon name="check" size={12} color="var(--emerald)" />
                  <span>Direct Booking Protection</span>
                </div>
              </div>
            </div>
          )}

          <p style={{ margin: "16px 0 8px", fontSize: "0.94rem" }}>
            <b>Aesthetics &amp; Styles:</b> {(v.themes || ["Royal Heritage"]).join(", ")}
          </p>

          <h3 style={{ marginTop: "24px" }}>Available Packages &amp; Service Tiers</h3>
          <div className="pkgs" role="radiogroup" aria-label="Service packages">
            {packages.map((p, i) => (
              <button
                key={`${p[0]}-${i}`}
                type="button"
                role="radio"
                aria-checked={pk === i}
                className={`pkg ${pk === i ? "on" : ""}`}
                onClick={() => setPk(i)}
              >
                <b>{p[0]}</b>
                <span>{formatPkgPrice(p[1])}</span>
                {v.cat === "Catering" && (
                  <small style={{ color: "var(--teal)", fontWeight: 600 }}>
                    ~{inr((Number(p[1]) || 0) * 250)} est. for 250 guests
                  </small>
                )}
                <small>{p[2]}</small>
              </button>
            ))}
          </div>

          {/* Request Quote Card */}
          <form onSubmit={submit} noValidate className="quote">
            <div style={{ width: "100%", display: "flex", justifyContent: "space-between", alignItems: "baseline", gap: "8px", flexWrap: "wrap" }}>
              <h3 style={{ margin: 0 }}>Request Direct Quotation</h3>
              {vendorQuotes.length > 0 && (
                <span className="muted" style={{ fontSize: "0.78rem", fontWeight: 600 }}>
                  {vendorQuotes.length} {vendorQuotes.length === 1 ? "request" : "requests"} sent
                </span>
              )}
            </div>
            <p className="muted" style={{ margin: 0, fontSize: "0.86rem" }}>
              Selected Package: <b>{activePkg[0]}</b> ({formatPkgPrice(activePkg[1])}). Direct studio response within 4 hours.
            </p>
            <label htmlFor="quote-note" className="sr-only">
              Event details and requirements
            </label>
            <textarea
              id="quote-note"
              required
              aria-invalid={Boolean(quoteErr)}
              placeholder="Share your ceremony dates, expected guest count, venue or dietary preferences..."
              value={note}
              onChange={(e) => {
                setNote(e.target.value);
                if (quoteErr) setQuoteErr("");
              }}
            />
            {quoteErr && (
              <p role="alert" style={{ margin: 0, fontSize: "0.82rem", fontWeight: 600, color: "var(--rose)" }}>
                {quoteErr}
              </p>
            )}
            <button type="submit" className="btn" style={{ display: "inline-flex", alignItems: "center", gap: 6 }}>
              <Icon name="send" size={15} />
              <span>Submit Quote Request</span>
            </button>
            {submittedPkg && (
              <p className="ok" role="status" style={{ display: "flex", alignItems: "center", gap: 6, flexWrap: "wrap" }}>
                <Icon name="checkCircle" size={16} color="var(--emerald)" />
                <span>
                  Quote request submitted for <b>{submittedPkg}</b>.{" "}
                  <Link to="/planner" style={{ fontWeight: 700, textDecoration: "underline", color: "var(--teal)" }}>
                    Track in Wedding Planner
                  </Link>
                </span>
              </p>
            )}
          </form>
        </div>
      </div>
    </div>
  );
}

export default Profile;
