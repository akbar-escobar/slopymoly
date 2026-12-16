const STORAGE_KEY = "lokal-demo-state-v1";
const now = () => new Date().toISOString();
const defaultDesign = {
  type: "emoji", emojis: ["☕", "✨"], layout: "cluster", stamp: "LOCAL FAVORITE",
  showBusinessName: true, bgMode: "preset", bgPreset: "mint", bgColor1: "#d9f6e5",
  bgColor2: "#b8d9c8", bgAngle: 135, bgOpacity: 0.82, bgPattern: "none",
  badgeSilhouette: "classic", foilSheen: true, title: "Local Signature",
  description: "A little reward for supporting local.",
};
const seed = {
  businesses: [
    { id: "store-kopi", owner_id: "demo-seller", name: "Kopi Ruang", phone: "081234567890", address: "Jl. Pagar Alam, Bandar Lampung", tags: ["coffee","cafe","local"], description: "A cozy neighborhood coffee spot serving Indonesian coffee and freshly baked treats.", latitude: -5.3978, longitude: 105.2664, is_published: true, created_at: now() },
    { id: "store-roti", owner_id: "demo-seller", name: "Roti Rumah", phone: "081298765432", address: "Jl. ZA Pagar Alam, Bandar Lampung", tags: ["bakery","bread","food"], description: "Freshly baked bread, pastries, and homemade comfort food.", latitude: -5.3828, longitude: 105.2581, is_published: true, created_at: now() },
    { id: "store-tanaman", owner_id: "demo-other", name: "Daun Studio", phone: "081355501234", address: "Jl. Wolter Monginsidi, Bandar Lampung", tags: ["plants","handmade","shop"], description: "Indoor plants, handmade pots, and green gifts for every space.", latitude: -5.4281, longitude: 105.2625, is_published: true, created_at: now() },
    { id: "store-makan", owner_id: "demo-other", name: "Warung Sore", phone: "081377701234", address: "Jl. Diponegoro, Bandar Lampung", tags: ["food","indonesian","restaurant"], description: "Everyday Indonesian favorites made with familiar, comforting flavors.", latitude: -5.4295, longitude: 105.2507, is_published: true, created_at: now() },
  ],
  badges: [
    { id: "badge-kopi", business_id: "store-kopi", title: "Coffee Explorer", description: "Your first stop at a local coffee favorite.", rarity: "rare", is_active: true, updated_at: now(), design: { ...defaultDesign, title: "Coffee Explorer", emojis: ["☕","🫘","✨"], bgPreset: "sunset" } },
    { id: "badge-roti", business_id: "store-roti", title: "Freshly Baked", description: "A warm reward from the neighborhood bakery.", rarity: "uncommon", is_active: true, updated_at: now(), design: { ...defaultDesign, title: "Freshly Baked", emojis: ["🥐","🍞"], bgPreset: "peach" } },
    { id: "badge-daun", business_id: "store-tanaman", title: "Green Thumb", description: "A little more green in your local journey.", rarity: "epic", is_active: true, updated_at: now(), design: { ...defaultDesign, title: "Green Thumb", emojis: ["🪴","🌿","🍃"], bgPreset: "mint" } },
  ],
  collections: [
    { id: "collection-seed", badge_id: "badge-kopi", business_id: "store-kopi", collected_at: now(), design_snapshot: { title: "Coffee Explorer", rarity: "rare", business_name: "Kopi Ruang", design: { ...defaultDesign, title: "Coffee Explorer", emojis: ["☕","🫘","✨"], bgPreset: "sunset" } } },
  ],
  profiles: { "demo-customer": { display_name: "Local Explorer" } },
  exp: { "demo-customer": 180 },
  checkins: [],
  tokens: {},
};
function clone(value) { return JSON.parse(JSON.stringify(value)); }
function read() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) return { ...clone(seed), ...JSON.parse(raw) };
  } catch { /* use the seed if browser storage is unavailable */ }
  return clone(seed);
}
let state = read();
function persist() { try { localStorage.setItem(STORAGE_KEY, JSON.stringify(state)); } catch { /* demo still works in memory */ } }
function businessView(b) {
  return { ...b, is_published: Boolean(b.is_published), tags: Array.isArray(b.tags) ? b.tags : [] };
}
export function resetDemoData() { state = clone(seed); persist(); }
export async function getPublicBusinesses() {
  return state.businesses.filter(b => b.is_published && Number.isFinite(Number(b.latitude)) && Number.isFinite(Number(b.longitude))).map(businessView);
}
export async function getOwnerBusinesses(userId) {
  return state.businesses.filter(b => b.owner_id === userId).sort((a,b) => new Date(b.created_at)-new Date(a.created_at)).map(businessView);
}
export async function getBusinessById(id) {
  const b = state.businesses.find(x => String(x.id) === String(id) && x.is_published);
  return b ? businessView(b) : null;
}
export async function getBusinessForOwner(id, userId) {
  const b = state.businesses.find(x => String(x.id) === String(id) && x.owner_id === userId);
  if (!b) throw new Error("Business not found.");
  return businessView(b);
}
export async function saveBusiness({ id, userId, values }) {
  const record = {
    owner_id: userId, name: values.name.trim(), phone: values.phone.trim(),
    address: values.address.trim(), tags: values.tags.split(",").map(x=>x.trim()).filter(Boolean),
    description: values.description.trim(), latitude: Number(values.latitude), longitude: Number(values.longitude),
    is_published: Boolean(values.isPublished), updated_at: now(),
  };
  if (id) {
    const index = state.businesses.findIndex(x => String(x.id) === String(id) && x.owner_id === userId);
    if (index < 0) throw new Error("Business not found.");
    state.businesses[index] = { ...state.businesses[index], ...record };
  } else {
    state.businesses.unshift({ id: `store-${Date.now()}`, ...record, created_at: now() });
  }
  persist();
}
export async function deleteBusiness(id, userId) {
  state.businesses = state.businesses.filter(x => !(String(x.id) === String(id) && x.owner_id === userId));
  state.badges = state.badges.filter(x => String(x.business_id) !== String(id));
  persist();
}
function badgeView(b) {
  const store = state.businesses.find(x => String(x.id) === String(b.business_id));
  return { ...b, lokal_badge_versions: [{ version: b.version || 1, design: b.design || {} }], umkm: store ? { id: store.id, name: store.name, address: store.address, latitude: store.latitude, longitude: store.longitude, tags: store.tags } : null };
}
export async function getBadgeCatalog() { return state.badges.filter(b=>b.is_active).map(badgeView); }
export async function getSellerBadge(businessId) {
  const b = state.badges.find(x => String(x.business_id) === String(businessId));
  return b ? { ...b, design: b.design || {} } : null;
}
export async function saveBadgeDraft({ businessId, badgeId, title, description, rarity, design, publish = false }) {
  let badge = state.badges.find(x => String(x.id) === String(badgeId));
  if (badge && badge.is_active && !publish) badge = null;
  if (!badge) {
    badge = { id: `badge-${Date.now()}`, business_id: businessId };
    state.badges.push(badge);
  }
  Object.assign(badge, { title, description, rarity, design: clone(design), version: (badge.version || 0) + 1, updated_at: now() });
  if (publish) state.badges.forEach(x => { if (String(x.business_id) === String(businessId)) x.is_active = x.id === badge.id; });
  persist();
  return badge.id;
}
export async function getMyProfile(userId) {
  const collections = state.collections.filter(x => x.consumer_id === userId || (!x.consumer_id && userId === "demo-customer"));
  return {
    profile: state.profiles[userId] || { display_name: "Local Explorer" },
    exp: state.exp[userId] || 0,
    collections: collections.map(c => ({ ...c, badge_id: c.badge_id, lokal_badges: state.badges.find(b=>b.id===c.badge_id), umkm: state.businesses.find(b=>b.id===c.business_id) })),
    purchases: state.checkins.filter(x=>x.user_id===userId).map(x=>({ id:x.id, business_id:x.business_id, verified_at:x.created_at, status:"verified" })),
  };
}
export async function createBusinessSession(businessId) {
  const store = state.businesses.find(x=>String(x.id)===String(businessId));
  if (!store) throw new Error("Business not found.");
  const token = `LOKAL-DEMO-${Math.random().toString(36).slice(2,10).toUpperCase()}`;
  const expires_at = new Date(Date.now()+60*60*1000).toISOString();
  state.tokens[token] = { business_id: businessId, expires_at };
  persist();
  return { token, expires_at };
}
export async function redeemBusinessSession(token) {
  const session = state.tokens[token];
  if (!session) throw new Error("Demo QR token is invalid. Generate a fresh store QR.");
  if (new Date(session.expires_at).getTime() < Date.now()) throw new Error("This demo QR has expired. Generate a new one.");
  const userId = localStorage.getItem("lokal-demo-user-id") || "demo-customer";
  const store = state.businesses.find(x=>String(x.id)===String(session.business_id));
  const badge = state.badges.find(x=>String(x.business_id)===String(session.business_id) && x.is_active);
  const prior = state.checkins.find(x=>x.user_id===userId && x.token===token);
  if (prior) return { already_checked_in:true, badge_collected:false, visit_exp:0, badge_exp:0, business_name:store?.name };
  state.checkins.push({ id:`checkin-${Date.now()}`, user_id:userId, business_id:session.business_id, token, created_at:now() });
  let badge_collected = false;
  if (badge && !state.collections.some(x=>x.user_id===userId && x.badge_id===badge.id)) {
    state.collections.push({ id:`collection-${Date.now()}`, user_id:userId, badge_id:badge.id, business_id:store.id, collected_at:now(), design_snapshot:{ title:badge.title, rarity:badge.rarity, business_name:store.name, design:clone(badge.design) } });
    badge_collected = true;
  }
  const visit_exp = 25, badge_exp = badge_collected ? 100 : 0;
  state.exp[userId] = (state.exp[userId] || 0) + visit_exp + badge_exp;
  persist();
  return { badge_collected, already_checked_in:false, visit_exp, badge_exp, badge_title:badge?.title, business_name:store?.name, rarity:badge?.rarity, design:badge?.design };
}
export async function createPurchaseQR(businessId) { return createBusinessSession(businessId); }
export async function redeemPurchaseQR(token) { return redeemBusinessSession(token); }
export async function updateMyProfile(userId, values) { state.profiles[userId] = { ...(state.profiles[userId]||{}), ...values }; persist(); }
