import { MapPin, LocateFixed, Search } from "lucide-react";

export default function LocationPage({ addressInput, onAddressChange, onSaveAddress, onGPS, status, loading }) {
  return (
    <section className="page">
      <div className="content">
        <div className="heading"><div className="kicker">YOUR STARTING POINT</div><h2>My location.</h2><p>Set your home address or current location. LOKAL will use it as the starting point for directions to UMKM businesses.</p></div>
        <div className="panel">
          <div className="panel-head"><h3>Saved location</h3></div>
          <div className="panel-body">
            <label>Enter your address</label>
            <div className="location-row">
              <input value={addressInput} onChange={(event) => onAddressChange(event.target.value)} placeholder="Street, district, Bandar Lampung..." />
              <button className="button" onClick={onSaveAddress} disabled={loading}><Search size={14} /> Find</button>
            </div>
            <button className="button secondary full" onClick={onGPS} disabled={loading}><LocateFixed size={15} /> Use my current GPS location</button>
            <p className="location-status"><MapPin size={12} /> {status}</p>
            <div className="notice">Your saved starting location is stored in this browser only. It is not sent to UMKM owners.</div>
          </div>
        </div>
      </div>
    </section>
  );
}