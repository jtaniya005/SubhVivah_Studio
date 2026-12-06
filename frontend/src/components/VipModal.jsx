import { useState, useEffect, useRef, useMemo } from "react";
import { useStore } from "../context/StoreContext";
import Icon from "./Icons";

const VIP_DIRECTORS = [
  {
    name: "Gayatri Sen",
    title: "Senior Vivah Director",
    exp: "14+ years in Palace & Royal Weddings",
    phone: "+91 98200 48291",
    specialty: "Heritage Palaces & Royal Rate Negotiations",
    image: "https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?w=160&auto=format&fit=crop&q=80"
  },
  {
    name: "Raghavendra Singh",
    title: "Director of Royal Hospitality",
    exp: "12+ years in Destination Weddings",
    phone: "+91 98110 39281",
    specialty: "Catering Menus & Auspicious Vedic Muhurats",
    image: "https://images.unsplash.com/photo-1560250097-0b93528c311a?w=160&auto=format&fit=crop&q=80"
  }
];

const SERVICE_PILLS = [
  { id: "venues", label: "Palaces & Venues", desc: "Heritage forts, havelis & lakefront decks" },
  { id: "catering", label: "Royal Catering", desc: "Awadhi khansamas & bespoke gourmet tasting" },
  { id: "decor", label: "Mandap & Floral Decor", desc: "3D visual sketches & couture mandaps" },
  { id: "muhurat", label: "Vedic Pandits", desc: "Nakshatra alignment & cultural priests" },
  { id: "full", label: "Full White-Glove", desc: "End-to-end luxury management & guest care" }
];

const BASE_VIP_CITIES = ["Jaipur", "Udaipur", "Delhi", "Goa", "Mumbai", "Jodhpur"];

