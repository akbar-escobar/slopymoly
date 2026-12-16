import { useCallback, useEffect, useMemo, useState } from "react";
import {
  deleteBusiness, getBusinessForOwner, getOwnerBusinesses,
  getPublicBusinesses, saveBusiness,
} from "../services/businessService";

const emptyForm = {
  name: "", phone: "", address: "", tags: "", description: "",
  latitude: "", longitude: "", isPublished: true,
};

function toForm(store) {
  return {
    name: store.name || "",
    phone: store.phone || "",
    address: store.address || "",
    tags: (store.tags || []).join(", "),
    description: store.description || "",
    latitude: store.latitude ?? "",
    longitude: store.longitude ?? "",
    isPublished: Boolean(store.is_published),
  };
}

export function useBusinesses(user, showToast) {
  const [businesses, setBusinesses] = useState([]);
  const [stores, setStores] = useState([]);
  const [selectedBusiness, setSelectedBusiness] = useState(null);
  const [editorOpen, setEditorOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(emptyForm);
  const [storeError, setStoreError] = useState("");
  const [loadingStores, setLoadingStores] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [searchQuery, setSearchQuery] = useState("");

  const loadPublic = useCallback(async () => {
    try {
      setBusinesses(await getPublicBusinesses());
    } catch (error) {
      console.error(error);
      showToast(`Could not load UMKM data: ${error.message}`);
    }
  }, [showToast]);

  const loadStores = useCallback(async () => {
    if (!user) return;
    setLoadingStores(true);
    try {
      setStores(await getOwnerBusinesses(user.id));
    } catch (error) {
      showToast(error.message);
    } finally {
      setLoadingStores(false);
    }
  }, [user, showToast]);

  useEffect(() => { loadPublic(); }, [loadPublic]);
  useEffect(() => { if (user) loadStores(); else setStores([]); }, [user, loadStores]);

  const filteredBusinesses = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    if (!query) return businesses;
    return businesses.filter((business) =>
      (business.name || "").toLowerCase().includes(query) ||
      (business.address || "").toLowerCase().includes(query) ||
      (business.tags || []).some((tag) => tag.toLowerCase().includes(query))
    );
  }, [businesses, searchQuery]);

  const openNewStore = useCallback(() => {
    setEditingId(null);
    setForm(emptyForm);
    setStoreError("");
    setEditorOpen(true);
  }, []);

  const editStore = useCallback(async (id) => {
    try {
      const store = await getBusinessForOwner(id, user.id);
      setEditingId(id);
      setForm(toForm(store));
      setStoreError("");
      setEditorOpen(true);
    } catch (error) {
      showToast(error.message);
    }
  }, [user, showToast]);

  const updateForm = useCallback((field, value) => {
    setForm((current) => ({ ...current, [field]: value }));
  }, []);

  const submitStore = useCallback(async () => {
    setStoreError("");
    if (!form.name.trim() || !form.address.trim()) {
      setStoreError("Business name and address are required.");
      return false;
    }
    if (form.latitude === "" || form.longitude === "" ||
      !Number.isFinite(Number(form.latitude)) ||
      !Number.isFinite(Number(form.longitude))) {
      setStoreError("Find your address coordinates before saving.");
      return false;
    }
    try {
      await saveBusiness({ id: editingId, userId: user.id, values: form });
      setEditorOpen(false);
      await loadStores();
      await loadPublic();
      showToast("Business information saved.");
      return true;
    } catch (error) {
      setStoreError(error.message);
      return false;
    }
  }, [form, editingId, user, loadStores, loadPublic, showToast]);

  const confirmDelete = useCallback(async () => {
    if (!deleteTarget || !user) return;
    try {
      await deleteBusiness(deleteTarget, user.id);
      setDeleteTarget(null);
      await loadStores();
      await loadPublic();
      showToast("Business deleted.");
    } catch (error) {
      showToast(error.message);
    }
  }, [deleteTarget, user, loadStores, loadPublic, showToast]);

  return {
    businesses, filteredBusinesses, stores, selectedBusiness, setSelectedBusiness,
    searchQuery, setSearchQuery, loadPublic, loadStores, loadingStores,
    editorOpen, setEditorOpen, editingId, form, updateForm, openNewStore,
    editStore, submitStore, storeError, deleteTarget, setDeleteTarget, confirmDelete,
  };
}