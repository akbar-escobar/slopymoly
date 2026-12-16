import { Compass, MapPin, LayoutDashboard, Store, QrCode, LogIn, ArrowLeft } from "lucide-react";

export default function Sidebar({ mode, page, onNavigate, onGoAdmin, onGoCustomer }) {
  const customerItems = [
    { id: "mapPage", label: "Explore", Icon: Compass },
    { id: "locationPage", label: "My location", Icon: MapPin },
  ];
  const adminItems = [
    { id: "adminDashboard", label: "Dashboard", Icon: LayoutDashboard },
    { id: "adminStores", label: "My stores", Icon: Store },
    { id: "adminQR", label: "QR generator", Icon: QrCode },
  ];
  const items = mode === "admin" ? adminItems : customerItems;

  return (
    <aside className="sidebar">
      <div className="brand">LOKAL<span>.</span></div>
      <div className="nav-label">{mode === "admin" ? "MANAGEMENT" : "DISCOVER"}</div>
      <nav className="nav">
        {items.map(({ id, label, Icon }) => (
          <button key={id} className={page === id ? "active" : ""} onClick={() => onNavigate(id)}>
            <span><Icon size={17} strokeWidth={1.8} /></span>{label}
          </button>
        ))}
      </nav>
      <div className="sidebar-bottom">
        {mode === "admin" ? (
          <button className="button secondary" onClick={onGoCustomer}><ArrowLeft size={14} /> Customer website</button>
        ) : (
          <button className="button secondary" onClick={onGoAdmin}><LogIn size={14} /> Owner login ↗</button>
        )}
      </div>
    </aside>
  );
}
