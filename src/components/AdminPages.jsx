import React from "react";
import { useEffect } from "react";
import { Plus, RefreshCw, Store, QrCode, Pencil, Trash2, X, Download } from "lucide-react";

export function DashboardPage({ stores, user, onNewStore, onGoQR }) {
  return (
    <section className="page"><div className="admin-shell">
      <div className="heading"><div className="kicker">BUSINESS MANAGEMENT</div><h2>My dashboard.</h2><p>Manage your businesses and how customers discover them.</p></div>
      <div className="admin-stats">
        <div className="panel stat"><small>TOTAL BUSINESSES</small><strong>{stores.length}</strong></div>
        <div className="panel stat"><small>PUBLISHED</small><strong>{stores.filter((store) => store.is_published).length}</strong></div>
        <div className="panel stat"><small>ACCOUNT</small><strong className="account-stat">{user ? "Active" : "Owner"}</strong></div>
      </div>
      <div className="grid2">
        <div className="panel"><div className="panel-head"><h3>Your business</h3></div><div className="panel-body"><p className="muted">Add your store to LOKAL so customers can discover your products, location, and information.</p><button className="button full" onClick={onNewStore}><Plus size={14} /> Add a business</button></div></div>
        <div className="panel"><div className="panel-head"><h3>QR code</h3></div><div className="panel-body"><p className="muted">Generate a QR code that identifies your business. Customers can scan it to open your LOKAL business page.</p><button className="button secondary full" onClick={onGoQR}>Open QR generator ↗</button></div></div>
      </div>
    </div></section>
  );
}

export function StoreEditor({ open, editingId, form, onChange, onClose, onSubmit, onGeocode, geoStatus, error }) {
  if (!open) return null;
  return (
    <div className="panel store-editor" id="storeEditor">
      <div className="panel-head"><h3>{editingId ? "Edit business" : "Add business"}</h3><button className="button secondary small" onClick={onClose}><X size={13} /> Close</button></div>
      <div className="panel-body">
        <form onSubmit={(event) => { event.preventDefault(); onSubmit(); }}>
          <div className="form-grid">
            <div><label>Business name *</label><input value={form.name} onChange={(e) => onChange("name", e.target.value)} required maxLength={100} placeholder="Example: Kopi Ruang" /></div>
            <div><label>Phone number</label><input type="tel" value={form.phone} onChange={(e) => onChange("phone", e.target.value)} placeholder="08xxxxxxxxxx" /></div>
            <div className="wide"><label>Full business address *</label><input value={form.address} onChange={(e) => onChange("address", e.target.value)} required placeholder="Street, district, Bandar Lampung" /></div>
            <div className="wide geo-row"><button type="button" className="button secondary small" onClick={onGeocode}>Find address coordinates</button><span className="location-status">{geoStatus}</span></div>
            <div><label>Latitude</label><input type="number" step="any" value={form.latitude} onChange={(e) => onChange("latitude", e.target.value)} placeholder="-5.4" /></div>
            <div><label>Longitude</label><input type="number" step="any" value={form.longitude} onChange={(e) => onChange("longitude", e.target.value)} placeholder="105.2" /></div>
            <div className="wide"><label>Tags (comma separated)</label><input value={form.tags} onChange={(e) => onChange("tags", e.target.value)} placeholder="food, coffee, shop, handmade" /></div>
            <div className="wide"><label>Description</label><textarea value={form.description} onChange={(e) => onChange("description", e.target.value)} maxLength={1500} placeholder="Tell customers about your business..." /></div>
            <div className="wide checkbox-line"><label><input type="checkbox" checked={form.isPublished} onChange={(e) => onChange("isPublished", e.target.checked)} /> Publish this business to customers</label></div>
          </div>
          {error && <p className="error">{error}</p>}
          <button className="button full" type="submit">Save business information</button>
        </form>
      </div>
    </div>
  );
}

