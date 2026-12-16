import { useCallback, useEffect, useState } from "react";

const DEMO_USER_KEY = "lokal-demo-user";
const DEMO_ID_KEY = "lokal-demo-user-id";

export function useAuth(showToast) {
  const [user, setUser] = useState(() => {
    try { return JSON.parse(localStorage.getItem(DEMO_USER_KEY) || "null"); } catch { return null; }
  });
  const [authMode, setAuthMode] = useState("login");
  const [authError, setAuthError] = useState("");
  const [authLoading, setAuthLoading] = useState(false);

  const login = useCallback(async (email, password, intent = "consumer") => {
    if (!email.trim() || !password) { setAuthError("Enter your email and password."); return false; }
    setAuthLoading(true); setAuthError("");
    try {
      const normalized = email.trim().toLowerCase();
      const seller = intent === "seller" || normalized.includes("seller") || normalized.includes("admin");
      const nextUser = {
        id: seller ? "demo-seller" : "demo-customer",
        email: normalized,
        user_metadata: { display_name: normalized.split("@")[0], account_intent: seller ? "seller" : "consumer" },
      };
      localStorage.setItem(DEMO_USER_KEY, JSON.stringify(nextUser));
      localStorage.setItem(DEMO_ID_KEY, nextUser.id);
      setUser(nextUser);
      showToast(seller ? "Signed in to the demo seller portal." : "Welcome to the LOKAL demo.");
      return true;
    } finally { setAuthLoading(false); }
  }, [showToast]);

  const logout = useCallback(async () => {
    localStorage.removeItem(DEMO_USER_KEY);
    localStorage.removeItem(DEMO_ID_KEY);
    setUser(null); showToast("Logged out.");
  }, [showToast]);

  const toggleAuthMode = useCallback(() => {
    setAuthMode(mode => mode === "login" ? "register" : "login");
    setAuthError("");
  }, []);

  return { user, authMode, authError, authLoading, login, logout, toggleAuthMode };
}
