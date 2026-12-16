import { React, useEffect, useRef, useState } from "react";
import { ChevronDown, Compass, MapPin, LayoutDashboard, Store, QrCode, LogIn, LogOut, ArrowLeft } from "lucide-react";
import MapView from "../components/MapView";
import LocationPage from "../components/LocationPage";
import AuthPage from "../components/AuthPage";
import { DashboardPage, StoresPage, QRPage } from "../components/AdminPages";
import { ConfirmDeleteModal, Toast } from "../components/Overlays";
import CollectionPage from "../components/CollectionPage";
import BadgeManagerPage from "../components/BadgeManagerPage";
import { GlassCard } from "./Glass";

const customerItems = [
  { id: "mapPage", label: "Explore", Icon: Compass, hint: "DISCOVER" },
  { id: "locationPage", label: "My location", Icon: MapPin, hint: "DIRECTIONS" },
  { id: "collectionPage", label: "My collection", Icon: Compass, hint: "BADGES" },
];
const adminItems = [
  { id: "adminDashboard", label: "Dashboard", Icon: LayoutDashboard, hint: "OVERVIEW" },
  { id: "adminStores", label: "My stores", Icon: Store, hint: "MANAGEMENT" },
  { id: "adminQR", label: "QR generator", Icon: QrCode, hint: "TOOLS" },
  { id: "adminBadges", label: "Badge studio", Icon: Store, hint: "COLLECTIBLES" },
];

function Navigation({ mode, page, user, actions }) {
  const [open, setOpen] = useState(false);
  const root = useRef(null);
  const items = mode === "admin" ? adminItems : customerItems;
  const active = items.find((item) => item.id === page) || items[0];
  useEffect(() => {
    const outside = (event) => { if (!root.current?.contains(event.target)) setOpen(false); };
    const escape = (event) => { if (event.key === "Escape") setOpen(false); };
    document.addEventListener("pointerdown", outside);
    document.addEventListener("keydown", escape);
    return () => { document.removeEventListener("pointerdown", outside); document.removeEventListener("keydown", escape); };
  }, []);
  const choose = (id) => { actions.navigate(id); setOpen(false); };
  return (
    <div className={`floating-nav ${mode === "admin" ? "floating-nav-admin" : ""}`} ref={root}>
      <button className="nav-trigger glass-surface" aria-expanded={open} aria-haspopup="menu" onClick={() => setOpen((v) => !v)}>
        <span className="nav-brand">LOKAL<span>.</span></span><span className="nav-divider" />
        <span className="nav-current"><small>{active.hint}</small>{active.label}</span>
        <ChevronDown size={16} className={open ? "chevron-open" : ""} />
      </button>
      {open && <GlassCard className="nav-menu" role="menu">
        <div className="nav-menu-label">{mode === "admin" ? "BUSINESS MANAGEMENT" : "YOUR CITY, YOUR LOCAL"}</div>
        {items.map(({ id, label, Icon }) => <button key={id} role="menuitem" className={page === id ? "selected" : ""} onClick={() => choose(id)}><Icon size={16} />{label}{page === id && <span className="nav-dot" />}</button>)}
        <div className="nav-menu-divider" />
        {mode === "admin" ? <>
          <button role="menuitem" onClick={() => { actions.goCustomer(); setOpen(false); }}><ArrowLeft size={16} /> Customer website</button>
          <button role="menuitem" onClick={() => { actions.logout(); setOpen(false); }}><LogOut size={16} /> Sign out</button>
        </> : <>
          {user ? <button role="menuitem" onClick={() => { actions.logout(); setOpen(false); }}><LogOut size={16} /> Sign out</button> : <button role="menuitem" onClick={() => { actions.goConsumerLogin(); setOpen(false); }}><LogIn size={16} /> Customer sign in</button>}
          <button role="menuitem" onClick={() => { actions.goAdmin(); setOpen(false); }}><Store size={16} /> Seller portal</button>
        </>}
      </GlassCard>}
    </div>
  );
}