export function StoresPage({ stores, loading, onNewStore, onRefresh, onEdit, onQR, onDelete, editorProps }) {
  useEffect(() => {
    if (editorProps.open) document.getElementById("storeEditor")?.scrollIntoView({ behavior: "smooth", block: "start" });
  }, [editorProps.open]);
  return (
    <section className="page"><div className="admin-shell">
      <div className="heading heading-row"><div><div className="kicker">BUSINESS MANAGEMENT</div><h2>My businesses.</h2><p>Manage the information customers see on LOKAL.</p></div><button className="button" onClick={onNewStore}><Plus size={14} /> Add store</button></div>
      <div className="panel">
        <div className="panel-head"><h3>Registered stores</h3><button className="button secondary small" onClick={onRefresh} disabled={loading}><RefreshCw size={12} /> Refresh</button></div>
        {stores.length ? stores.map((store) => (
          <div className="store-row" key={store.id}>
            <div className="store-icon"><Store size={22} /></div>
            <div className="store-row-info"><strong>{store.name}</strong><small>{store.address}</small><small>{store.is_published ? "Published" : "Unpublished"}</small></div>
            <div className="store-actions">
              <button className="button secondary small" onClick={() => onEdit(store.id)}><Pencil size={12} /> Edit</button>
              <button className="button secondary small" onClick={() => onQR(store.id)}><QrCode size={12} /> QR</button>
              <button className="button danger small" onClick={() => onDelete(store.id)}><Trash2 size={12} /> Delete</button>
            </div>
          </div>
        )) : <div className="panel-body muted">{loading ? "Loading your businesses..." : "No businesses yet. Add your first store."}</div>}
      </div>
      <StoreEditor {...editorProps} />
    </div></section>
  );
}

export function QRPage({ stores, selectedStoreId, onSelect, onGenerate, onDownload, qrData, qrLabel, loading, expiresAt }) {
  const [now, setNow] = React.useState(Date.now());
  const refreshing = React.useRef(false);
  React.useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, []);
  React.useEffect(() => {
    if (!selectedStoreId || !expiresAt || loading) return undefined;
    const remaining = new Date(expiresAt).getTime() - now;
    if (remaining <= 15000 && !refreshing.current) {
      refreshing.current = true;
      Promise.resolve(onGenerate()).finally(() => { refreshing.current = false; });
    }
    return undefined;
  }, [selectedStoreId, expiresAt, now, loading, onGenerate]);
  const seconds = expiresAt ? Math.max(0, Math.floor((new Date(expiresAt).getTime() - now) / 1000)) : null;
  const countdown = seconds === null ? "—" : `${String(Math.floor(seconds / 3600)).padStart(2,"0")}:${String(Math.floor((seconds % 3600) / 60)).padStart(2,"0")}:${String(seconds % 60).padStart(2,"0")}`;
  return (
    <section className="page"><div className="admin-shell">
      <div className="heading"><div className="kicker">SHARED STORE CHECK-IN</div><h2>Your store QR display.</h2><p>Keep this page open on your counter tablet. The same QR can be scanned by many customers during its one-hour session, then LOKAL automatically rotates it.</p></div>
      <div className="grid2">
        <div className="panel"><div className="panel-head"><h3>Select business</h3></div><div className="panel-body">
          <label>Choose your store</label>
          <select value={selectedStoreId} onChange={(event) => onSelect(event.target.value)}><option value="">Select a business</option>{stores.map((store) => <option key={store.id} value={store.id}>{store.name}</option>)}</select>
          <div className="notice">Display this QR after the customer has visited or completed a transaction. Each customer account can redeem the same hourly QR once. Repeat scans do not award repeat visit EXP or duplicate badges.</div>
          <p className="muted qr-note">This QR verifies a store check-in, not the amount or payment of a purchase. Do not describe it as proof of payment.</p>
          <button className="button secondary full" onClick={onGenerate} disabled={!selectedStoreId || loading}>{loading ? "Creating secure QR…" : "Rotate QR now"}</button>
          <p className="muted">Session expires in <strong>{countdown}</strong>. Automatic rotation is enabled while this page remains open.</p>
        </div></div>
        <div className="panel"><div className="panel-head"><h3>Live tablet display</h3></div><div className="panel-body">
          <div className="qr-box" style={{ minHeight: 300 }}>{qrData ? <img src={qrData} alt="Shared hourly store check-in QR code" style={{ width: "min(100%, 420px)" }} /> : <QrCode size={42} color="#8b9689" />}</div>
          <p className="qr-label">{loading ? "Preparing next QR session…" : qrLabel}</p>
          <button className="button full" onClick={onDownload} disabled={!qrData}><Download size={14} /> Download current QR</button>
        </div></div>
      </div>
    </div></section>
  );
}
