const STORAGE_KEY = "lokal-origin";

export function getSavedLocation() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || "null");
    if (saved && Number.isFinite(Number(saved.longitude)) &&
      Number.isFinite(Number(saved.latitude))) return saved;
  } catch { /* Ignore invalid local storage data. */ }
  return null;
}

export function saveLocation(location) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(location));
}

export function getCurrentPosition() {
  return new Promise((resolve, reject) => {
    if (!navigator.geolocation) {
      reject(new Error("Geolocation is unavailable."));
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (position) => resolve({
        longitude: position.coords.longitude,
        latitude: position.coords.latitude,
        address: "My current location",
      }),
      () => reject(new Error("Could not get your location. Check browser permissions.")),
      { enableHighAccuracy: true, timeout: 15000 }
    );
  });
}