function AdminHeader({ user }) {
  return <div className="admin-header glass-surface"><span className="admin-header-brand">LOKAL<span>.</span></span><span className="admin-header-divider" /><span className="admin-header-meta"><small>OWNER PORTAL</small>{user?.email || "Business management"}</span><span className="admin-avatar">{(user?.email || "L").slice(0,1).toUpperCase()}</span></div>;
}

export default function LOKALUI({ state, actions, map }) {
  const {
    page, mode, user, authPortal, businesses, allBusinesses, selectedBusiness, searchQuery,
    addressInput, locationStatus, geoLoading, authMode, authError,
    authLoading, stores, loadingStores, editorOpen, editingId, form,
    storeError, geoStatus, deleteOpen, qrStoreId, qrData, qrLabel, qrLoading, qrExpiresAt,
    routeInfo, toastMessage,
  } = state;
  const editorProps = { open: editorOpen, editingId, form, onChange: actions.updateForm, onClose: actions.closeEditor, onSubmit: actions.submitStore, onGeocode: actions.geocodeStoreAddress, geoStatus, error: storeError };
  const mapPage = page === "mapPage";
  return <div className={`app ${mapPage ? "app-map" : "app-document"}`}>
    <div className={`map-layer ${mapPage ? "active" : "inactive"}`}>
      <MapView map={map} businesses={businesses} allBusinesses={allBusinesses} selectedBusiness={selectedBusiness} searchQuery={searchQuery} onSearch={actions.search} onSelectBusiness={actions.selectBusiness} onCloseBusiness={actions.closeBusiness} onDirections={actions.showDirections} onGPS={actions.useGPS} onZoomIn={map.zoomIn} onZoomOut={map.zoomOut} routeInfo={routeInfo} geoLoading={geoLoading} />
    </div>
    <Navigation mode={mode} page={page} user={user} actions={actions} />
    {!mapPage && mode === "admin" && <AdminHeader user={user} />}
    {!mapPage && <main className="main main-document">
      {page === "collectionPage" && !user && <div className="content"><div className="panel panel-body"><div className="kicker">LOKAL COLLECTION</div><h2>Sign in to collect badges.</h2><p className="muted">Your verified visits, EXP, and collectibles are saved to your account.</p><button className="button" onClick={actions.goConsumerLogin}>Customer sign in / create account</button></div></div>}
      {page === "collectionPage" && user && <CollectionPage user={user} onDiscover={(business) => { if (business?.id) actions.openBusiness(business); else actions.navigate("mapPage"); }} />}
      {page === "adminBadges" && <BadgeManagerPage stores={stores} />}
      {page === "locationPage" && <LocationPage addressInput={addressInput} onAddressChange={actions.setAddressInput} onSaveAddress={actions.saveAddress} onGPS={actions.useGPS} status={locationStatus} loading={geoLoading} />}
      {(page === "adminLogin" || page === "consumerLogin") && <AuthPage portal={authPortal} authMode={authMode} authError={authError} loading={authLoading} onLogin={actions.login} onToggleMode={actions.toggleAuthMode} onSwitchPortal={actions.switchAuthPortal} />}
      {page === "adminDashboard" && <DashboardPage stores={stores} user={user} onNewStore={actions.newStore} onGoQR={() => actions.navigate("adminQR")} />}
      {page === "adminStores" && <StoresPage stores={stores} loading={loadingStores} onNewStore={actions.newStore} onRefresh={actions.loadStores} onEdit={actions.editStore} onQR={actions.selectQRStore} onDelete={actions.askDelete} editorProps={editorProps} />}
      {page === "adminQR" && <QRPage stores={stores} selectedStoreId={qrStoreId} onSelect={actions.setQRStore} onGenerate={actions.generateQR} onDownload={actions.downloadQR} qrData={qrData} qrLabel={qrLabel} loading={qrLoading} expiresAt={qrExpiresAt} />}
    </main>}
    <Toast message={toastMessage} />
    <ConfirmDeleteModal open={deleteOpen} onClose={actions.closeDelete} onConfirm={actions.confirmDelete} />
  </div>;
}
