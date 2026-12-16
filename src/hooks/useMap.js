import { useCallback, useEffect, useRef, useState } from "react";
import mapboxgl from "mapbox-gl";
import { CONFIG, MAP_READY } from "../config/config";
import { getDrivingRoute } from "../services/mapboxService";

export function useMap(businesses, selectedBusiness, origin, showToast) {
  const containerRef = useRef(null);
  const mapRef = useRef(null);
  const markersRef = useRef([]);
  const [mapReady, setMapReady] = useState(false);
  const [mapError, setMapError] = useState("");
  const [routeInfo, setRouteInfo] = useState("");
  const [routeLoading, setRouteLoading] = useState(false);

  useEffect(() => {
    if (!containerRef.current) return undefined;
    if (!MAP_READY) {
      setMapError("Add your Mapbox public token to .env to activate the map.");
      return undefined;
    }

    mapboxgl.accessToken = CONFIG.MAPBOX_TOKEN;
    const map = new mapboxgl.Map({
      container: containerRef.current,
      style: "mapbox://styles/mapbox/standard",
      center: [105.263, -5.413],
      zoom: 12.8,
      pitch: 55,
      bearing: -15,
      antialias: true,
    });
    mapRef.current = map;
    map.on("load", () => {
      try {
        map.setConfigProperty("basemap", "lightPreset", "day");
        map.setConfigProperty("basemap", "show3dObjects", true);
      } catch { /* Style may not expose optional configuration. */ }
      setMapReady(true);
    });
    map.on("error", (event) => {
      if (event?.error?.message) console.error("Mapbox:", event.error.message);
    });

    return () => {
      markersRef.current.forEach((marker) => marker.remove());
      markersRef.current = [];
      map.remove();
      mapRef.current = null;
      setMapReady(false);
    };
  }, []);

  useEffect(() => {
    const map = mapRef.current;
    if (!map || !mapReady) return;
    markersRef.current.forEach((marker) => marker.remove());
    markersRef.current = [];

    businesses.forEach((business) => {
      const element = document.createElement("button");
      element.type = "button";
      element.className = "marker";
      element.setAttribute("aria-label", `Select ${business.name}`);
      element.innerHTML = "<span>⌂</span>";
      if (selectedBusiness?.id === business.id) element.classList.add("visited");
      element.addEventListener("click", () => {
        window.dispatchEvent(new CustomEvent("lokal:select-business", { detail: business }));
      });
      const marker = new mapboxgl.Marker({ element, anchor: "bottom" })
        .setLngLat([Number(business.longitude), Number(business.latitude)])
        .addTo(map);
      markersRef.current.push(marker);
    });
  }, [businesses, mapReady, selectedBusiness]);

  const flyTo = useCallback((longitude, latitude, zoom = 15) => {
    mapRef.current?.flyTo({ center: [longitude, latitude], zoom, pitch: 60, duration: 800 });
  }, []);

  const focusMatches = useCallback((matches) => {
    const map = mapRef.current;
    if (!map || !matches.length) return;
    if (matches.length === 1) {
      flyTo(Number(matches[0].longitude), Number(matches[0].latitude), 15.5);
      return;
    }
    const bounds = new mapboxgl.LngLatBounds();
    matches.forEach((business) => bounds.extend([
      Number(business.longitude), Number(business.latitude),
    ]));
    map.fitBounds(bounds, { padding: 90, maxZoom: 14 });
  }, [flyTo]);

  const focusOrigin = useCallback((location) => {
    if (location) flyTo(location.longitude, location.latitude, 15);
  }, [flyTo]);

  const showDirections = useCallback(async (business) => {
    if (!business) {
      showToast("Select a business first.");
      return;
    }
    if (!origin) {
      showToast("Set your starting location first.");
      return;
    }
    const map = mapRef.current;
    if (!map || !MAP_READY) {
      showToast("Mapbox is not configured.");
      return;
    }
    setRouteLoading(true);
    setRouteInfo("Calculating route...");
    try {
      const route = await getDrivingRoute(origin, business);
      const feature = { type: "Feature", properties: {}, geometry: route.geometry };
      if (map.getSource("lokal-route")) {
        map.getSource("lokal-route").setData(feature);
      } else {
        map.addSource("lokal-route", { type: "geojson", data: feature });
        map.addLayer({
          id: "lokal-route-line",
          type: "line",
          source: "lokal-route",
          layout: { "line-cap": "round", "line-join": "round" },
          paint: { "line-color": "#c6f36b", "line-width": 5, "line-opacity": 0.9 },
        });
      }
      const bounds = new mapboxgl.LngLatBounds();
      bounds.extend([origin.longitude, origin.latitude]);
      bounds.extend([Number(business.longitude), Number(business.latitude)]);
      map.fitBounds(bounds, { padding: 100, duration: 900 });
      const distance = (route.distance / 1000).toFixed(1);
      const minutes = Math.round(route.duration / 60);
      setRouteInfo(`${distance} km · approximately ${minutes} min driving`);
      showToast("Route calculated.");
    } catch (error) {
      setRouteInfo(error.message);
      showToast("Could not calculate route.");
    } finally {
      setRouteLoading(false);
    }
  }, [origin, showToast]);

  const resize = useCallback(() => mapRef.current?.resize(), []);
  const zoomIn = useCallback(() => { const map = mapRef.current; if (map) map.zoomTo(map.getZoom() + 1, { duration: 220 }); }, []);
  const zoomOut = useCallback(() => { const map = mapRef.current; if (map) map.zoomTo(map.getZoom() - 1, { duration: 220 }); }, []);

  return {
    containerRef, mapReady, mapError, routeInfo, routeLoading,
    flyTo, focusMatches, focusOrigin, showDirections, resize, zoomIn, zoomOut,
  };
}