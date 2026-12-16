import { useCallback, useEffect, useMemo, useState } from "react";
import { getBadgeCatalog, getMyProfile, redeemBusinessSession } from "../services/gamificationService";
import BadgeArtwork from "./BadgeArtwork";
import CameraQRScanner from "./CameraQRScanner";
import { Trophy, Compass, RefreshCw, Camera } from "lucide-react";

function extractToken(value) {
  const raw = String(value || "").trim();
  if (!raw) return "";
  try {
    const url = new URL(raw);
    const hash = new URLSearchParams(url.hash.replace(/^#/, ""));
    return hash.get("scan") || hash.get("verify") || raw;
  } catch {
    if (raw.startsWith("#")) {
      const hash = new URLSearchParams(raw.slice(1));
      return hash.get("scan") || hash.get("verify") || raw;
    }
    return raw;
  }
}

export default function CollectionPage({ user, onDiscover }) {
  const [data, setData] = useState({ exp: 0, collections: [], purchases: [] });
  const [catalog, setCatalog] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [filter, setFilter] = useState("all");
  const [qrToken, setQrToken] = useState(() => extractToken(new URLSearchParams(window.location.hash.slice(1)).get("scan") || new URLSearchParams(window.location.hash.slice(1)).get("verify") || ""));
  const [verifyBusy, setVerifyBusy] = useState(false);
  const [unlock, setUnlock] = useState(null);
  const [scannerOpen, setScannerOpen] = useState(false);

  const refresh = useCallback(async () => {
    const [mine, all] = await Promise.all([getMyProfile(user.id), getBadgeCatalog()]);
    setData(mine); setCatalog(all);
  }, [user.id]);

  useEffect(() => {
    let alive = true;
    (async () => {
      try { setLoading(true); const [mine, all] = await Promise.all([getMyProfile(user.id), getBadgeCatalog()]); if (alive) { setData(mine); setCatalog(all); } }
      catch (e) { if (alive) setError(e.message); }
      finally { if (alive) setLoading(false); }
    })();
    return () => { alive = false; };
  }, [user.id]);

  const detected = useCallback((value) => {
    setQrToken(extractToken(value)); setScannerOpen(false); setError("");
  }, []);

  const verify = async (event) => {
    event.preventDefault();
    const token = extractToken(qrToken);
    if (!token) return;
    setVerifyBusy(true); setError("");
    try {
      const result = await redeemBusinessSession(token);
      setUnlock(result); setQrToken("");
      window.history.replaceState(null, "", window.location.pathname);
      await refresh();
    } catch (err) { setError(err.message || "QR verification failed."); }
    finally { setVerifyBusy(false); }
  };

  const collected = new Set(data.collections.map((x) => x.badge_id));
  const historical = data.collections.filter((c) => !catalog.some((b) => b.id === c.badge_id)).map((c) => ({
    id: c.badge_id, business_id: c.business_id, title: c.design_snapshot?.title || "Collected badge",
    rarity: c.design_snapshot?.rarity || "common", umkm: { name: c.design_snapshot?.business_name || "Local business" },
    lokal_badge_versions: [{ design: c.design_snapshot?.design || {} }], collected: true, retired: true,
  }));
  const allBadges = [...catalog, ...historical];
  const rows = useMemo(() => allBadges.map((b) => ({ ...b, collected: collected.has(b.id) || Boolean(b.retired) }))
    .filter((b) => filter === "all" || (filter === "collected" ? b.collected : !b.collected)), [catalog, data.collections, filter]);
  const level = Math.max(1, Math.floor(data.exp / 500) + 1);
  const progress = data.exp % 500;

  return <section className="page"><div className="content">
    <div className="heading"><div className="kicker">YOUR LOCAL JOURNEY</div><h2>My collection.</h2><p>Every badge is a place you visited and a local business you supported.</p></div>
    <div className="collection-hero panel"><div><div className="kicker">LEVEL {level} · {level === 1 ? "EXPLORER" : level < 4 ? "LOCAL ENTHUSIAST" : "LOCAL LEGEND"}</div><h3>{data.profile?.display_name || user.email?.split("@")[0] || "Local Explorer"}</h3><p>{data.exp.toLocaleString()} EXP · {data.collections.length} badges · {data.purchases.length} verified check-ins</p><div className="exp-track"><span style={{ width: `${progress / 500 * 100}%` }} /></div><small>{progress} / 500 EXP to next level</small></div><Trophy size={42} /></div>
    <div className="panel qr-redeem-panel"><div><div className="kicker">STORE CHECK-IN</div><h3>Unlock your next badge.</h3><p>Scan the rotating QR displayed at a participating local business. Each account can check in once per QR session; EXP and badge rewards are protected against repeat farming.</p></div>
      <form onSubmit={verify}><input aria-label="Store QR token" value={qrToken} onChange={(e) => setQrToken(e.target.value)} placeholder="Paste QR token or scan with camera" /><button className="button" disabled={verifyBusy || !qrToken.trim()}>{verifyBusy ? "Verifying…" : "Verify check-in"}</button><button type="button" className="button secondary" onClick={() => setScannerOpen((v) => !v)}><Camera size={14}/> Scan with camera</button></form>
    </div>
    {scannerOpen && <CameraQRScanner onDetected={detected} onClose={() => setScannerOpen(false)} />}
    <div className="collection-toolbar"><div><button className={filter === "all" ? "active" : ""} onClick={() => setFilter("all")}>All ({allBadges.length})</button><button className={filter === "collected" ? "active" : ""} onClick={() => setFilter("collected")}>Collected ({data.collections.length})</button><button className={filter === "missing" ? "active" : ""} onClick={() => setFilter("missing")}>Discover ({Math.max(0, catalog.length - data.collections.length)})</button></div><button className="button secondary small" onClick={() => refresh().catch((e) => setError(e.message))}><RefreshCw size={13}/> Refresh</button></div>
    {error && <p className="error">{error}</p>}
    {unlock && <div className="unlock-overlay" role="dialog" aria-modal="true" aria-label="Check-in result"><div className="unlock-card panel"><div className="kicker">{unlock.badge_collected ? "NEW BADGE UNLOCKED" : "CHECK-IN COMPLETE"}</div>{unlock.badge_collected && <BadgeArtwork design={unlock.design || {}} title={unlock.badge_title} businessName={unlock.business_name || "LOKAL UMKM"} rarity={unlock.rarity} size={230}/>}<h2>{unlock.badge_collected ? unlock.badge_title : unlock.already_checked_in ? "Already checked in." : "You've checked in."}</h2><p>{unlock.badge_collected ? "Another local gem discovered." : unlock.already_checked_in ? "This account has already used this QR session. No extra EXP is awarded." : "Your visit is recorded. There is no repeat badge reward for this business."}</p><strong>+{Number(unlock.visit_exp || 0) + Number(unlock.badge_exp || 0)} EXP</strong><button className="button full" onClick={() => setUnlock(null)}>Continue collecting</button></div></div>}
    {loading ? <div className="panel panel-body">Loading your collection…</div> : rows.length ? <div className="badge-grid">{rows.map((b) => {
      const entry = data.collections.find((x) => x.badge_id === b.id); const snapshot = entry?.design_snapshot;
      const design = snapshot?.design || b.lokal_badge_versions?.[0]?.design || {};
      return <article className={`badge-card panel ${!b.collected ? "not-collected" : ""}`} key={b.id}><div className="badge-card-art"><BadgeArtwork design={design} title={snapshot?.title || b.title} businessName={snapshot?.business_name || b.umkm?.name} rarity={snapshot?.rarity || b.rarity}/></div><div className="badge-card-info"><span className="kicker">{snapshot?.rarity || b.rarity}</span><h3>{snapshot?.title || b.title}</h3><p>{snapshot?.business_name || b.umkm?.name || "Local business"}</p>{b.collected ? <small>Collected {entry?.collected_at ? new Date(entry.collected_at).toLocaleDateString() : "previously"}</small> : <button className="button secondary small" onClick={() => onDiscover(b.umkm)}><Compass size={13}/> Discover business</button>}</div></article>;
    })}</div> : <div className="panel panel-body">No badges in this view yet. Explore the map and support local businesses to start collecting.</div>}
  </div></section>;
}
