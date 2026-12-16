import { React, useCallback, useEffect, useMemo, useState } from "react";
import LOKALUI from "./ui/LOKALUI";
import { geocodeAddress } from "./services/mapboxService";
import { useToast } from "./hooks/useToast";
import { useAuth } from "./hooks/useAuth";
import { useBusinesses } from "./hooks/useBusinesses";
import { useLocation } from "./hooks/useLocation";
import { useMap } from "./hooks/useMap";
import { useQR } from "./hooks/useQR";

const CUSTOMER_PAGE = "mapPage";

export default function App() {
  const { message: toastMessage, showToast, clearToast } = useToast();
  const auth = useAuth(showToast);
  const business = useBusinesses(auth.user, showToast);
  const location = useLocation(showToast);
  const map = useMap(
    business.filteredBusinesses,
    business.selectedBusiness,
    location.origin,
    showToast
  );
  const qr = useQR(showToast);

  const [page, setPage] = useState(CUSTOMER_PAGE);
  const [mode, setMode] = useState("customer");
  const [authPortal, setAuthPortal] = useState("consumer");
  const [geoStatus, setGeoStatus] = useState("Coordinates not set.");

  const navigate = useCallback((nextPage) => {
    setPage(nextPage);
    if (nextPage === "mapPage") window.setTimeout(map.resize, 100);
  }, [map.resize]);

  const goCustomer = useCallback(() => {
    window.history.pushState(null, "", window.location.pathname);
    setMode("customer");
    navigate(CUSTOMER_PAGE);
    business.setSelectedBusiness(null);
  }, [navigate, business.setSelectedBusiness]);

  const goAdmin = useCallback(() => {
    setAuthPortal("seller");
    window.history.pushState(null, "", `${window.location.pathname}#admin`);
    setMode("admin");
    navigate(auth.user ? "adminDashboard" : "adminLogin");
  }, [navigate, auth.user]);

  useEffect(() => {
    if (window.location.hash.startsWith("#verify=") || window.location.hash.startsWith("#scan=")) {
      setMode("customer");
      navigate("collectionPage");
    }
  }, [auth.user, navigate]);

  useEffect(() => {
    if (mode === "admin" && auth.user && page === "adminLogin") navigate("adminDashboard");
    if (mode === "admin" && !auth.user && page !== "adminLogin") navigate("adminLogin");
  }, [auth.user, mode, page, navigate]);

  useEffect(() => {
    const onPopState = () => {
      if (window.location.hash === "#admin") {
        setAuthPortal("seller");
        setMode("admin");
        navigate(auth.user ? "adminDashboard" : "adminLogin");
      } else if (window.location.hash.startsWith("#scan=") || window.location.hash.startsWith("#verify=")) {
        setMode("customer");
        navigate("collectionPage");
      } else {
        setMode("customer");
        navigate(CUSTOMER_PAGE);
      }
    };
    window.addEventListener("popstate", onPopState);
    return () => window.removeEventListener("popstate", onPopState);
  }, [auth.user, navigate]);

  const selectBusiness = useCallback((item) => {
    business.setSelectedBusiness(item);
    business.setSearchQuery(item.name);
    map.flyTo(Number(item.longitude), Number(item.latitude), 15.5);
  }, [business.setSelectedBusiness, business.setSearchQuery, map.flyTo]);

  const closeBusiness = useCallback(() => {
    business.setSelectedBusiness(null);
    business.setSearchQuery("");
  }, [business.setSelectedBusiness, business.setSearchQuery]);

  const search = useCallback((query) => {
    business.setSearchQuery(query);
  }, [business.setSearchQuery]);

  const useGPS = useCallback(async () => {
    const result = await location.useGPS();
    if (result) map.focusOrigin(result);
  }, [location.useGPS, map.focusOrigin]);

  const saveAddress = useCallback(async () => {
    const result = await location.saveAddress();
    if (result) map.focusOrigin(result);
  }, [location.saveAddress, map.focusOrigin]);

  const showDirections = useCallback(() => {
    if (!business.selectedBusiness) {
      showToast("Select a business first.");
      return;
    }
    if (!location.origin) {
      navigate("locationPage");
      showToast("Set your starting location first.");
      return;
    }
    map.showDirections(business.selectedBusiness);
  }, [business.selectedBusiness, location.origin, map.showDirections, navigate, showToast]);

  const newStore = useCallback(() => {
    business.openNewStore();
  }, [business.openNewStore]);

  const geocodeStoreAddress = useCallback(async () => {
    if (!business.form.address.trim()) {
      showToast("Enter the store address first.");
      return;
    }
    setGeoStatus("Finding coordinates...");
    try {
      const result = await geocodeAddress(business.form.address.trim());
      business.updateForm("latitude", String(result.latitude));
      business.updateForm("longitude", String(result.longitude));
      setGeoStatus(`Coordinates found: ${result.latitude.toFixed(6)}, ${result.longitude.toFixed(6)}`);
      showToast("Store coordinates found.");
    } catch (error) {
      setGeoStatus(error.message);
    }
  }, [business.form.address, business.updateForm, showToast]);

  const selectQRStore = useCallback((id) => {
    qr.setSelectedStoreId(String(id));
    navigate("adminQR");
    qr.generateQR(String(id), business.stores);
  }, [qr.setSelectedStoreId, qr.generateQR, business.stores, navigate]);

  const setQRStore = useCallback((id) => {
    qr.setSelectedStoreId(id);
    if (id) qr.generateQR(id, business.stores);
    else qr.generateQR("", business.stores);
  }, [qr.setSelectedStoreId, qr.generateQR, business.stores]);

  const goConsumerLogin = useCallback(() => {
    setAuthPortal("consumer");
    setMode("customer");
    navigate("consumerLogin");
  }, [navigate]);

  const login = useCallback(async (email, password, intent = authPortal) => {
    const success = await auth.login(email, password, intent);
    if (success) {
      if (intent === "seller") {
        setMode("admin");
        window.history.replaceState(null, "", `${window.location.pathname}#admin`);
        navigate("adminDashboard");
      } else {
        setMode("customer");
        if (!window.location.hash.startsWith("#scan=")) window.history.replaceState(null, "", window.location.pathname);
        navigate("collectionPage");
      }
    }
  }, [auth.login, authPortal, navigate]);

  const logout = useCallback(async () => {
    try {
      await auth.logout();
      goCustomer();
    } catch (error) {
      showToast(error.message);
    }
  }, [auth.logout, goCustomer, showToast]);

  const askDelete = useCallback((id) => business.setDeleteTarget(id), [business.setDeleteTarget]);
  const closeDelete = useCallback(() => business.setDeleteTarget(null), [business.setDeleteTarget]);

  useEffect(() => {
    if (business.stores.length && qr.selectedStoreId) {
      const exists = business.stores.some((store) => String(store.id) === String(qr.selectedStoreId));
      if (exists && !qr.qrData && !qr.qrLoading) qr.generateQR(qr.selectedStoreId, business.stores);
    }
  }, [business.stores, qr.selectedStoreId, qr.qrData, qr.qrLoading, qr.generateQR]);

  useEffect(() => {
    const handleDeepLink = async () => {
      if (!window.location.hash.startsWith("#business=")) return;
      const id = decodeURIComponent(window.location.hash.slice("#business=".length));
      await business.loadPublic();
      const found = business.businesses.find((item) => String(item.id) === id);
      // loadPublic state updates asynchronously; fetch the public list again for reliable lookup.
      const { getBusinessById } = await import("./services/businessService");
      const deepLinked = found || await getBusinessById(id);
      window.history.replaceState(null, "", window.location.pathname);
      if (deepLinked) {
        setMode("customer");
        navigate("mapPage");
        selectBusiness(deepLinked);
      } else {
        showToast("This business could not be found or is not published.");
      }
    };
    handleDeepLink();
  // Run once for the initial URL only.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const state = useMemo(() => ({
    page, mode, user: auth.user, authPortal,
    businesses: business.filteredBusinesses,
    allBusinesses: business.businesses,
    selectedBusiness: business.selectedBusiness,
    searchQuery: business.searchQuery,
    origin: location.origin,
    addressInput: location.addressInput,
    locationStatus: location.locationStatus,
    geoLoading: location.geoLoading,
    authMode: auth.authMode,
    authError: auth.authError,
    authLoading: auth.authLoading,
    stores: business.stores,
    loadingStores: business.loadingStores,
    editorOpen: business.editorOpen,
    editingId: business.editingId,
    form: business.form,
    storeError: business.storeError,
    geoStatus,
    deleteOpen: Boolean(business.deleteTarget),
    qrStoreId: qr.selectedStoreId,
    qrData: qr.qrData,
    qrLabel: qr.qrLabel,
    qrExpiresAt: qr.expiresAt,
    qrLoading: qr.qrLoading,
    routeInfo: map.routeInfo,
    toastMessage,
  }), [
    page, mode, authPortal, auth.user, auth.authMode, auth.authError, auth.authLoading,
    business.businesses, business.selectedBusiness, business.searchQuery,
    business.stores, business.loadingStores, business.editorOpen, business.editingId,
    business.form, business.storeError, business.deleteTarget,
    location.origin, location.addressInput, location.locationStatus, location.geoLoading,
    geoStatus, qr.selectedStoreId, qr.qrData, qr.qrLabel, qr.qrLoading, qr.expiresAt,
    map.routeInfo, toastMessage,
  ]);

  const actions = {
    navigate, goAdmin, goCustomer, goConsumerLogin, logout, login: (email, password, intent) => login(email, password, intent),
    switchAuthPortal: () => { const next = authPortal === "seller" ? "consumer" : "seller"; setAuthPortal(next); setMode(next === "seller" ? "admin" : "customer"); navigate(next === "seller" ? "adminLogin" : "consumerLogin"); },
    toggleAuthMode: auth.toggleAuthMode,
    selectBusiness, openBusiness: (item) => { navigate("mapPage"); selectBusiness(item); }, closeBusiness, search,
    setAddressInput: location.setAddressInput, saveAddress, useGPS, showDirections,
    newStore, loadStores: business.loadStores, editStore: business.editStore,
    updateForm: business.updateForm, closeEditor: () => business.setEditorOpen(false),
    submitStore: business.submitStore, geocodeStoreAddress,
    askDelete, closeDelete, confirmDelete: business.confirmDelete,
    selectQRStore, setQRStore,
    generateQR: () => qr.generateQR(undefined, business.stores),
    downloadQR: qr.downloadQR, clearToast,
  };

  return <LOKALUI state={state} actions={actions} map={map} />;
}
