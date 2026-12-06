import { useEffect, useState } from "react";
import { Cloud, LogOut, ShieldCheck, X } from "lucide-react";

export default function AuthModal({ open, onClose, auth }) {
  const [authTab, setAuthTab] = useState("signin");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [localName, setLocalName] = useState(auth.guestName || "");
  const [savedNotice, setSavedNotice] = useState("");

  useEffect(() => {
    if (!open) return undefined;
    setLocalName(auth.guestName || "");
    setSavedNotice("");
    const onKeyDown = (e) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, auth.guestName, onClose]);

  if (!open) return null;

  const isSignedInAccount = Boolean(auth.user && !auth.user.isAnonymous);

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
        className="modal-card"
        role="dialog"
        aria-modal="true"
        aria-labelledby="auth-modal-title"
      >
        <div className="panel-header">
          <div>
            <h2 className="panel-title" id="auth-modal-title">
              Account &amp; Sync
            </h2>
            <p className="panel-subtitle">
              {auth.isFirebase
                ? "Optional sign-in to sync records across devices"
                : "Running locally in Demo Mode — no sign-in required"}
            </p>
          </div>
          <button
            type="button"
            className="icon-btn"
            aria-label="Close account dialog"
            onClick={onClose}
          >
            <X size={18} aria-hidden="true" />
          </button>
        </div>

        {!auth.isFirebase ? (
          <div className="tx-form">
            <div className="auth-info-box">
              <Cloud size={18} aria-hidden="true" />
              <div>
                <strong>Guest Mode Active</strong>
                <p>
                  No login is needed to use the app. Your data stays in this
                  browser until you connect a Firebase project in{" "}
                  <code>.env.local</code>.
                </p>
              </div>
            </div>

            <form className="tx-form" onSubmit={handleSaveGuestProfile}>
              <div className="field-group">
                <label className="field-label" htmlFor="guest-display-name">
                  Your Display Name (optional)
                </label>
                <input
                  id="guest-display-name"
                  type="text"
                  className="field-input"
                  placeholder="e.g., Milourence"
                  maxLength={40}
                  value={localName}
                  onChange={(e) => {
                    setLocalName(e.target.value);
                    if (savedNotice) setSavedNotice("");
                  }}
                />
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
          <div className="tx-form">
            <div className="auth-info-box">
              <ShieldCheck size={18} aria-hidden="true" />
              <div>
                <strong>Signed in as {auth.displayLabel}</strong>
                <p>Your transactions sync securely to your Firebase account.</p>
              </div>
            </div>
            <button
              type="button"
              className="btn-secondary"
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
          <div className="tx-form">
            <div className="type-toggle" role="group" aria-label="Account mode">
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

            {auth.authError && (
              <div className="error-summary" role="alert">
                <p className="error-summary-title">{auth.authError}</p>
              </div>
            )}

            <form className="tx-form" onSubmit={handleEmailSubmit}>
              <div className="field-group">
                <label className="field-label" htmlFor="auth-email">
                  Email
                </label>
                <input
                  id="auth-email"
                  type="email"
                  required
                  className="field-input"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                />
              </div>
              <div className="field-group">
                <label className="field-label" htmlFor="auth-password">
                  Password (min. 6 characters)
                </label>
                <input
                  id="auth-password"
                  type="password"
                  required
                  minLength={6}
                  className="field-input"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                />
              </div>
              <button
                type="submit"
                className="btn-primary"
                disabled={auth.busy}
              >
                {authTab === "signin" ? "Sign In" : "Create Account & Keep Data"}
              </button>
            </form>

            <button
              type="button"
              className="btn-secondary"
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
              Continue with Google
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
