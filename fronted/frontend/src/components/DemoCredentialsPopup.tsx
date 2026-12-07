import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";

const DEMO_EMAIL = "demo@learnflow.com";
const DEMO_PASSWORD = "Demo@12345";
const SESSION_KEY = "learnflow_demo_popup_seen";

function DemoCredentialsPopup() {
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const [visible, setVisible] = useState(false);
  const [copied, setCopied] = useState<"email" | "password" | null>(null);

  useEffect(() => {
    const seen = sessionStorage.getItem(SESSION_KEY);
    if (!seen) {
      setOpen(true);
      requestAnimationFrame(() => setVisible(true));
      sessionStorage.setItem(SESSION_KEY, "1");
    }
  }, []);

  const showPopup = () => {
    setOpen(true);
    requestAnimationFrame(() => requestAnimationFrame(() => setVisible(true)));
  };

  const closePopup = () => {
    setVisible(false);
    window.setTimeout(() => setOpen(false), 220);
  };

  const copyText = async (text: string, field: "email" | "password") => {
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      const ta = document.createElement("textarea");
      ta.value = text;
      ta.style.position = "fixed";
      ta.style.opacity = "0";
      document.body.appendChild(ta);
      ta.select();
      document.execCommand("copy");
      document.body.removeChild(ta);
    }
    setCopied(field);
    window.setTimeout(() => setCopied(null), 1400);
  };

  const goToLogin = () => {
    closePopup();
    navigate("/login?demo=1");
  };

  return (
    <>
      {open && (
        <div
          className={`demo-popup ${visible ? "demo-popup-show" : ""}`}
          role="dialog"
          aria-label="Demo credentials"
        >
          <div className="demo-popup-header">
            <div className="demo-popup-badge">Demo Access</div>
            <button
              type="button"
              className="demo-popup-close"
              onClick={closePopup}
              aria-label="Close"
            >
              ×
            </button>
          </div>

          <h3 className="demo-popup-title">Welcome! <span aria-hidden="true">👋</span></h3>
          <p className="demo-popup-text">
            Want to explore our platform? Use these demo credentials to get started.
          </p>

          <div className="demo-cred">
            <div className="demo-cred-meta">
              <span className="demo-cred-label">Email</span>
              <span className="demo-cred-value">{DEMO_EMAIL}</span>
            </div>
            <button
              type="button"
              className="demo-copy-btn"
              onClick={() => copyText(DEMO_EMAIL, "email")}
              aria-label="Copy email"
              title="Copy email"
            >
              {copied === "email" ? (
                <span className="demo-copied">Copied!</span>
              ) : (
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <rect x="9" y="9" width="13" height="13" rx="2" ry="2"></rect>
                  <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"></path>
                </svg>
              )}
            </button>
          </div>

          <div className="demo-cred">
            <div className="demo-cred-meta">
              <span className="demo-cred-label">Password</span>
              <span className="demo-cred-value">{DEMO_PASSWORD}</span>
            </div>
            <button
              type="button"
              className="demo-copy-btn"
              onClick={() => copyText(DEMO_PASSWORD, "password")}
              aria-label="Copy password"
              title="Copy password"
            >
              {copied === "password" ? (
                <span className="demo-copied">Copied!</span>
              ) : (
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <rect x="9" y="9" width="13" height="13" rx="2" ry="2"></rect>
                  <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"></path>
                </svg>
              )}
            </button>
          </div>

          <button type="button" className="demo-login-btn" onClick={goToLogin}>
            Login Now
          </button>
        </div>
      )}

      {!open && (
        <button
          type="button"
          className="demo-fab"
          onClick={showPopup}
          aria-label="Open demo credentials"
          title="Demo Access"
        >
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"></path>
            <circle cx="12" cy="7" r="4"></circle>
          </svg>
          <span>Demo Access</span>
        </button>
      )}
    </>
  );
}

export default DemoCredentialsPopup;
