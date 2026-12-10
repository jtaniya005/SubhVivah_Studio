import { useState, useEffect, useMemo } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useStore } from "../context/StoreContext";
import Icon from "../components/Icons";
import VendorCard from "../components/VendorCard";
import { VENDORS, SHUBH_MUHURATS, REAL_STORIES, CATEGORY_CARDS } from "../data/mockData";
import { inr, days, formatDate } from "../utils/helpers";
import { normalizeImageSrc } from "../utils/imageUtils";

function Home({ onOpenVip }) {
  const { s, set, vendors, siteContent } = useStore();
  const navigate = useNavigate();

  const allVendors = vendors && vendors.length > 0 ? vendors : VENDORS;
  const hero = siteContent?.hero || {};
  const spotlight = siteContent?.studioSpotlight || {};
  const vipBanner = siteContent?.vipBanner || {};
  const categories = siteContent?.categories?.length ? siteContent.categories : CATEGORY_CARDS;
  const stories = siteContent?.stories || REAL_STORIES;
  const muhurats = siteContent?.muhurats || SHUBH_MUHURATS;

  // Only list cities that actually have partners so users never hit an empty-results dead end
  const availableCities = useMemo(() => {
    const unique = Array.from(new Set(allVendors.map((v) => v.city).filter(Boolean)));
    return ["All", ...unique];
  }, [allVendors]);

  // Hero Quick Search / Matcher states
  const [city, setCity] = useState(() => (s.city && availableCities.includes(s.city) ? s.city : "All"));
  const [cat, setCat] = useState("All");
  const [guests, setGuests] = useState(250);
  const [budgetTier, setBudgetTier] = useState(1500000);

  useEffect(() => {
    if (s.city && availableCities.includes(s.city)) {
      setCity(s.city);
    }
  }, [s.city, availableCities]);

  const handleHeroSearch = (e) => {
    e.preventDefault();
    const params = new URLSearchParams();
    if (cat && cat !== "All") params.set("cat", cat);
    if (city && city !== "All") params.set("city", city);
    if (budgetTier) params.set("budget", String(budgetTier));
    if (guests) params.set("guests", String(guests));
    const qs = params.toString();
    navigate(qs ? `/vendors?${qs}` : "/vendors");
  };

  const featuredVendors = allVendors.filter((v) => v.verified).slice(0, 4);
  const activeCeremoniesCount = (s.events || []).length;
  const trackedGuestsCount = (s.guests || []).length;
  const shortlistCount = (s.saved || []).length;

  return (
    <div className="website-container">
      {/* Grand Website Hero Banner */}
      <section
        className="web-hero"
        style={
          normalizeImageSrc(hero.image)
            ? {
                backgroundImage: `linear-gradient(135deg, rgba(26, 4, 25, 0.88), rgba(76, 21, 68, 0.74)), url("${normalizeImageSrc(hero.image)}")`,
                backgroundSize: "cover",
                backgroundPosition: "center"
              }
            : undefined
        }
      >
        <div className="web-hero-content">
          <div className="web-hero-badge">
            <Icon name="sparkles" size={13} color="var(--gold-rich)" />
            <span>{hero.eyebrow || "Heritage Wedding Planning Studio"}</span>
          </div>

          <h1 className="web-hero-title">
            {hero.titleLine1 || "Where Sacred Indian Weddings"}
            <br />
            <span>{hero.titleHighlight || "Begin in Grandeur."}</span>
          </h1>

          <p className="web-hero-subtitle">
            {hero.subtitle ||
              "Handpicked heritage palaces, vetted master caterers, Vedic Shubh Muhurats, and clear ceremony planning in one private studio."}
          </p>

          {/* Interactive Hero Quick-Planner & Filter Bar */}
          <form className="hero-search-card" onSubmit={handleHeroSearch}>
            <div className="search-field">
              <label htmlFor="hero-city">Destination City</label>
              <select id="hero-city" value={city} onChange={(e) => setCity(e.target.value)}>
                {availableCities.map((c) => (
                  <option key={c} value={c}>
                    {c === "All" ? "All Destinations" : c}
                  </option>
                ))}
              </select>
            </div>

            <div className="search-field">
              <label htmlFor="hero-category">Service Category</label>
              <select id="hero-category" value={cat} onChange={(e) => setCat(e.target.value)}>
                <option value="All">All Wedding Services</option>
                <option value="Venue">Palaces &amp; Venues</option>
                <option value="Catering">Royal Catering</option>
                <option value="Decor">Bespoke Decor</option>
                <option value="Photography">Cinema &amp; Photo</option>
              </select>
            </div>

            <div className="search-field">
              <label htmlFor="hero-guests">Guest Capacity</label>
              <select id="hero-guests" value={guests} onChange={(e) => setGuests(+e.target.value)}>
                <option value={100}>Intimate (100 guests)</option>
                <option value={250}>Classic (250 guests)</option>
                <option value={400}>Grand (400 guests)</option>
                <option value={600}>Royal (600+ guests)</option>
              </select>
            </div>

            <div className="search-field">
              <label htmlFor="hero-budget">Budget Tier</label>
              <select id="hero-budget" value={budgetTier} onChange={(e) => setBudgetTier(+e.target.value)}>
                <option value={1000000}>₹10L (Curated)</option>
                <option value={1500000}>₹15L (Balanced)</option>
                <option value={2500000}>₹25L (Premium)</option>
                <option value={4500000}>₹45L (Luxury Royal)</option>
              </select>
            </div>

            <div className="search-btn-wrap">
              <button type="submit" className="hero-search-btn">
                <span>Explore Partners</span>
                <Icon name="arrowRight" size={16} />
              </button>
            </div>
          </form>

          {/* Subtle Translucent Glass Studio Status Bar */}
          <div className="couple-wedding-bar">
            <div className="couple-info">
              <b>{s.couple || s.currentUser?.name || "Private Wedding Studio"}</b>
              <span>{s.city || "Jaipur"} Celebration · Budget ledger &amp; ceremony milestones</span>
            </div>
            <div className="couple-bar-actions">
              <div className="countdown-pill">
                <Icon name="calendar" size={13} color="var(--gold-rich)" />
                <span>{s.date ? `${formatDate(s.date)} Muhurat` : "Personalized Ceremony"}</span>
              </div>
              <Link to="/dashboard" className="hero-studio-link">
                <span>Open Wedding Studio</span>
                <Icon name="arrowRight" size={13} />
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Trust & Proof Strip */}
      <section className="trust-strip-container">
        <div className="trust-strip">
          <div className="trust-item">
            <div className="trust-icon">
              <Icon name="shield" size={22} color="var(--gold-rich)" />
            </div>
            <div className="trust-text">
              <b>SubhVivah Verified</b>
              <span>On-site studio audit &amp; locked pricing</span>
            </div>
          </div>
          <div className="trust-item">
            <div className="trust-icon">
              <Icon name="diya" size={22} color="var(--gold-rich)" />
            </div>
            <div className="trust-text">
              <b>Vedic Muhurat Calendar</b>
              <span>Panchang &amp; Nakshatra aligned dates</span>
            </div>
          </div>
          <div className="trust-item">
            <div className="trust-icon">
              <Icon name="gem" size={22} color="var(--gold-rich)" />
            </div>
            <div className="trust-text">
              <b>Zero Hidden Markups</b>
              <span>Direct transparent rate cards</span>
            </div>
          </div>
          <div className="trust-item">
            <div className="trust-icon">
              <Icon name="crown" size={22} color="var(--gold-rich)" />
            </div>
            <div className="trust-text">
              <b>VIP Vivah Concierge</b>
              <span>Dedicated senior wedding directors</span>
            </div>
          </div>
        </div>
      </section>

      {/* Browse by Categories */}
      <section className="section-wrap">
        <div className="section-head">
          <div>
            <span className="section-eyebrow">CURATED PORTFOLIO</span>
            <h2 className="section-title">Explore by Wedding Categories</h2>
          </div>
          <Link to="/vendors" className="section-link">
            <span>View All Categories</span>
            <Icon name="arrowRight" size={14} />
          </Link>
        </div>

        <div className="category-grid">
          {categories.map((c) => (
            <Link key={c.cat} to={`/vendors?cat=${c.cat}`} className="category-card">
              <div className="cat-card-img-wrap">
                <img
                  src={normalizeImageSrc(c.image) || "/images/categories/cat-venues.jpg"}
                  alt={c.title}
                  className="cat-card-img"
                  loading="lazy"
                  onError={(e) => {
                    e.currentTarget.style.display = "none";
                  }}
                />
                <div className="cat-icon-badge" aria-hidden="true">
                  <Icon name={c.icon} size={20} color="var(--gold-rich)" />
                </div>
              </div>
              <div className="cat-card-body">
                <h3>{c.title}</h3>
                <p>{c.desc}</p>
                <span className="cat-price">{c.price}</span>
              </div>
            </Link>
          ))}
        </div>
      </section>

      {/* Featured Verified Vendors Showcase */}
      <section className="section-wrap">
        <div className="section-head">
          <div>
            <span className="section-eyebrow">HANDPICKED QUALITY</span>
            <h2 className="section-title">Featured Verified Partners</h2>
            <p className="muted" style={{ margin: "4px 0 0", fontSize: "0.92rem" }}>
              Every partner is audited for on-ground execution, contract reliability, and transparent pricing.
            </p>
          </div>
          <Link to="/vendors" className="btn ghost" style={{ alignSelf: "flex-end", display: "inline-flex", alignItems: "center", gap: 6 }}>
            <span>Explore Full Directory</span>
            <Icon name="arrowRight" size={14} />
          </Link>
        </div>

        <div className="grid g4 mt">
          {featuredVendors.map((v) => (
            <VendorCard key={v.id} v={v} />
          ))}
        </div>
      </section>

      {/* Shubh Muhurat Auspicious Calendar Showcase */}
      <section className="section-wrap">
        <div className="section-head">
          <div>
            <span className="section-eyebrow">VEDIC ASTROLOGY</span>
            <h2 className="section-title" style={{ display: "flex", alignItems: "center", gap: 8 }}>
              <Icon name="diya" size={22} color="var(--gold-rich)" />
              <span>2027 Shubh Muhurat Auspicious Dates</span>
            </h2>
            <p className="muted" style={{ margin: "4px 0 0", fontSize: "0.92rem" }}>
              Aligned with Hindu Panchang and sacred Nakshatras. Select a date to sync your planning timeline.
            </p>
          </div>
          <Link to="/planner" className="section-link">
            <span>Open Ceremony Calendar</span>
            <Icon name="arrowRight" size={14} />
          </Link>
        </div>

        <div className="muhurat-grid">
          {muhurats.map((m) => {
            const isCurrent = s.date === m.date;
            return (
              <div key={m.id} className={`muhurat-card ${isCurrent ? "active-date" : ""}`}>
                <span className="muhurat-badge">{m.season}</span>
                <div className="muhurat-date">{formatDate(m.date)}</div>
                <div className="muhurat-nakshatra">
                  <Icon name="sparkles" size={13} color="var(--gold)" />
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
                  {isCurrent ? "Selected Wedding Date" : "Set as Wedding Date"}
                </button>
              </div>
            );
          })}
        </div>
      </section>

      {/* The Couple Studio Suite Spotlight */}
      <section className="section-wrap">
        <div className="studio-spotlight-card">
          <div className="studio-spotlight-text">
            <span className="section-eyebrow" style={{ color: "var(--gold-soft)" }}>
              {spotlight.eyebrow || "COUPLE'S COMMAND CENTER"}
            </span>
            <h2>{spotlight.title || "The SubhVivah Wedding Studio"}</h2>
            <p>
              {spotlight.description ||
                "Leave scattered spreadsheets behind. Bring your live wedding countdown, cultural ceremony timelines (Roka, Haldi, Sangeet, Saat Phere), guest seating plan, and real-time budget tracker together in one calm workspace."}
            </p>
            <div className="studio-features-list">
              <div>
                <Icon name="check" size={13} color="var(--gold-soft)" style={{ marginRight: 8 }} />
                Auspicious Ceremony Timelines &amp; Muhurats
              </div>
              <div>
                <Icon name="check" size={13} color="var(--gold-soft)" style={{ marginRight: 8 }} />
                Cultural Ritual Checklists (North Indian, Marwari, South Indian)
              </div>
              <div>
                <Icon name="check" size={13} color="var(--gold-soft)" style={{ marginRight: 8 }} />
                Visual Banquet Seating Planner &amp; RSVP Tracker
              </div>
              <div>
                <Icon name="check" size={13} color="var(--gold-soft)" style={{ marginRight: 8 }} />
                Real-Time Budget Allocation &amp; Payment Tracking
              </div>
              <div>
                <Icon name="check" size={13} color="var(--gold-soft)" style={{ marginRight: 8 }} />
                Personalized Theme &amp; Vendor Recommendations
              </div>
            </div>
            <Link
              to="/dashboard"
              className="btn"
              style={{
                background: "linear-gradient(135deg, var(--gold-rich), #c5861b)",
                color: "var(--plum-deep)",
                marginTop: "12px",
                display: "inline-flex",
                alignItems: "center",
                gap: 6,
                fontWeight: 700
              }}
            >
              <span>{spotlight.ctaText || "Enter Wedding Studio & Planner"}</span>
              <Icon name="arrowRight" size={14} />
            </Link>
          </div>

          <div className="studio-spotlight-preview">
            <div className="studio-mini-dashboard-card">
              <div className="mini-dash-header">
                <span className="mini-dash-dot"></span>
                <b>LIVE STUDIO SNAPSHOT</b>
              </div>
              <div className="mini-dash-body">
                <div className="mini-dash-title">{s.couple || "Royal Wedding Celebration"}</div>
                <div className="mini-dash-date">
                  <span style={{ display: "inline-flex", alignItems: "center", gap: 5 }}>
                    <Icon name="calendar" size={13} color="var(--gold-rich)" />
                    {formatDate(s.date)}
                  </span>
                  <span className="mini-dash-days">{days(s.date)} days away</span>
                </div>
                <div className="mini-dash-stats">
                  <div className="mini-stat-item">
                    <small>Destination</small>
                    <b>{s.city || "Jaipur"}</b>
                  </div>
                  <div className="mini-stat-item">
                    <small>Theme</small>
                    <b>{s.theme}</b>
                  </div>
                  <div className="mini-stat-item">
                    <small>Budget</small>
                    <b>{inr(s.budget)}</b>
                  </div>
                </div>
                <div className="mini-dash-modules">
                  <span>
                    <Icon name="check" size={12} color="var(--gold-soft)" style={{ marginRight: 6 }} />
                    {activeCeremoniesCount} Active {activeCeremoniesCount === 1 ? "Ceremony" : "Ceremonies"}
                  </span>
                  <span>
                    <Icon name="check" size={12} color="var(--gold-soft)" style={{ marginRight: 6 }} />
                    {trackedGuestsCount} Guests in RSVP &amp; Seating
                  </span>
                  <span>
                    <Icon name="check" size={12} color="var(--gold-soft)" style={{ marginRight: 6 }} />
                    {shortlistCount} Shortlisted {shortlistCount === 1 ? "Partner" : "Partners"}
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Real Wedding Celebrations Showcase */}
      <section className="section-wrap">
        <div className="section-head">
          <div>
            <span className="section-eyebrow">AUTHENTIC STORIES</span>
            <h2 className="section-title" style={{ display: "flex", alignItems: "center", gap: 8 }}>
              <Icon name="heart" size={22} color="var(--gold-rich)" />
              <span>Real Celebrations with SubhVivah</span>
            </h2>
            <p className="muted" style={{ margin: "4px 0 0", fontSize: "0.92rem" }}>
              Couples who planned their celebrations with transparent pricing and vetted teams.
            </p>
          </div>
        </div>

        <div className="grid g3 mt">
          {stories.map((story) => (
            <article key={story.id} className="story-card">
              <div className="story-couple">
                <img
                  src={normalizeImageSrc(story.image) || "/images/stories/tanvi-siddharth.jpg"}
                  alt={story.couple}
                  className="story-avatar-img"
                  loading="lazy"
                  onError={(e) => {
                    e.currentTarget.onerror = null;
                    e.currentTarget.src = "/images/stories/tanvi-siddharth.jpg";
                  }}
                />
                <div className="story-couple-meta">
                  <h4>{story.couple}</h4>
                  <span>
                    {story.venue} · {story.date}
                  </span>
                </div>
              </div>

              <div className="story-quote">&ldquo;{story.quote}&rdquo;</div>

              <div className="story-metrics">
                <span>
                  Guests: <b>{story.guests}</b>
                </span>
                <span>·</span>
                <span>
                  Spend: <b>{story.spendTier}</b>
                </span>
              </div>

              <div className="story-tags">
                <span className="story-tag">{story.theme}</span>
                {(story.vendorsUsed || []).slice(0, 2).map((vName) => (
                  <span key={vName} className="story-tag story-tag-verified">
                    <Icon name="check" size={11} color="var(--emerald)" />
                    <span>{vName}</span>
                  </span>
                ))}
              </div>
            </article>
          ))}
        </div>
      </section>

      {/* VIP Concierge Banner */}
      <section className="section-wrap section-wrap-last">
        <div className="vip-card-banner">
          <div className="vip-banner-content">
            <div className="vip-banner-text">
              <h3 style={{ display: "flex", alignItems: "center", gap: 8 }}>
                <Icon name="crown" size={22} color="var(--gold-rich)" />
                <span>{vipBanner.title || "SubhVivah VIP Wedding Director Service"}</span>
              </h3>
              <p>
                {vipBanner.description ||
                  "Need private haveli inspections, Vedic pandit bookings, or bespoke banquet curation? Our Senior Wedding Directors handle every negotiation and on-site detail."}
              </p>
            </div>
            <button type="button" className="vip-btn" onClick={onOpenVip}>
              {vipBanner.ctaText || "Schedule Free 1-on-1 Consultation"}
            </button>
          </div>
        </div>
      </section>
    </div>
  );
}

export default Home;
