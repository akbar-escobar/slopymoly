import { CONFIG, MAP_READY } from "../config/config";

export async function geocodeAddress(address) {
  if (!MAP_READY) throw new Error("Mapbox token is not configured.");
  const url = "https://api.mapbox.com/search/geocode/v6/forward?q=" +
    encodeURIComponent(address) +
    "&country=ID&limit=1&access_token=" + encodeURIComponent(CONFIG.MAPBOX_TOKEN);
  const response = await fetch(url);
  const data = await response.json();
  if (!response.ok) throw new Error(data.message || "Address search failed.");
  if (!data.features?.length) throw new Error("Address not found. Try a more complete address.");
  const feature = data.features[0];
  const [longitude, latitude] = feature.geometry.coordinates;
  return {
    longitude, latitude,
    address: feature.properties?.full_address || feature.properties?.name || address,
  };
}

export async function reverseGeocode(longitude, latitude) {
  if (!MAP_READY) return null;
  const url = `https://api.mapbox.com/search/geocode/v6/reverse?longitude=${longitude}&latitude=${latitude}&access_token=${CONFIG.MAPBOX_TOKEN}`;
  const response = await fetch(url);
  const data = await response.json();
  if (!response.ok) throw new Error(data.message || "Reverse geocoding failed.");
  return data.features?.[0]?.properties?.full_address || null;
}

export async function getDrivingRoute(origin, destination) {
  if (!MAP_READY) throw new Error("Mapbox is not configured.");
  const start = `${origin.longitude},${origin.latitude}`;
  const end = `${destination.longitude},${destination.latitude}`;
  const url = `https://api.mapbox.com/directions/v5/mapbox/driving/${start};${end}?geometries=geojson&overview=full&steps=true&language=en&access_token=${CONFIG.MAPBOX_TOKEN}`;
  const response = await fetch(url);
  const data = await response.json();
  if (!response.ok || data.code !== "Ok" || !data.routes?.length) {
    throw new Error(data.message || data.code || "No route found.");
  }
  return data.routes[0];
}