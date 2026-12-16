import { useEffect } from "react";
import { Navigation, LocateFixed, Search, X, ArrowUpRight, Plus, Minus, Store } from "lucide-react";

export default function MapView({
  map, businesses, allBusinesses, selectedBusiness, searchQuery, onSearch,
  onSelectBusiness, onCloseBusiness, onDirections, onGPS,
  onZoomIn, onZoomOut, routeInfo, geoLoading,
}) {
  useEffect(() => {
    const handler = (event) => onSelectBusiness(event.detail);
    window.addEventListener("lokal:select-business", handler);
    return () => window.removeEventListener("lokal:select-business", handler);
  }, [onSelectBusiness]);

  const handleSearch = (value) => {
    onSearch(value);
    const query = value.trim().toLowerCase();
    if (!query) return;
    const matches = allBusinesses.filter((business) =>
      (business.name || "").toLowerCase().includes(query) ||
      (business.address || "").toLowerCase().includes(query) ||
      (business.tags || []).some((tag) => tag.toLowerCase().includes(query))
    );
    if (matches.length) map.focusMatches(matches);
  };

  return (
    <section className="page map-page" id="mapPage">
      <div id="map" ref={map.containerRef}>
        {map.mapError && <div className="map-fallback"><div><Store size={28}/><strong>Map preview unavailable</strong><span>{map.mapError}</span></div></div>}
      </div>
      <div className="map-toolbar glass-surface">
        <div className="map-search"><Search size={17}/><input aria-label="Search businesses" value={searchQuery} onChange={(event) => handleSearch(event.target.value)} placeholder="Search local businesses..."/><span className="search-shortcut">⌕</span></div>
        <div className="toolbar-divider" />
        <button className="toolbar-action" onClick={onDirections} title="Get directions"><Navigation size={16}/><span>Directions</span></button>
        <button className="toolbar-icon" aria-label="Use current GPS location" onClick={onGPS} disabled={geoLoading} title="My location"><LocateFixed size={17}/></button>
        <div className="toolbar-divider compact-divider" />
        <button className="toolbar-icon" aria-label="Zoom in" onClick={onZoomIn} title="Zoom in"><Plus size={17}/></button>
        <button className="toolbar-icon" aria-label="Zoom out" onClick={onZoomOut} title="Zoom out"><Minus size={17}/></button>
      </div>
     {selectedBusiness && <article className="map-card glass-surface" aria-label={`${selectedBusiness.name} information`}>
        <div className="map-card-top"><span className="map-card-icon"><Store size={23}/></span><span className="map-card-category">LOCAL BUSINESS</span><button aria-label="Close business" onClick={onCloseBusiness}><X size={16}/></button></div>
        <div className="map-card-body">
          <div className="kicker">{(selectedBusiness.tags || []).join(" · ") || "LOCAL BUSINESS"}</div>
          <h3>{selectedBusiness.name}</h3>
          <p>{selectedBusiness.description || "Discover this local business in Bandar Lampung."}</p>
          <div className="business-tags">{(selectedBusiness.tags || []).map((tag) => <span className="tag" key={tag}>{tag}</span>)}</div>
          <p className="business-address">{selectedBusiness.address}</p>
          {routeInfo && <div className="route-info">{routeInfo}</div>}
          <button className="button full" onClick={onDirections}>Get directions <ArrowUpRight size={14}/></button>
        </div>
      </article>}
    </section>
  );
}
