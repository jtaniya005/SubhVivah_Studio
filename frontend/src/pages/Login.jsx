import { useEffect, useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import { useStore, API_BASE } from "../context/StoreContext";
import Arch from "../components/Arch";
import Icon from "../components/Icons";
import { INIT, THEMES } from "../data/mockData";

const LEGAL_COPY = {
  terms: {
    title: "Terms of Service",
    updated: "Effective January 2026",
    sections: [
      {
        heading: "1. Studio Workspace & Accounts",
        body: "SubhVivah provides a private wedding planning workspace for couples, families, and vetted wedding partners. You are responsible for safeguarding your account credentials and all activity performed under your account."
      },
      {
        heading: "2. Vendor Listings & Bookings",
        body: "Vendor profiles, pricing guides, and availability indicators are maintained for planning convenience. Final contracts, deposits, and event deliverables are executed directly between couples and their selected vendors."
      },
      {
        heading: "3. Acceptable Use",
        body: "You agree to provide accurate registration details and refrain from unauthorized scraping, impersonation, or misuse of partner contact details."
      }
    ]
  },
  privacy: {
    title: "Privacy Policy",
    updated: "Effective January 2026",
    sections: [
      {
        heading: "1. Information We Store",
        body: "We store only the information required to run your wedding studio: your account email, couple or studio name, wedding preferences, guest lists, ceremony timelines, and shortlisted vendors."
      },
      {
        heading: "2. Data Protection",
        body: "Passwords are protected using salted cryptographic hashing (scrypt), and authenticated sessions use signed tokens. We never sell your personal data or guest lists to third parties."
      },
      {
        heading: "3. Your Controls",
        body: "You may update your wedding details anytime inside your dashboard or contact our concierge desk to request account export or deletion."
      }
    ]
  }
};

export default function Login() {
  const { s, siteContent, loginWithSession } = useStore();
  const navigate = useNavigate();

  // Mode: "signin" | "register"
  const [mode, setMode] = useState("signin");

  // Role: "couple" | "vendor"
  const [role, setRole] = useState("couple");

  // Form Fields
  const [email, setEmail] = useState("");
  const [emailError, setEmailError] = useState(false);
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [passwordError, setPasswordError] = useState(false);
  const [confirmPasswordError, setConfirmPasswordError] = useState(false);
  const [nameError, setNameError] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);

  // Separate name states so switching roles never leaks values across tabs
  const [coupleName, setCoupleName] = useState("");
  const [vendorName, setVendorName] = useState("");
  const [weddingDate, setWeddingDate] = useState("2027-02-14");
  const [city, setCity] = useState("Jaipur");
  const [budget, setBudget] = useState("1500000");
  const [theme, setTheme] = useState("Floral Pastel");

  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const [infoMsg, setInfoMsg] = useState("");

  // Active modal: null | "forgot" | "terms" | "privacy"
  const [activeModal, setActiveModal] = useState(null);
  const [resetEmail, setResetEmail] = useState("");
  const [resetSubmitted, setResetSubmitted] = useState(false);

  const conciergePhone = siteContent?.vipBanner?.phoneNumber || "+91 800-SUBH-VIVAH";
  const isLoggedIn = Boolean(s.currentUser?.isLoggedIn);

  useEffect(() => {
    if (!activeModal) return;
    const onKeyDown = (e) => {
      if (e.key === "Escape") setActiveModal(null);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [activeModal]);

  const switchMode = (nextMode) => {
    setMode(nextMode);
    setPassword("");
    setConfirmPassword("");
    setShowPassword(false);
    setShowConfirmPassword(false);
    setErrorMsg("");
    setInfoMsg("");
    setEmailError(false);
    setPasswordError(false);
    setConfirmPasswordError(false);
    setNameError(false);
  };

  const roleMeta = {
    couple: {
      title: "Couple & Family Studio",
      desc: "Plan budgets, ceremony milestones, guest lists, and shortlisted venues.",
      icon: "ring",
      placeholderEmail: "you@example.com"
    },
    vendor: {
      title: "Vendor Partner Portal",
      desc: "Showcase your services, manage inquiries, and keep your portfolio verified.",
      icon: "sparkles",
      placeholderEmail: "studio@yourbrand.com"
    }
  };

  const activeName = role === "vendor" ? vendorName : coupleName;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg("");
    setInfoMsg("");
    setEmailError(false);
    setPasswordError(false);
    setConfirmPasswordError(false);
    setNameError(false);

    const trimmedEmail = email.trim().toLowerCase();
    const trimmedName = activeName.trim();
    const emailRegex = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;

    if (mode === "register" && !trimmedName) {
      setNameError(true);
      setErrorMsg(
        role === "couple"
          ? "Please enter the couple or celebration name."
          : "Please enter your studio or business name."
      );
      return;
    }

    if (!trimmedEmail) {
      setEmailError(true);
      setErrorMsg("Please enter your email address.");
      return;
    }

    if (!emailRegex.test(trimmedEmail)) {
      setEmailError(true);
      setErrorMsg("Please enter a valid email address (e.g. you@example.com).");
      return;
    }

    if (!password || !password.trim()) {
      setPasswordError(true);
      setErrorMsg("Please enter your password.");
      return;
    }

    if (password.trim().length < 6) {
      setPasswordError(true);
      setErrorMsg("Password must be at least 6 characters.");
      return;
    }

    if (mode === "register") {
      if (!confirmPassword) {
        setConfirmPasswordError(true);
        setErrorMsg("Please confirm your password.");
        return;
      }
      if (password !== confirmPassword) {
        setConfirmPasswordError(true);
        setErrorMsg("Passwords do not match. Please check and try again.");
        return;
      }
      if (role === "couple" && budget !== "") {
        const parsedBudget = Number(budget);
        if (!Number.isFinite(parsedBudget) || parsedBudget < 0) {
          setErrorMsg("Please enter a valid non-negative budget amount.");
          return;
        }
      }
    }

    setLoading(true);

    try {
      const endpoint = mode === "register" ? `${API_BASE}/api/auth/register` : `${API_BASE}/api/auth/login`;
      const parsedBudget = budget === "" ? 1500000 : Number(budget);
      const safeBudget = Number.isFinite(parsedBudget) && parsedBudget >= 0 ? parsedBudget : 1500000;

      const body =
        mode === "register"
          ? {
              name: trimmedName,
              email: trimmedEmail,
              password,
              role,
              rememberMe,
              weddingDetails: {
                coupleName: trimmedName,
                date: weddingDate,
                city,
                budget: safeBudget,
                theme
              }
            }
          : {
              email: trimmedEmail,
              password,
              rememberMe
            };

      const resp = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body)
      });

      const data = await resp.json().catch(() => ({}));
      if (!resp.ok || !data.user || !data.token) {
        setErrorMsg(data.error || "Invalid email or password. Please try again.");
        setLoading(false);
        return;
      }

      loginWithSession(data.token, data.user, data.plan, rememberMe);
      navigate("/");
    } catch {
      // Seamless frontend-only fallback using localStorage when backend API is offline
      try {
        const accounts = JSON.parse(localStorage.getItem("subhvivah_local_accounts") || "[]");
        const plans = JSON.parse(localStorage.getItem("subhvivah_local_plans") || "{}");

        if (mode === "register") {
          if (accounts.some((a) => a.email === trimmedEmail)) {
            setErrorMsg("An account already exists with this email. Please Sign In.");
            return;
          }
          const parsedBudget = budget === "" ? 1500000 : Number(budget);
          const safeBudget = Number.isFinite(parsedBudget) && parsedBudget >= 0 ? parsedBudget : 1500000;
          const localUser = {
            id: `local_${Date.now()}`,
            name: trimmedName,
            email: trimmedEmail,
            password,
            role,
            weddingDetails: {
              coupleName: trimmedName,
              date: weddingDate,
              city,
              budget: safeBudget,
              theme
            }
          };
          const localPlan = {
            ...INIT,
            couple: trimmedName,
            date: weddingDate || "2027-02-14",
            city: city || "Jaipur",
            budget: safeBudget,
            theme: theme || "Floral Pastel"
          };
          accounts.push(localUser);
          plans[trimmedEmail] = localPlan;
          localStorage.setItem("subhvivah_local_accounts", JSON.stringify(accounts));
          localStorage.setItem("subhvivah_local_plans", JSON.stringify(plans));
          loginWithSession(`local:${localUser.id}`, localUser, localPlan, rememberMe);
          navigate("/");
          return;
        }

        const matched = accounts.find((a) => a.email === trimmedEmail && a.password === password);
        if (!matched) {
          setErrorMsg(
            "Backend server is offline. No local studio account matched these credentials — switch to Create Account to use offline mode."
          );
          return;
        }
        const savedPlan = plans[trimmedEmail] || {
          ...INIT,
          couple: matched.weddingDetails?.coupleName || matched.name,
          date: matched.weddingDetails?.date || INIT.date,
          city: matched.weddingDetails?.city || INIT.city,
          budget: matched.weddingDetails?.budget ?? INIT.budget,
          theme: matched.weddingDetails?.theme || INIT.theme
        };
        loginWithSession(`local:${matched.id}`, matched, savedPlan, rememberMe);
        navigate("/");
      } catch {
        setErrorMsg("Unable to reach SubhVivah right now. Please check your connection and try again.");
      }
    } finally {
      setLoading(false);
    }
  };

  const handleOpenForgot = () => {
    setResetEmail(email.trim());
    setResetSubmitted(false);
    setActiveModal("forgot");
  };

  const handleResetSubmit = (e) => {
    e.preventDefault();
    setResetSubmitted(true);
  };

  const brandContent = (
    <>
      <Arch tone="gold" className="mini" />
      <div>
        <span className="auth-brand-name">SubhVivah</span>
        <span className="auth-brand-sub">WEDDING STUDIO</span>
      </div>
    </>
  );

  return (
    <div className="auth-shell">
      <div className="auth-grid">
        {/* LEFT PANE — LUXURY EDITORIAL SHOWCASE */}
        <aside className="auth-showcase" aria-label="SubhVivah Studio Highlights">
          <div className="auth-showcase-inner">
            {/* Consistent Brand Wordmark */}
            <div>
              {isLoggedIn ? (
                <Link to="/" className="auth-brand">
                  {brandContent}
                </Link>
              ) : (
                <div className="auth-brand">{brandContent}</div>
              )}
            </div>

            {/* Editorial Center Copy & Testimonial */}
            <div className="auth-editorial">
              <div className="auth-eyebrow">
                <span className="auth-eyebrow-line" aria-hidden="true" />
                <span>Heritage Wedding Studio</span>
              </div>

              <h1 className="auth-headline">
                Every sacred vow, planned with quiet grandeur.
              </h1>

              <p className="auth-lead">
                Heritage venues, vetted artisans, Vedic muhurat timing, and clear budgets in one private workspace.
              </p>

              <figure className="auth-quote-card">
                <div className="auth-stars" aria-label="5 out of 5 stars">
                  {[...Array(5)].map((_, i) => (
                    <Icon key={i} name="star" size={13} color="var(--gold-rich)" />
                  ))}
                </div>
                <blockquote className="auth-quote-text">
                  &ldquo;From our palace sangeet to the twilight saat phere, SubhVivah kept every vendor contract and ceremony timeline effortless.&rdquo;
                </blockquote>
                <figcaption className="auth-quote-author">
                  <div className="auth-quote-avatar" aria-hidden="true">RS</div>
                  <div>
                    <strong className="auth-quote-name">Radhika &amp; Siddharth Singhania</strong>
                    <span className="auth-quote-meta">Palace Wedding, Udaipur</span>
                  </div>
                </figcaption>
              </figure>
            </div>

            {/* Clean Aligned Footer Strip */}
            <div className="auth-showcase-footer">
              <span>Udaipur · Jaipur · Delhi · Mumbai · Goa</span>
              <span className="auth-showcase-footer-badge">
                <Icon name="verified" size={13} color="var(--gold-rich)" />
                <span>Vetted Partners</span>
              </span>
            </div>
          </div>
        </aside>

        {/* RIGHT PANE — AUTHENTICATION WORKSPACE */}
        <section className="auth-form-pane" aria-label="Account Authentication">
          {/* Compact Mobile Header (shown on smaller viewports) */}
          <div className="auth-mobile-header">
            {isLoggedIn ? (
              <Link to="/" className="auth-brand">
                {brandContent}
              </Link>
            ) : (
              <div className="auth-brand">{brandContent}</div>
            )}
          </div>

          <div className="auth-form-card">
            {isLoggedIn && (
              <div className="auth-back-row">
                <Link to="/" className="auth-back-link">
                  <Icon name="arrowLeft" size={14} />
                  <span>Back to studio</span>
                </Link>
              </div>
            )}

            {/* Warm, Cohesive Form Heading */}
            <header className="auth-header">
              <h2 className="auth-title">
                {mode === "register" ? "Begin your wedding studio" : "Welcome back"}
              </h2>
              <p className="auth-subtitle">
                {mode === "register"
                  ? "Create your private profile for tailored planning and vendor curation."
                  : "Sign in to continue planning your celebration."}
              </p>
            </header>

            {/* Aligned Full-Width Segmented Mode Switcher */}
            <div className="auth-mode-tabs" role="tablist" aria-label="Authentication mode">
              <button
                type="button"
                role="tab"
                aria-selected={mode === "signin"}
                className={`auth-mode-tab ${mode === "signin" ? "active" : ""}`}
                onClick={() => switchMode("signin")}
              >
                Sign In
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={mode === "register"}
                className={`auth-mode-tab ${mode === "register" ? "active" : ""}`}
                onClick={() => switchMode("register")}
              >
                Create Account
              </button>
            </div>

            {/* Role Selector (Registration Only) */}
            {mode === "register" && (
              <div className="auth-role-section">
                <div className="auth-role-grid" role="radiogroup" aria-label="Account role">
                  {[
                    { id: "couple", label: "Couple / Family", icon: "ring" },
                    { id: "vendor", label: "Vendor Partner", icon: "sparkles" }
                  ].map((t) => {
                    const active = role === t.id;
                    return (
                      <button
                        key={t.id}
                        type="button"
                        role="radio"
                        aria-checked={active}
                        className={`auth-role-btn ${active ? "active" : ""}`}
                        onClick={() => {
                          setRole(t.id);
                          setErrorMsg("");
                          setNameError(false);
                        }}
                      >
                        <Icon name={t.icon} size={14} color={active ? "var(--gold-rich)" : "var(--mut)"} />
                        <span>{t.label}</span>
                      </button>
                    );
                  })}
                </div>

                <div className="auth-role-banner">
                  <div className="auth-role-icon" aria-hidden="true">
                    <Icon name={roleMeta[role].icon} size={12} color="var(--gold-rich)" />
                  </div>
                  <span>
                    <strong>{roleMeta[role].title}:</strong> {roleMeta[role].desc}
                  </span>
                </div>
              </div>
            )}

            {/* Status / Error Alerts */}
            {infoMsg && (
              <div className="auth-alert auth-alert-info" role="status" aria-live="polite">
                <Icon name="checkCircle" size={15} color="var(--teal)" />
                <span>{infoMsg}</span>
              </div>
            )}
            {errorMsg && (
              <div className="auth-alert auth-alert-error" role="alert" aria-live="assertive">
                <Icon name="alertTriangle" size={15} color="var(--rose)" />
                <span>{errorMsg}</span>
              </div>
            )}

            {/* Main Auth Form */}
            <form onSubmit={handleSubmit} noValidate className="auth-form">
              {mode === "register" && role === "vendor" && (
                <div className="auth-field">
                  <label htmlFor="auth-vendor-name" className="auth-label">
                    Vendor / Studio Business Name
                  </label>
                  <input
                    id="auth-vendor-name"
                    type="text"
                    required
                    autoComplete="organization"
                    placeholder="e.g. Royal Palace Events"
                    value={vendorName}
                    aria-invalid={nameError}
                    className={`auth-input ${nameError ? "is-error" : ""}`}
                    onChange={(e) => {
                      setVendorName(e.target.value);
                      if (nameError) setNameError(false);
                    }}
                  />
                </div>
              )}

              {mode === "register" && role === "couple" && (
                <>
                  <div className="auth-field">
                    <label htmlFor="auth-couple-name" className="auth-label">
                      Couple Names (Bride &amp; Groom)
                    </label>
                    <input
                      id="auth-couple-name"
                      type="text"
                      required
                      autoComplete="name"
                      placeholder="e.g. Ananya &amp; Rohan"
                      value={coupleName}
                      aria-invalid={nameError}
                      className={`auth-input ${nameError ? "is-error" : ""}`}
                      onChange={(e) => {
                        setCoupleName(e.target.value);
                        if (nameError) setNameError(false);
                      }}
                    />
                  </div>

                  <div className="auth-two-col">
                    <div className="auth-field">
                      <label htmlFor="auth-wedding-date" className="auth-label">
                        Wedding Date
                      </label>
                      <input
                        id="auth-wedding-date"
                        type="date"
                        value={weddingDate}
                        className="auth-input"
                        onChange={(e) => setWeddingDate(e.target.value)}
                      />
                    </div>
                    <div className="auth-field">
                      <label htmlFor="auth-city" className="auth-label">
                        Destination City
                      </label>
                      <select
                        id="auth-city"
                        value={city}
                        className="auth-input"
                        onChange={(e) => setCity(e.target.value)}
                      >
                        <option value="Jaipur">Jaipur (Royal Heritage)</option>
                        <option value="Udaipur">Udaipur (Lakeside Venues)</option>
                        <option value="Delhi">Delhi (Luxury Banquets)</option>
                        <option value="Goa">Goa (Beach Celebration)</option>
                        <option value="Mumbai">Mumbai (Grand Luxury)</option>
                      </select>
                    </div>
                  </div>

                  <div className="auth-two-col">
                    <div className="auth-field">
                      <label htmlFor="auth-budget" className="auth-label">
                        Target Budget (₹)
                      </label>
                      <input
                        id="auth-budget"
                        type="number"
                        min="0"
                        step="50000"
                        value={budget}
                        className="auth-input"
                        onChange={(e) => setBudget(e.target.value)}
                      />
                    </div>
                    <div className="auth-field">
                      <label htmlFor="auth-theme" className="auth-label">
                        Preferred Aesthetic
                      </label>
                      <select
                        id="auth-theme"
                        value={theme}
                        className="auth-input"
                        onChange={(e) => setTheme(e.target.value)}
                      >
                        {THEMES.map((t) => (
                          <option key={t} value={t}>{t}</option>
                        ))}
                      </select>
                    </div>
                  </div>
                </>
              )}

              {/* Email Field */}
              <div className="auth-field">
                <label htmlFor="auth-email" className="auth-label">
                  Email address
                </label>
                <input
                  id="auth-email"
                  type="email"
                  required
                  autoComplete="email"
                  placeholder={roleMeta[role].placeholderEmail}
                  value={email}
                  aria-invalid={emailError}
                  className={`auth-input ${emailError ? "is-error" : ""}`}
                  onChange={(e) => {
                    setEmail(e.target.value);
                    if (emailError) setEmailError(false);
                  }}
                />
              </div>

              {/* Password Field */}
              <div className="auth-field">
                <div className="auth-label-row">
                  <label htmlFor="auth-password" className="auth-label">
                    Password{" "}
                    {mode === "register" && (
                      <span className="auth-label-hint">(min 6 characters)</span>
                    )}
                  </label>
                  {mode === "signin" && (
                    <button
                      type="button"
                      className="auth-text-btn"
                      onClick={handleOpenForgot}
                    >
                      Forgot password?
                    </button>
                  )}
                </div>
                <div className="auth-input-wrap">
                  <input
                    id="auth-password"
                    key={`pw-${mode}`}
                    type={showPassword ? "text" : "password"}
                    required
                    minLength={6}
                    autoComplete={mode === "register" ? "new-password" : "current-password"}
                    placeholder={
                      mode === "register"
                        ? "Create a password (min 6 characters)"
                        : "Enter your password"
                    }
                    value={password}
                    aria-invalid={passwordError}
                    className={`auth-input has-action ${passwordError ? "is-error" : ""}`}
                    onChange={(e) => {
                      setPassword(e.target.value);
                      if (passwordError) setPasswordError(false);
                    }}
                  />
                  <button
                    type="button"
                    className="auth-eye-btn"
                    onClick={() => setShowPassword((prev) => !prev)}
                    aria-label={showPassword ? "Hide password" : "Show password"}
                    aria-pressed={showPassword}
                  >
                    <Icon name={showPassword ? "eyeOff" : "eye"} size={16} />
                  </button>
                </div>
              </div>

              {/* Confirm Password Field (Registration Only) */}
              {mode === "register" && (
                <div className="auth-field">
                  <label htmlFor="auth-confirm-password" className="auth-label">
                    Confirm password
                  </label>
                  <div className="auth-input-wrap">
                    <input
                      id="auth-confirm-password"
                      type={showConfirmPassword ? "text" : "password"}
                      required
                      minLength={6}
                      autoComplete="new-password"
                      placeholder="Re-enter your password"
                      value={confirmPassword}
                      aria-invalid={confirmPasswordError}
                      className={`auth-input has-action ${confirmPasswordError ? "is-error" : ""}`}
                      onChange={(e) => {
                        setConfirmPassword(e.target.value);
                        if (confirmPasswordError) setConfirmPasswordError(false);
                      }}
                    />
                    <button
                      type="button"
                      className="auth-eye-btn"
                      onClick={() => setShowConfirmPassword((prev) => !prev)}
                      aria-label={showConfirmPassword ? "Hide confirm password" : "Show confirm password"}
                      aria-pressed={showConfirmPassword}
                    >
                      <Icon name={showConfirmPassword ? "eyeOff" : "eye"} size={16} />
                    </button>
                  </div>
                </div>
              )}

              {/* Remember Me Checkbox */}
              {mode === "signin" && (
                <label htmlFor="auth-remember" className="auth-checkbox-row">
                  <input
                    id="auth-remember"
                    type="checkbox"
                    checked={rememberMe}
                    onChange={(e) => setRememberMe(e.target.checked)}
                  />
                  <span>Keep me signed in for 30 days</span>
                </label>
              )}

              {/* Primary Submit CTA */}
              <button
                type="submit"
                disabled={loading}
                className="auth-submit-btn"
              >
                {loading ? (
                  <>
                    <span className="auth-spinner" aria-hidden="true" />
                    <span>{mode === "register" ? "Creating your studio..." : "Signing in..."}</span>
                  </>
                ) : (
                  <>
                    <span>
                      {mode === "register" ? "Create Wedding Studio" : "Sign In to Studio"}
                    </span>
                    <Icon name="arrowRight" size={16} />
                  </>
                )}
              </button>
            </form>

            {/* Natural Mode Switch Prompt */}
            <p className="auth-switch-prompt">
              {mode === "signin" ? (
                <>
                  New to SubhVivah?{" "}
                  <button
                    type="button"
                    className="auth-text-btn"
                    onClick={() => switchMode("register")}
                  >
                    Create an account
                  </button>
                </>
              ) : (
                <>
                  Already have a studio account?{" "}
                  <button
                    type="button"
                    className="auth-text-btn"
                    onClick={() => switchMode("signin")}
                  >
                    Sign in
                  </button>
                </>
              )}
            </p>

            {/* Real Clickable Legal Links */}
            <p className="auth-legal">
              By continuing, you agree to SubhVivah&apos;s{" "}
              <button
                type="button"
                className="auth-legal-btn"
                onClick={() => setActiveModal("terms")}
              >
                Terms of Service
              </button>{" "}
              and{" "}
              <button
                type="button"
                className="auth-legal-btn"
                onClick={() => setActiveModal("privacy")}
              >
                Privacy Policy
              </button>
              .
            </p>
          </div>
        </section>
      </div>

      {/* Password Recovery & Legal Modals */}
      {activeModal && (
        <div
          className="auth-modal-backdrop"
          role="presentation"
          onClick={(e) => {
            if (e.target === e.currentTarget) setActiveModal(null);
          }}
        >
          <div
            className="auth-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="auth-modal-title"
          >
            <div className="auth-modal-head">
              <div>
                <h3 id="auth-modal-title" className="auth-modal-title">
                  {activeModal === "forgot"
                    ? "Account Recovery"
                    : LEGAL_COPY[activeModal].title}
                </h3>
                {activeModal !== "forgot" && (
                  <p className="auth-modal-meta">{LEGAL_COPY[activeModal].updated}</p>
                )}
              </div>
              <button
                type="button"
                className="auth-modal-close"
                aria-label="Close dialog"
                onClick={() => setActiveModal(null)}
              >
                <Icon name="close" size={18} />
              </button>
            </div>

            {activeModal === "forgot" ? (
              <div className="auth-modal-body">
                {resetSubmitted ? (
                  <div className="auth-recovery-done">
                    <div className="auth-recovery-icon">
                      <Icon name="checkCircle" size={22} color="var(--teal)" />
                    </div>
                    <p>
                      Our studio concierge handles password resets securely to protect private wedding plans.
                      Reach us with <strong>{resetEmail || "your registered email"}</strong> and we will restore your access promptly.
                    </p>
                    <div className="auth-concierge-box">
                      <span>
                        <Icon name="mail" size={14} color="var(--plum)" /> concierge@subhvivah.in
                      </span>
                      <span>
                        <Icon name="phone" size={14} color="var(--plum)" /> {conciergePhone}
                      </span>
                    </div>
                    <button
                      type="button"
                      className="auth-submit-btn"
                      onClick={() => setActiveModal(null)}
                    >
                      Back to Sign In
                    </button>
                  </div>
                ) : (
                  <form onSubmit={handleResetSubmit} className="auth-form">
                    <p className="auth-modal-desc">
                      Enter the email associated with your SubhVivah studio to get concierge recovery instructions.
                    </p>
                    <div className="auth-field">
                      <label htmlFor="auth-reset-email" className="auth-label">
                        Registered email
                      </label>
                      <input
                        id="auth-reset-email"
                        type="email"
                        required
                        placeholder="you@example.com"
                        value={resetEmail}
                        className="auth-input"
                        onChange={(e) => setResetEmail(e.target.value)}
                      />
                    </div>
                    <button type="submit" className="auth-submit-btn">
                      <span>Continue Recovery</span>
                      <Icon name="arrowRight" size={15} />
                    </button>
                  </form>
                )}
              </div>
            ) : (
              <div className="auth-modal-body">
                {LEGAL_COPY[activeModal].sections.map((sec) => (
                  <div key={sec.heading} className="auth-legal-section">
                    <h4>{sec.heading}</h4>
                    <p>{sec.body}</p>
                  </div>
                ))}
                <button
                  type="button"
                  className="auth-submit-btn"
                  style={{ marginTop: "8px" }}
                  onClick={() => setActiveModal(null)}
                >
                  Close
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
