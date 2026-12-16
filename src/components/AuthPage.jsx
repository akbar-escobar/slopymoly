import { useState } from "react";

export default function AuthPage({ authMode, authError, loading, portal = "consumer", onLogin, onToggleMode, onSwitchPortal }) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const register = authMode === "register";
  const seller = portal === "seller";
  const submit = async (event) => { event.preventDefault(); await onLogin(email, password, portal); };

  return <section className="page"><div className="auth-wrap"><form className="panel auth-panel" onSubmit={submit}>
    <div className="kicker">LOKAL / {seller ? "SELLER PORTAL" : "COMMUNITY"}</div>
    <h2>{register ? (seller ? "Create your seller account." : "Join the local community.") : (seller ? "Seller login." : "Welcome back.")}</h2>
    <p className="muted auth-description">{seller ? "Manage your UMKM, display your rotating store QR, and design collectible badges." : "Sign in to collect badges, track your EXP, and discover local businesses."}</p>
    <label>Email</label><input type="email" value={email} onChange={(event) => setEmail(event.target.value)} placeholder="you@example.com" required />
    <label>Password</label><input type="password" value={password} onChange={(event) => setPassword(event.target.value)} placeholder="Your password" required />
    <button className="button full" type="submit" disabled={loading}>{loading ? "Please wait..." : register ? "Create account" : "Login"}</button>
    {authError && <p className="error">{authError}</p>}
    <p className="auth-switch">{register ? "Already have an account?" : "New to LOKAL?"} <button type="button" onClick={onToggleMode}>{register ? "Login" : "Create account"}</button></p>
    <p className="auth-switch"><button type="button" onClick={onSwitchPortal}>Switch to {seller ? "customer" : "seller"} {seller ? "account" : "portal"}</button></p>
  </form></div></section>;
}