export default function VipModal({ isOpen, onClose }) {
  const { s, set } = useStore();

  const [services, setServices] = useState(["venues", "decor"]);
  const [coupleName, setCoupleName] = useState(
    s.couple && s.couple !== "Royal Wedding Celebration" ? s.couple : ""
  );
  const [city, setCity] = useState(s.city || "Jaipur");
  const [budgetTier, setBudgetTier] = useState("₹25 - ₹40 Lakhs (Balanced Royal)");
  const [guests, setGuests] = useState("250 Guests (Classic Royal)");
  const [phone, setPhone] = useState("");
  const [contactMode, setContactMode] = useState("WhatsApp");
  const [copiedCode, setCopiedCode] = useState(false);
  const [editing, setEditing] = useState(false);
  const [formError, setFormError] = useState("");
  const [imgFailed, setImgFailed] = useState(false);
  const copyTimerRef = useRef(null);

  const cityOptions = useMemo(() => {
    const normalized = s.city === "Delhi NCR" ? "Delhi" : s.city;
    return Array.from(new Set([...BASE_VIP_CITIES, normalized, city].filter(Boolean)));
  }, [s.city, city]);

  // Sync latest couple name & city whenever modal opens so edits made on Dashboard reflect here
  useEffect(() => {
    if (!isOpen) return;
    const details = s.conciergeDetails;
    if (details?.coupleName) {
      setCoupleName(details.coupleName);
    } else if (s.couple && s.couple !== "Royal Wedding Celebration") {
      setCoupleName(s.couple);
    }
    const targetCity = details?.city || (s.city === "Delhi NCR" ? "Delhi" : s.city);
    if (targetCity) setCity(targetCity);
    if (Array.isArray(details?.services) && details.services.length) setServices(details.services);
    if (details?.budgetTier) setBudgetTier(details.budgetTier);
    if (details?.guests) setGuests(details.guests);
    if (details?.phone) setPhone(details.phone);
    if (details?.contactMode) setContactMode(details.contactMode);
    setFormError("");
    setImgFailed(false);
    setCopiedCode(false);
    setEditing(false);
  }, [isOpen, s.couple, s.city, s.conciergeDetails]);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [isOpen, onClose]);

  useEffect(() => {
    return () => {
      if (copyTimerRef.current) clearTimeout(copyTimerRef.current);
    };
  }, []);

  if (!isOpen) return null;

  const toggleService = (id) => {
    setServices((prev) =>
      prev.includes(id) ? (prev.length > 1 ? prev.filter((x) => x !== id) : prev) : [...prev, id]
    );
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    setFormError("");

    const cleanCouple = coupleName.trim();
    if (!cleanCouple) {
      setFormError("Please enter the couple or family name.");
      return;
    }

    const cleanPhone = phone.trim();
    const digitsOnly = cleanPhone.replace(/\D/g, "");
    if (!cleanPhone || !/^[+\d\s\-()]+$/.test(cleanPhone) || digitsOnly.length < 10 || digitsOnly.length > 15) {
      setFormError("Please enter a valid 10-digit WhatsApp or phone number (e.g. +91 98765 43210).");
      return;
    }

    const assignedDirector = VIP_DIRECTORS[city === "Jaipur" || city === "Udaipur" ? 0 : 1];
    const refCode = s.conciergeDetails?.refCode || `VIP-ROYAL-${Math.floor(1000 + Math.random() * 9000)}`;

    set({
      couple: cleanCouple,
      conciergeRequested: true,
      conciergeDetails: {
        director: assignedDirector,
        refCode,
        services,
        city,
        budgetTier,
        guests,
        phone: cleanPhone,
        contactMode,
        coupleName: cleanCouple,
        requestedAt: new Date().toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })
      }
    });

    setEditing(false);
  };

  const handleModifyConcierge = () => {
    setEditing(true);
    setFormError("");
  };

  const handleCopyCode = async (code) => {
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(code);
      } else {
        const ta = document.createElement("textarea");
        ta.value = code;
        ta.style.position = "fixed";
        ta.style.opacity = "0";
        document.body.appendChild(ta);
        ta.select();
        document.execCommand("copy");
        document.body.removeChild(ta);
      }
    } catch {
      // Fallback ignored if browser blocks clipboard API
    }
    setCopiedCode(true);
    if (copyTimerRef.current) clearTimeout(copyTimerRef.current);
    copyTimerRef.current = setTimeout(() => setCopiedCode(false), 2500);
  };

  const showSuccessView = Boolean(s.conciergeRequested && s.conciergeDetails && !editing);

  return (
    <div className="modal-overlay" role="presentation" onClick={onClose}>
      <div
        className="luxury-vip-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="vip-modal-title"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Close Button */}
        <button type="button" className="vip-modal-close" onClick={onClose} aria-label="Close modal">
          <Icon name="x" size={18} />
        </button>

        {/* Modal Top Crest Header */}
        <div className="vip-modal-crest">
          <div className="crest-halo">
            <Icon name="crown" size={30} color="var(--gold-rich)" />
          </div>
          <h2 id="vip-modal-title">SubhVivah VIP Vivah Concierge</h2>
          <span className="vip-crest-tagline">
            White-Glove Royal Wedding Management &bull; Direct Rate Protection
          </span>
          <p className="vip-crest-desc">
            Direct 1-on-1 access to a dedicated senior Vivah Director for palace sourcing, vendor negotiations, locked wholesale pricing, and flawless execution.
          </p>
        </div>

        {/* Active Consultation Status View */}
        {showSuccessView ? (
          <div className="vip-success-container">
            <div className="vip-assigned-badge">
              <span className="pulse-dot-green"></span>
              <span>DEDICATED VIVAH DIRECTOR ASSIGNED</span>
            </div>

            {/* Director Profile Card */}
            <div className="vip-director-card">
              {!imgFailed && s.conciergeDetails.director?.image ? (
                <img
                  src={s.conciergeDetails.director.image}
                  alt={s.conciergeDetails.director.name}
                  className="director-photo-img"
                  onError={() => setImgFailed(true)}
                />
              ) : (
                <div
                  className="director-photo-img"
                  style={{
                    display: "grid",
                    placeItems: "center",
                    background: "linear-gradient(135deg, var(--plum), var(--plum-deep))",
                    color: "var(--gold-rich)",
                    fontWeight: 800,
                    fontSize: "1.2rem"
                  }}
                >
                  {(s.conciergeDetails.director?.name || "VD")
                    .split(" ")
                    .map((w) => w[0])
                    .slice(0, 2)
                    .join("")}
                </div>
              )}
              <div className="director-info">
                <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
                  <h3 style={{ margin: 0 }}>{s.conciergeDetails.director.name}</h3>
                  <span className="director-status-pill">Active on Speed Dial</span>
                </div>
                <span className="director-role">{s.conciergeDetails.director.title}</span>
                <p className="director-exp">{s.conciergeDetails.director.exp}</p>
                <div className="director-phone-tag">
                  <span>Priority Hotline:</span>
                  <b>{s.conciergeDetails.director.phone}</b>
                </div>
              </div>
            </div>

            {/* Consultation Summary Grid */}
            <div className="vip-summary-grid">
              <div className="vip-summary-item">
                <small>Consultation Code</small>
                <div style={{ display: "flex", alignItems: "center", gap: 6, marginTop: 2 }}>
                  <b>{s.conciergeDetails.refCode}</b>
                  <button
                    type="button"
                    className="copy-code-mini-btn"
                    onClick={() => handleCopyCode(s.conciergeDetails.refCode)}
                  >
                    {copiedCode ? "Copied!" : "Copy"}
                  </button>
                </div>
              </div>
              <div className="vip-summary-item">
                <small>Destination Target</small>
                <b>{s.conciergeDetails.city} Palaces</b>
              </div>
              <div className="vip-summary-item">
                <small>Preferred Reachout</small>
                <b>{s.conciergeDetails.contactMode} ({s.conciergeDetails.phone || "+91 Priority"})</b>
              </div>
              <div className="vip-summary-item">
                <small>Services Selected</small>
                <b>{s.conciergeDetails.services.length} Bespoke Modules</b>
              </div>
            </div>

            {/* Direct WhatsApp Action Button */}
            <div className="vip-action-ribbon">
              {(() => {
                const dir = s.conciergeDetails.director || VIP_DIRECTORS[0];
                const waDigits = (dir.phone || "+91 98200 48291").replace(/\D/g, "");
                const dirFirstName = (dir.name || "Director").split(" ")[0];
                return (
                  <a
                    href={`https://wa.me/${waDigits}?text=${encodeURIComponent(
                      `Namaste ${dirFirstName} ji! Inquiring about wedding planning for ${s.conciergeDetails.coupleName || "our wedding"} in ${s.conciergeDetails.city}. Ref: ${s.conciergeDetails.refCode}`
                    )}`}
                    target="_blank"
                    rel="noreferrer"
                    className="vip-whatsapp-action-btn"
                  >
                    <span>💬 Chat Directly with {dir.name} on WhatsApp</span>
                  </a>
                );
              })()}
            </div>

            <div className="vip-guarantee-note">
              <Icon name="shield" size={16} color="var(--emerald)" />
              <span>
                Your Vivah Director is currently reviewing negotiated palace dates &amp; audited rate cards. Expect a priority response within 2 hours.
              </span>
            </div>

            <div style={{ display: "flex", gap: "12px", marginTop: "18px", justifyContent: "center" }}>
              <button className="vip-btn" onClick={onClose} style={{ padding: "10px 24px" }}>
                Done / Back to Studio
              </button>
              <button
                type="button"
                className="btn ghost"
                onClick={handleModifyConcierge}
                style={{ padding: "10px 18px", fontSize: "0.84rem" }}
              >
                Modify Consultation Request
              </button>
            </div>
          </div>
        ) : (
          /* Consultation Request Form */
          <form onSubmit={handleSubmit} noValidate className="vip-consultation-form">
            {formError && (
              <div
                style={{
                  background: "rgba(217, 59, 93, 0.08)",
                  border: "1px solid rgba(217, 59, 93, 0.25)",
                  color: "var(--rose)",
                  padding: "9px 12px",
                  borderRadius: "8px",
                  fontSize: "0.82rem",
                  fontWeight: 600,
                  marginBottom: "14px",
                  display: "flex",
                  alignItems: "center",
                  gap: "8px"
                }}
              >
                <Icon name="alertTriangle" size={14} color="var(--rose)" />
                <span>{formError}</span>
              </div>
            )}
            {/* Step 1: Select Services */}
            <div className="form-group" style={{ marginBottom: 18 }}>
              <label className="vip-field-label">
                <span>1. Select Services You Need Guidance On</span>
                <small>(Select one or multiple)</small>
              </label>
              <div className="vip-service-chips">
                {SERVICE_PILLS.map((p) => {
                  const active = services.includes(p.id);
                  return (
                    <button
                      key={p.id}
                      type="button"
                      className={`vip-service-pill ${active ? "active" : ""}`}
                      onClick={() => toggleService(p.id)}
                    >
                      <b>{p.label}</b>
                      <small>{p.desc}</small>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Step 2: Wedding Specifics (Clean 2-Column Grid) */}
            <div className="vip-form-grid">
              <div className="form-group">
                <label className="vip-field-label">Couple / Family Names</label>
                <input
                  type="text"
                  required
                  value={coupleName}
                  onChange={(e) => setCoupleName(e.target.value)}
                  placeholder="e.g. Royal Wedding Celebration"
                />
              </div>

              <div className="form-group">
                <label className="vip-field-label">Preferred Destination City</label>
                <select value={city} onChange={(e) => setCity(e.target.value)}>
                  {cityOptions.map((c) => (
                    <option key={c} value={c}>{c}</option>
                  ))}
                </select>
              </div>

              <div className="form-group">
                <label className="vip-field-label">Target Wedding Budget</label>
                <select value={budgetTier} onChange={(e) => setBudgetTier(e.target.value)}>
                  <option>₹15 - ₹25 Lakhs (Curated Boutique)</option>
                  <option>₹25 - ₹40 Lakhs (Balanced Royal)</option>
                  <option>₹40 - ₹75 Lakhs (Grand Heritage)</option>
                  <option>₹75 Lakhs - ₹1.5 Cr+ (Luxury Palatial)</option>
                </select>
              </div>

              <div className="form-group">
                <label className="vip-field-label">Estimated Guest Count</label>
                <select value={guests} onChange={(e) => setGuests(e.target.value)}>
                  <option>100 - 150 Guests (Intimate Heritage)</option>
                  <option>250 Guests (Classic Royal)</option>
                  <option>400 Guests (Grand Palatial)</option>
                  <option>600+ Guests (Maharaja Vivah)</option>
                </select>
              </div>
            </div>

            {/* Step 3: Contact Details */}
            <div className="vip-contact-row">
              <div className="form-group" style={{ flex: 1 }}>
                <label className="vip-field-label">WhatsApp Number / Phone</label>
                <input
                  type="tel"
                  required
                  placeholder="+91 98765 43210"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                />
              </div>

              <div className="form-group" style={{ width: "190px" }}>
                <label className="vip-field-label">Preferred Reachout</label>
                <select value={contactMode} onChange={(e) => setContactMode(e.target.value)}>
                  <option value="WhatsApp">WhatsApp Chat</option>
                  <option value="Phone Call">Direct Phone Call</option>
                  <option value="Virtual Meeting">Google Meet Video</option>
                </select>
              </div>
            </div>

            {/* Trust Assurances */}
            <div className="vip-trust-badges">
              <span className="badge-item">
                <Icon name="shield" size={13} color="var(--emerald)" /> 100% Rate Lock Guarantee
              </span>
              <span className="badge-item">
                <Icon name="check" size={13} color="var(--emerald)" /> Zero Commission Markups
              </span>
              <span className="badge-item">
                <Icon name="diya" size={13} color="var(--gold-rich)" /> Free 1-on-1 Consultation
              </span>
            </div>

            {/* Submit CTA */}
            <div style={{ display: "flex", gap: "10px", alignItems: "center", flexWrap: "wrap" }}>
              <button type="submit" className="vip-modal-submit-btn" style={{ flex: 1 }}>
                <Icon name="crown" size={16} />
                <span>
                  {editing
                    ? "Update VIP Consultation Details"
                    : "Confirm 1-on-1 VIP Director Allocation (Complimentary)"}
                </span>
              </button>
              {editing && (
                <button
                  type="button"
                  className="btn ghost"
                  onClick={() => setEditing(false)}
                  style={{ padding: "12px 16px" }}
                >
                  Cancel
                </button>
              )}
            </div>
          </form>
        )}
      </div>
    </div>
  );
}