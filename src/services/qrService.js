import QRCode from "qrcode";

export async function createBusinessQR(id) {
  const url = new URL(window.location.href);
  url.hash = `business=${encodeURIComponent(id)}`;
  return QRCode.toDataURL(url.toString(), {
    width: 380,
    margin: 2,
    color: { dark: "#101713", light: "#ffffff" },
    errorCorrectionLevel: "H",
  });
}

export function downloadDataURL(dataURL, filename = "lokal-business-qr.png") {
  if (!dataURL) throw new Error("Generate a QR code first.");
  const link = document.createElement("a");
  link.href = dataURL;
  link.download = filename;
  link.click();
}