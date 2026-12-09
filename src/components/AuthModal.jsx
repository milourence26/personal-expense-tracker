import { useEffect, useState } from "react";
import {
  CheckCircle2,
  Cloud,
  Eye,
  EyeOff,
  Lock,
  LogOut,
  Mail,
  ShieldCheck,
  User,
  X,
} from "lucide-react";
import BrandLogo from "./BrandLogo.jsx";

function GoogleMark() {
  return (
    <svg
      width="18"
      height="18"
      viewBox="0 0 24 24"
      aria-hidden="true"
      className="google-mark-svg"
    >
      <path
        fill="#4285F4"
        d="M23.49 12.27c0-.79-.07-1.54-.2-2.27H12v4.3h6.44a5.51 5.51 0 0 1-2.39 3.62v3h3.87c2.26-2.08 3.57-5.15 3.57-8.65z"
      />
      <path
        fill="#34A853"
        d="M12 24c3.24 0 5.95-1.07 7.93-2.91l-3.87-3c-1.07.72-2.45 1.15-4.06 1.15-3.12 0-5.77-2.11-6.71-4.95H1.3v3.1A12 12 0 0 0 12 24z"
      />
      <path
        fill="#FBBC05"
        d="M5.29 14.29a7.21 7.21 0 0 1 0-4.58v-3.1H1.3a12 12 0 0 0 0 10.78l3.99-3.1z"
      />
      <path
        fill="#EA4335"
        d="M12 4.75c1.76 0 3.34.61 4.58 1.8l3.44-3.44C17.95 1.19 15.24 0 12 0A12 12 0 0 0 1.3 6.61l3.99 3.1C6.23 6.86 8.88 4.75 12 4.75z"
      />
    </svg>
  );
}

function formatAuthError(raw) {
  if (!raw) return "";
  if (raw.includes("auth/invalid-credential") || raw.includes("auth/wrong-password")) {
    return "Incorrect email or password. Please check your credentials and try again.";
  }
  if (raw.includes("auth/user-not-found")) {
    return "No account found with that email. Try switching to Create Account.";
  }
  if (raw.includes("auth/email-already-in-use")) {
    return "An account with this email already exists. Switch to Sign In instead.";
  }
  if (raw.includes("auth/weak-password")) {
    return "Please choose a stronger password (at least 6 characters).";
  }
  if (raw.includes("auth/popup-closed-by-user")) {
    return "Google sign-in popup was closed before finishing.";
  }
  if (raw.includes("auth/popup-blocked")) {
    return "Your browser blocked the sign-in popup. Please allow popups for this site or use Email & Password sign-in.";
  }
  if (raw.includes("auth/operation-not-allowed")) {
    return "This sign-in method isn't enabled yet in Firebase Authentication settings.";
  }
  if (raw.includes("auth/unauthorized-domain")) {
    return "This domain isn't authorized in Firebase Auth settings yet.";
  }
  return raw;
}

function getInitials(label) {
  const clean = (label || "").trim();
  if (!clean) return "U";
  const parts = clean.split(/[\s@._-]+/).filter(Boolean);
  if (parts.length >= 2) {
    return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
  }
  return clean.slice(0, 2).toUpperCase();
}

