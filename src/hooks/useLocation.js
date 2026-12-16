import { useCallback, useState } from "react";
import { geocodeAddress, reverseGeocode } from "../services/mapboxService";
import { getCurrentPosition, getSavedLocation, saveLocation } from "../services/locationService";

export function useLocation(showToast) {
  const [origin, setOrigin] = useState(() => getSavedLocation());
  const [addressInput, setAddressInput] = useState(() => getSavedLocation()?.address || "");
  const [locationStatus, setLocationStatus] = useState(() =>
    getSavedLocation()?.address ? `Saved: ${getSavedLocation().address}` : "No starting location saved yet."
  );
  const [geoLoading, setGeoLoading] = useState(false);

  const saveAddress = useCallback(async () => {
    if (!addressInput.trim()) {
      showToast("Enter your address first.");
      return null;
    }
    setGeoLoading(true);
    setLocationStatus("Searching address...");
    try {
      const result = await geocodeAddress(addressInput.trim());
      setOrigin(result);
      setAddressInput(result.address);
      saveLocation(result);
      setLocationStatus(`Saved: ${result.address}`);
      showToast("Your starting location has been saved.");
      return result;
    } catch (error) {
      setLocationStatus(error.message);
      return null;
    } finally {
      setGeoLoading(false);
    }
  }, [addressInput, showToast]);

  const useGPS = useCallback(async () => {
    setGeoLoading(true);
    try {
      const location = await getCurrentPosition();
      setOrigin(location);
      saveLocation(location);
      setLocationStatus("Using your current GPS location.");
      try {
        const address = await reverseGeocode(location.longitude, location.latitude);
        if (address) {
          const updated = { ...location, address };
          setOrigin(updated);
          saveLocation(updated);
          setAddressInput(address);
          setLocationStatus(`Using: ${address}`);
        }
      } catch { /* Coordinates remain usable without reverse geocoding. */ }
      showToast("Location saved.");
      return location;
    } catch (error) {
      showToast(error.message);
      return null;
    } finally {
      setGeoLoading(false);
    }
  }, [showToast]);

  return {
    origin, addressInput, setAddressInput, locationStatus, geoLoading,
    saveAddress, useGPS, setLocationStatus,
  };
}