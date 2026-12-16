import { useEffect, useRef, useState } from "react";
import { BrowserMultiFormatReader } from "@zxing/browser";
import { Camera, X } from "lucide-react";

export default function CameraQRScanner({ onDetected, onClose }) {
  const videoRef = useRef(null);
  const [error, setError] = useState("");
  useEffect(() => {
    let active = true;
    let controls;
    const reader = new BrowserMultiFormatReader();
    (async () => {
      try {
        controls = await reader.decodeFromVideoDevice(undefined, videoRef.current, (result) => {
          if (!active || !result) return;
          active = false;
          controls?.stop();
          onDetected(result.getText());
        });
      } catch (e) {
        if (active) setError(e?.message || "Could not access the camera. Check browser permissions and use HTTPS.");
      }
    })();
    return () => { active = false; controls?.stop(); };
  }, [onDetected]);
  return <div className="panel panel-body" role="dialog" aria-label="Scan store QR code">
    <div className="row" style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}><h3><Camera size={17}/> Scan a store QR</h3><button className="button secondary small" onClick={onClose}><X size={14}/> Close</button></div>
    <video ref={videoRef} muted playsInline style={{ width: "100%", maxHeight: 360, objectFit: "cover", borderRadius: 14, background: "#111" }} />
    <p className="muted">Point your rear camera at the QR code. Camera access requires permission and a secure HTTPS connection (or localhost).</p>
    {error && <p className="error">{error}</p>}
  </div>;
}
