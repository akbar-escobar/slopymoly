import { useCallback, useState } from "react";
import QRCode from "qrcode";
import { createBusinessSession } from "../services/gamificationService";
import { downloadDataURL } from "../services/qrService";

export function useQR(showToast) {
  const [selectedStoreId, setSelectedStoreId] = useState("");
  const [qrData, setQrData] = useState("");
  const [qrLabel, setQrLabel] = useState("Select a business to display its shared hourly QR.");
  const [qrLoading, setQrLoading] = useState(false);
  const [expiresAt, setExpiresAt] = useState(null);
  const generateQR = useCallback(async (id, stores = []) => {
    const storeId = id ?? selectedStoreId;
    if (id !== undefined) setSelectedStoreId(id);
    const store = stores.find((item) => String(item.id) === String(storeId));
    if (!store) { setQrData(""); setQrLabel("Select a valid business."); return; }
    setQrLoading(true);
    try {
      const issued = await createBusinessSession(storeId);
      const url = new URL(window.location.href);
      url.hash = `scan=${encodeURIComponent(issued.token)}`;
      const image = await QRCode.toDataURL(url.toString(), { width: 560, margin: 2, errorCorrectionLevel: "H" });
      setQrData(image); setExpiresAt(issued.expires_at);
      setQrLabel(`Shared check-in QR · ${store.name} · refreshes every hour`);
    } catch (error) {
      showToast(error.message || "Could not create the shared QR. Apply the new SQL migration and deploy its Edge Functions.");
      setQrData(""); setExpiresAt(null);
    } finally { setQrLoading(false); }
  }, [selectedStoreId, showToast]);
  const downloadQR = useCallback(() => {
    try { downloadDataURL(qrData, "lokal-shared-store-qr.png"); showToast("Store QR downloaded."); }
    catch (error) { showToast(error.message); }
  }, [qrData, showToast]);
  return { selectedStoreId, setSelectedStoreId, qrData, qrLabel, qrLoading, expiresAt, generateQR, downloadQR };
}