export default function AuthModal({ open, onClose, auth }) {
  const [authTab, setAuthTab] = useState("signin");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [localName, setLocalName] = useState(auth.guestName || "");
  const [savedNotice, setSavedNotice] = useState("");

  useEffect(() => {
    if (!open) return undefined;
    setLocalName(auth.guestName || "");
    setSavedNotice("");
    setShowPassword(false);
    const onKeyDown = (e) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, auth.guestName, onClose]);

  if (!open) return null;

  const isSignedInAccount = Boolean(auth.user && !auth.user.isAnonymous);
  const friendlyError = formatAuthError(auth.authError);

  const handleEmailSubmit = async (event) => {
    event.preventDefault();
    if (!email.trim() || password.length < 6) return;
    try {
      if (authTab === "signin") {
        await auth.signInEmail(email.trim(), password);
      } else {
        await auth.registerEmail(email.trim(), password);
      }
      setPassword("");
      onClose();
    } catch {
      // auth.authError displays the message.
    }
  };

  const handleSaveGuestProfile = (event) => {
    event.preventDefault();
    auth.setGuestName(localName);
    setSavedNotice("Display name updated.");
  };

  return (
    <div
      className="modal-backdrop"
      role="presentation"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        className="modal-card auth-modal-card"
        role="dialog"
        aria-modal="true"
        aria-labelledby="auth-modal-title"
      >
        <div className="auth-modal-accent" aria-hidden="true" />

        <div className="auth-modal-top">
          <div className="auth-brand-row">
            <BrandLogo size={38} />
            <div>
              <h2 className="auth-modal-title" id="auth-modal-title">
                Account &amp; Sync
              </h2>
              <p className="auth-modal-subtitle">
                {auth.isFirebase
                  ? isSignedInAccount
                    ? "Your personal cloud workspace is active"
                    : "Sign in to sync your real data across phone and laptop"
                  : "Saved locally on this device — connect Firebase for cloud sync"}
              </p>
            </div>
          </div>

          <button
            type="button"
            className="icon-btn auth-close-btn"
            aria-label="Close account dialog"
            onClick={onClose}
          >
            <X size={18} aria-hidden="true" />
          </button>
        </div>

        {!auth.isFirebase ? (
          <div className="auth-body">
            <div className="auth-info-box">
              <span className="auth-info-icon" aria-hidden="true">
                <Cloud size={18} />
              </span>
              <div>
                <strong>Local Personal Storage Active</strong>
                <p>
                  Your real transactions, budgets, and recurring bills are saved
                  privately in this browser. Add your Firebase project keys in{" "}
                  <code>.env.local</code> (or Vercel Environment Variables) to
                  enable real-time cloud sync across devices.
                </p>
              </div>
            </div>

            <form className="tx-form" onSubmit={handleSaveGuestProfile}>
              <div className="field-group">
                <label className="field-label" htmlFor="guest-display-name">
                  Your Display Name (optional)
                </label>
                <div className="input-icon-wrap">
                  <User size={16} className="input-leading-icon" aria-hidden="true" />
                  <input
                    id="guest-display-name"
                    type="text"
                    className="field-input has-leading-icon"
                    placeholder="e.g., Milourence"
                    maxLength={40}
                    value={localName}
                    onChange={(e) => {
                      setLocalName(e.target.value);
                      if (savedNotice) setSavedNotice("");
                    }}
                  />
                </div>
              </div>
              {savedNotice && (
                <p className="import-success" role="status">
                  {savedNotice}
                </p>
              )}
              <button type="submit" className="btn-primary">
                Save Display Name
              </button>
            </form>
          </div>
        ) : isSignedInAccount ? (
          <div className="auth-body">
            <div className="auth-profile-card">
              {auth.user.photoURL ? (
                <img
                  src={auth.user.photoURL}
                  alt=""
                  className="auth-avatar-img"
                  referrerPolicy="no-referrer"
                />
              ) : (
                <span className="auth-avatar-fallback" aria-hidden="true">
                  {getInitials(auth.displayLabel)}
                </span>
              )}
              <div className="auth-profile-meta">
                <strong className="auth-profile-name">
                  {auth.user.displayName || auth.displayLabel}
                </strong>
                {auth.user.email && (
                  <span className="auth-profile-email">{auth.user.email}</span>
                )}
                <span className="auth-sync-pill">
                  <CheckCircle2 size={13} aria-hidden="true" />
                  Cloud Sync Active
                </span>
              </div>
            </div>

            <p className="auth-helper-copy">
              Signed in as <strong>{auth.displayLabel}</strong>. Your
              transactions, monthly budgets, and recurring bills sync
              automatically via Firebase Firestore.
            </p>

            <button
              type="button"
              className="btn-secondary auth-signout-btn"
              onClick={async () => {
                await auth.logout();
                onClose();
              }}
            >
              <LogOut size={15} aria-hidden="true" />
              Sign Out
            </button>
          </div>
        ) : (
          <div className="auth-body">
            <button
              type="button"
              className="btn-google"
              disabled={auth.busy}
              onClick={async () => {
                try {
                  await auth.signInGoogle();
                  onClose();
                } catch {
                  // Handled via auth.authError
                }
              }}
            >
              <GoogleMark />
              <span>{auth.busy ? "Connecting..." : "Continue with Google"}</span>
            </button>

            <div className="auth-divider" role="separator">
              <span>or continue with email</span>
            </div>

            <div className="type-toggle auth-mode-toggle" role="group" aria-label="Account mode">
              <button
                type="button"
                className={`type-btn ${authTab === "signin" ? "active-primary" : ""}`}
                aria-pressed={authTab === "signin"}
                onClick={() => setAuthTab("signin")}
              >
                Sign In
              </button>
              <button
                type="button"
                className={`type-btn ${authTab === "signup" ? "active-primary" : ""}`}
                aria-pressed={authTab === "signup"}
                onClick={() => setAuthTab("signup")}
              >
                Create Account
              </button>
            </div>

            {friendlyError && (
              <div className="error-summary" role="alert">
                <p className="error-summary-title">{friendlyError}</p>
              </div>
            )}

            <form className="tx-form" onSubmit={handleEmailSubmit}>
              <div className="field-group">
                <label className="field-label" htmlFor="auth-email">
                  Email
                </label>
                <div className="input-icon-wrap">
                  <Mail size={16} className="input-leading-icon" aria-hidden="true" />
                  <input
                    id="auth-email"
                    type="email"
                    autoComplete="email"
                    placeholder="you@example.com"
                    required
                    className="field-input has-leading-icon"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                  />
                </div>
              </div>

              <div className="field-group">
                <label className="field-label" htmlFor="auth-password">
                  Password (min. 6 characters)
                </label>
                <div className="input-icon-wrap">
                  <Lock size={16} className="input-leading-icon" aria-hidden="true" />
                  <input
                    id="auth-password"
                    type={showPassword ? "text" : "password"}
                    autoComplete={
                      authTab === "signin" ? "current-password" : "new-password"
                    }
                    placeholder="Enter your password"
                    required
                    minLength={6}
                    className="field-input has-leading-icon has-trailing-action"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                  />
                  <button
                    type="button"
                    className="input-action-btn"
                    aria-label={showPassword ? "Hide password" : "Show password"}
                    onClick={() => setShowPassword((prev) => !prev)}
                  >
                    {showPassword ? (
                      <EyeOff size={16} aria-hidden="true" />
                    ) : (
                      <Eye size={16} aria-hidden="true" />
                    )}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                className="btn-primary auth-submit-btn"
                disabled={auth.busy}
              >
                {auth.busy
                  ? authTab === "signin"
                    ? "Signing in..."
                    : "Creating account..."
                  : authTab === "signin"
                    ? "Sign In"
                    : "Create Account & Keep Data"}
              </button>
            </form>
          </div>
        )}

        <footer className="auth-trust-footer">
          <ShieldCheck size={14} aria-hidden="true" />
          <span>Private per-user records · Protected by Firebase Auth &amp; Security Rules</span>
        </footer>
      </div>
    </div>
  );
}
