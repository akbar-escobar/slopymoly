
import { useEffect, useState } from "react";
import {
  Plus,
  Trash2,
  Sparkles,
  Type,
  Smile,
  Layers,
  Palette,
  Grid,
  Award,
} from "lucide-react";
import { getSellerBadge, saveBadgeDraft } from "../services/gamificationService";

const RARITIES = ["common", "uncommon", "rare", "epic", "legendary", "limited"];

const RARITY_STYLES = {
  common: {
    stars: "★",
    rim: "linear-gradient(135deg, #cbd5e1 0%, #64748b 50%, #e2e8f0 100%)",
    glow: "rgba(100, 116, 139, 0.22)",
    bg: "linear-gradient(145deg, rgba(255,255,255,0.9), rgba(226,232,240,0.8))",
    ribbonBg: "#334155",
    ribbonText: "#f8fafc",
    accentText: "#334155",
  },
  uncommon: {
    stars: "★★",
    rim: "linear-gradient(135deg, #86efac 0%, #15803d 50%, #bbf7d0 100%)",
    glow: "rgba(22, 163, 74, 0.28)",
    bg: "linear-gradient(145deg, rgba(255,255,255,0.92), rgba(220,252,231,0.82))",
    ribbonBg: "#166534",
    ribbonText: "#f0fdf4",
    accentText: "#166534",
  },
  rare: {
    stars: "★★★",
    rim: "linear-gradient(135deg, #7dd3fc 0%, #0369a1 50%, #bae6fd 100%)",
    glow: "rgba(2, 132, 199, 0.3)",
    bg: "linear-gradient(145deg, rgba(255,255,255,0.92), rgba(224,242,254,0.82))",
    ribbonBg: "#075985",
    ribbonText: "#f0f9ff",
    accentText: "#075985",
  },
  epic: {
    stars: "★★★★",
    rim: "linear-gradient(135deg, #d8b4fe 0%, #7e22ce 50%, #f3e8ff 100%)",
    glow: "rgba(147, 51, 234, 0.32)",
    bg: "linear-gradient(145deg, rgba(255,255,255,0.92), rgba(243,232,255,0.84))",
    ribbonBg: "#6b21a8",
    ribbonText: "#faf5ff",
    accentText: "#6b21a8",
  },
  legendary: {
    stars: "★★★★★",
    rim: "linear-gradient(135deg, #fde68a 0%, #b45309 45%, #fef3c7 75%, #d97706 100%)",
    glow: "rgba(217, 119, 6, 0.38)",
    bg: "linear-gradient(145deg, rgba(255,251,235,0.95), rgba(254,243,199,0.85))",
    ribbonBg: "#92400e",
    ribbonText: "#fffbeb",
    accentText: "#92400e",
  },
  limited: {
    stars: "✦ LIMITED ✦",
    rim: "linear-gradient(135deg, #fda4af 0%, #be123c 35%, #fde047 68%, #9f1239 100%)",
    glow: "rgba(225, 29, 72, 0.36)",
    bg: "linear-gradient(145deg, rgba(255,241,242,0.94), rgba(255,228,230,0.84))",
    ribbonBg: "#9f1239",
    ribbonText: "#fff1f2",
    accentText: "#9f1239",
  },
};

const BG_PRESETS = [
  {
    id: "frost",
    label: "Frost Glass",
    gradient: "linear-gradient(145deg, rgba(255,255,255,0.92), rgba(241,245,249,0.78))",
    swatch: "#f1f5f9",
  },
  {
    id: "mint",
    label: "Mint Dew",
    gradient: "linear-gradient(145deg, rgba(236,253,245,0.92), rgba(167,243,208,0.75))",
    swatch: "#a7f3d0",
  },
  {
    id: "latte",
    label: "Warm Latte",
    gradient: "linear-gradient(145deg, rgba(254,243,199,0.92), rgba(253,230,138,0.72))",
    swatch: "#fde68a",
  },
  {
    id: "peach",
    label: "Sunset Peach",
    gradient: "linear-gradient(145deg, rgba(255,237,213,0.92), rgba(254,205,211,0.75))",
    swatch: "#fecdd3",
  },
  {
    id: "ocean",
    label: "Ocean Breeze",
    gradient: "linear-gradient(145deg, rgba(224,242,254,0.92), rgba(186,230,253,0.75))",
    swatch: "#bae6fd",
  },
  {
    id: "lavender",
    label: "Lavender Mist",
    gradient: "linear-gradient(145deg, rgba(243,232,255,0.92), rgba(221,214,254,0.75))",
    swatch: "#ddd6fe",
  },
  {
    id: "aurora",
    label: "Aurora Glow",
    gradient:
      "linear-gradient(135deg, rgba(220,252,231,0.9), rgba(224,242,254,0.85), rgba(243,232,255,0.88))",
    swatch: "#c7d2fe",
  },
  {
    id: "rose",
    label: "Sakura Bloom",
    gradient: "linear-gradient(145deg, rgba(255,228,230,0.92), rgba(251,207,232,0.75))",
    swatch: "#fbcfe8",
  },
];

const PATTERNS = [
  { id: "sunburst", label: "Sunburst" },
  { id: "dots", label: "Dots" },
  { id: "grid", label: "Grid" },
  { id: "stripes", label: "Foil Stripes" },
  { id: "none", label: "Clean" },
];

const BADGE_SILHOUETTES = [
  {
    id: "medallion",
    label: "Medallion",
    outerRadius: "50%",
    clipPath: "none",
    isRound: true,
  },
  {
    id: "shield",
    label: "Crest Shield",
    outerRadius: "24px",
    clipPath: "polygon(50% 0%, 96% 12%, 92% 66%, 50% 100%, 8% 66%, 4% 12%)",
    isRound: false,
  },
  {
    id: "hexagon",
    label: "Hex Emblem",
    outerRadius: "20px",
    clipPath: "polygon(50% 0%, 95% 25%, 95% 75%, 50% 100%, 5% 75%, 5% 25%)",
    isRound: false,
  },
  {
    id: "stamp",
    label: "Collector Stamp",
    outerRadius: "28px",
    clipPath: "none",
    isRound: false,
  },
];

const QUICK_EMOJIS = [
  "☕", "🍜", "🥐", "🍰", "🧋", "🔥",
  "⭐", "💎", "👑", "🏆", "🌿", "✨",
  "📍", "❤️", "🎉", "⚡", "🍃", "🥇",
];

const LAYOUTS = [
  { id: "cluster", label: "Cluster" },
  { id: "row", label: "Row" },
  { id: "orbit", label: "Orbit" },
];

const defaults = {
  title: "Local Signature",
  stamp: "VERIFIED SPOT",
  description: "Awarded for supporting a local business.",
  rarity: "rare",
  layout: "cluster",
  emojis: ["☕", "✨"],
  showBusinessName: true,
  bgMode: "preset",
  bgPreset: "mint",
  bgColor1: "#ffffff",
  bgColor2: "#bbf7d0",
  bgAngle: 145,
  bgOpacity: 0.85,
  bgPattern: "sunburst",
  badgeSilhouette: "medallion",
  foilSheen: true,
};

function hexToRgba(hex, alpha) {
  const clean = String(hex || "#ffffff").replace("#", "");
  const full =
    clean.length === 3
      ? clean
          .split("")
          .map((c) => c + c)
          .join("")
      : clean.padEnd(6, "0");
  const num = parseInt(full, 16);
  const r = (num >> 16) & 255;
  const g = (num >> 8) & 255;
  const b = num & 255;
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

function getPatternOverlay(patternId) {
  switch (patternId) {
    case "sunburst":
      return {
        backgroundImage:
          "repeating-conic-gradient(from 0deg, rgba(255,255,255,0.34) 0deg 10deg, transparent 10deg 20deg)",
      };
    case "dots":
      return {
        backgroundImage: "radial-gradient(rgba(16, 26, 21, 0.12) 1.3px, transparent 1.3px)",
        backgroundSize: "13px 13px",
      };
    case "grid":
      return {
        backgroundImage:
          "linear-gradient(rgba(16, 26, 21, 0.06) 1px, transparent 1px), linear-gradient(90deg, rgba(16, 26, 21, 0.06) 1px, transparent 1px)",
        backgroundSize: "16px 16px",
      };
    case "stripes":
      return {
        backgroundImage:
          "repeating-linear-gradient(45deg, rgba(255, 255, 255, 0.36) 0px, rgba(255, 255, 255, 0.36) 7px, transparent 7px, transparent 15px)",
      };
    default:
      return {};
  }
}

export function EmojiBadgePreview({ form, businessName, serial = "#001" }) {
  const rank = RARITY_STYLES[form.rarity] || RARITY_STYLES.common;
  const preset = BG_PRESETS.find((p) => p.id === form.bgPreset) || BG_PRESETS[0];
  const silhouette =
    BADGE_SILHOUETTES.find((s) => s.id === form.badgeSilhouette) || BADGE_SILHOUETTES[0];
  const emojis = form.emojis?.length ? form.emojis : ["🏅"];

  let faceBackground = rank.bg;
  if (form.bgMode === "preset") {
    faceBackground = preset.gradient;
  } else if (form.bgMode === "custom") {
    const c1 = hexToRgba(form.bgColor1, form.bgOpacity ?? 0.85);
    const c2 = hexToRgba(form.bgColor2, form.bgOpacity ?? 0.85);
    faceBackground = `linear-gradient(${form.bgAngle ?? 145}deg, ${c1}, ${c2})`;
  }

  return (
    <div
      className="emoji-collectible-wrap"
      style={{
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        width: "100%",
        maxWidth: 290,
        userSelect: "none",
      }}
    >
      {/* Metallic Outer Bezel */}
      <div
        style={{
          position: "relative",
          width: 244,
          height: silhouette.isRound ? 244 : 264,
          padding: 7,
          background: rank.rim,
          borderRadius: silhouette.outerRadius,
          clipPath: silhouette.clipPath,
          boxShadow: `0 18px 36px ${rank.glow}, 0 4px 12px rgba(16, 26, 21, 0.1)`,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        {/* Inner Frosted Glass Medallion Face */}
        <div
          style={{
            position: "relative",
            width: "100%",
            height: "100%",
            background: faceBackground,
            borderRadius: silhouette.outerRadius,
            clipPath: silhouette.clipPath,
            backdropFilter: "blur(20px) saturate(175%)",
            WebkitBackdropFilter: "blur(20px) saturate(175%)",
            boxShadow:
              "inset 0 2px 6px rgba(255, 255, 255, 0.95), inset 0 -4px 10px rgba(16, 26, 21, 0.08)",
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            justifyContent: "space-between",
            padding: silhouette.isRound ? "20px 22px 24px" : "22px 20px 28px",
            overflow: "hidden",
          }}
        >
          {/* Pattern Texture */}
          {form.bgPattern && form.bgPattern !== "none" && (
            <div
              aria-hidden="true"
              style={{
                position: "absolute",
                inset: 0,
                pointerEvents: "none",
                ...getPatternOverlay(form.bgPattern),
              }}
            />
          )}

          {/* Engraved Inner Ring */}
          <div
            aria-hidden="true"
            style={{
              position: "absolute",
              inset: 8,
              borderRadius: silhouette.outerRadius,
              clipPath: silhouette.clipPath,
              border: "1.5px dashed rgba(255, 255, 255, 0.85)",
              pointerEvents: "none",
            }}
          />

          {/* Diagonal Holographic Foil Sheen */}
          {form.foilSheen !== false && (
            <div
              aria-hidden="true"
              style={{
                position: "absolute",
                inset: 0,
                background:
                  "linear-gradient(120deg, transparent 20%, rgba(255, 255, 255, 0.58) 44%, rgba(255, 255, 255, 0.12) 56%, transparent 78%)",
                pointerEvents: "none",
              }}
            />
          )}

          {/* Top Rank Stars & Stamp */}
          <div
            style={{
              position: "relative",
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              gap: 2,
            }}
          >
            <span
              style={{
                fontSize: 10,
                fontWeight: 800,
                letterSpacing: "0.14em",
                color: rank.accentText,
              }}
            >
              {rank.stars}
            </span>
            <span
              style={{
                fontSize: 9,
                fontWeight: 800,
                letterSpacing: "0.1em",
                textTransform: "uppercase",
                color: "#475569",
              }}
            >
              {form.stamp || "OFFICIAL BADGE"}
            </span>
          </div>

          {/* Center Multi-Emoji Pedestal */}
          <div
            style={{
              position: "relative",
              display: "flex",
              flexWrap: "wrap",
              alignItems: "center",
              justifyContent: "center",
              gap: form.layout === "row" ? 4 : 8,
              padding: "6px 10px",
              borderRadius: 999,
              background: "rgba(255, 255, 255, 0.52)",
              border: "1px solid rgba(255, 255, 255, 0.9)",
              boxShadow: "0 4px 14px rgba(16, 26, 21, 0.06)",
            }}
          >
            {emojis.map((emo, idx) => {
              const isLead = idx === 0 && form.layout === "cluster";
              const tilt =
                form.layout === "orbit"
                  ? (idx % 2 === 0 ? -1 : 1) * ((idx + 1) * 7)
                  : idx % 2 === 0
                  ? -6
                  : 6;

              return (
                <span
                  key={`${emo}-${idx}`}
                  style={{
                    fontSize: isLead ? 42 : emojis.length > 3 ? 24 : 30,
                    lineHeight: 1.05,
                    transform: `rotate(${tilt}deg) translateY(${
                      form.layout === "orbit" && idx % 2 === 1 ? "-4px" : "0px"
                    })`,
                    filter: "drop-shadow(0 4px 6px rgba(16, 26, 21, 0.16))",
                  }}
                >
                  {emo}
                </span>
              );
            })}
          </div>

          {/* Bottom Issuer & Serial */}
          <div
            style={{
              position: "relative",
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              gap: 1,
            }}
          >
            {form.showBusinessName && (
              <span
                style={{
                  fontSize: 10,
                  fontWeight: 700,
                  letterSpacing: "0.06em",
                  textTransform: "uppercase",
                  color: "#334155",
                  maxWidth: 165,
                  overflow: "hidden",
                  textOverflow: "ellipsis",
                  whiteSpace: "nowrap",
                }}
              >
                {businessName || "LOKAL UMKM"}
              </span>
            )}
            <span
              style={{
                fontSize: 9,
                fontWeight: 700,
                letterSpacing: "0.1em",
                color: "#64748b",
              }}
            >
              {serial} · {String(form.rarity).toUpperCase()}
            </span>
          </div>
        </div>
      </div>

      {/* Overlapping Embossed Title Ribbon */}
      <div
        style={{
          position: "relative",
          marginTop: -18,
          zIndex: 2,
          padding: "7px 20px",
          borderRadius: 999,
          background: rank.ribbonBg,
          color: rank.ribbonText,
          border: "2px solid rgba(255, 255, 255, 0.92)",
          boxShadow: "0 8px 20px rgba(16, 26, 21, 0.18)",
          fontWeight: 800,
          fontSize: 13,
          letterSpacing: "0.04em",
          textTransform: "uppercase",
          maxWidth: 250,
          overflow: "hidden",
          textOverflow: "ellipsis",
          whiteSpace: "nowrap",
        }}
      >
        {form.title || "Local Signature"}
      </div>

      {/* Collectible Description Caption */}
      {form.description && (
        <p
          style={{
            margin: "10px 0 0",
            fontSize: 12,
            color: "#475569",
            textAlign: "center",
            lineHeight: 1.45,
          }}
        >
          {form.description}
        </p>
      )}
    </div>
  );
}

export default function BadgeManagerPage({ stores = [] }) {
  const [businessId, setBusinessId] = useState(stores[0]?.id || "");
  const [badgeId, setBadgeId] = useState(null);
  const [form, setForm] = useState(defaults);
  const [customEmoji, setCustomEmoji] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");

  useEffect(() => {
    if (!businessId && stores.length) setBusinessId(stores[0].id);
  }, [stores, businessId]);

  useEffect(() => {
    let alive = true;
    if (!businessId) return () => { alive = false; };
    setBadgeId(null);
    setForm(defaults);
    setMessage("");
    getSellerBadge(businessId).then((badge) => {
      if (!alive) return;
      if (!badge) { setBadgeId(null); setForm(defaults); return; }
      setBadgeId(badge.id);
      setForm({ ...defaults, ...(badge.design || {}), title: badge.title || defaults.title, description: badge.description || "", rarity: badge.rarity || defaults.rarity });
    }).catch((error) => { if (alive) setMessage(error.message); });
    return () => { alive = false; };
  }, [businessId]);

  const set = (key, value) => setForm((v) => ({ ...v, [key]: value }));

  const addEmoji = (raw) => {
    const trimmed = String(raw || "").trim();
    if (!trimmed) return;
    setForm((v) => ({
      ...v,
      emojis: [...v.emojis.slice(0, 7), trimmed],
    }));
    setCustomEmoji("");
  };

  const removeEmoji = (indexToRemove) => {
    setForm((v) => ({
      ...v,
      emojis:
        v.emojis.length > 1
          ? v.emojis.filter((_, i) => i !== indexToRemove)
          : v.emojis,
    }));
  };

  const save = async (publish) => {
    if (!businessId) {
      setMessage("Add a business first.");
      return;
    }
    setBusy(true);
    setMessage("");
    try {
      const savedId = await saveBadgeDraft({
        businessId,
        badgeId,
        title: form.title,
        description: form.description,
        rarity: form.rarity,
        design: {
          type: "emoji",
          emojis: form.emojis,
          layout: form.layout,
          stamp: form.stamp,
          showBusinessName: form.showBusinessName,
          bgMode: form.bgMode,
          bgPreset: form.bgPreset,
          bgColor1: form.bgColor1,
          bgColor2: form.bgColor2,
          bgAngle: form.bgAngle,
          bgOpacity: form.bgOpacity,
          bgPattern: form.bgPattern,
          badgeSilhouette: form.badgeSilhouette,
          foilSheen: form.foilSheen,
          title: form.title,
          description: form.description,
        },
        publish,
      });
      setBadgeId(savedId);
      setMessage(publish ? "Badge version published." : "Badge draft saved.");
    } catch (e) {
      setMessage(e.message);
    } finally {
      setBusy(false);
    }
  };

  const store = stores.find((x) => String(x.id) === String(businessId));

  return (
    <section className="page">
      <div className="admin-shell">
        <div className="heading">
          <div className="kicker">COLLECTIBLE DESIGN STUDIO</div>
          <h2>Badge studio.</h2>
          <p>
            Mint collectible medallions with metallic rank rims, foil sheen, custom
            backgrounds, and multi-emoji emblems.
          </p>
        </div>

        <div className="badge-studio panel">
          <div className="badge-studio-form">
            <label>Business</label>
            <select
              value={businessId}
              onChange={(e) => setBusinessId(e.target.value)}
            >
              <option value="">Select business</option>
              {stores.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </select>

            <label>
              <Type size={13} style={{ verticalAlign: "-2px", marginRight: 5 }} />
              Ribbon title
            </label>
            <input
              maxLength={22}
              value={form.title}
              onChange={(e) => set("title", e.target.value)}
              placeholder="e.g. Morning Kopi Club"
            />

            <label>Top engraved stamp</label>
            <input
              maxLength={18}
              value={form.stamp}
              onChange={(e) => set("stamp", e.target.value)}
              placeholder="e.g. VERIFIED SPOT, VIP"
            />

            <label>
              <Smile size={13} style={{ verticalAlign: "-2px", marginRight: 5 }} />
              Emblem emojis ({form.emojis.length}/8)
            </label>
            <div style={{ display: "flex", flexWrap: "wrap", gap: 6, marginBottom: 8 }}>
              {form.emojis.map((emo, idx) => (
                <button
                  key={`${emo}-${idx}`}
                  type="button"
                  className="button secondary"
                  onClick={() => removeEmoji(idx)}
                  title="Click to remove emoji"
                  style={{ padding: "4px 8px", fontSize: 14 }}
                >
                  <span>{emo}</span>
                  <Trash2 size={12} />
                </button>
              ))}
            </div>

            <div style={{ display: "flex", gap: 6, marginBottom: 8 }}>
              <input
                value={customEmoji}
                maxLength={8}
                placeholder="Type or paste emoji..."
                onChange={(e) => setCustomEmoji(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                    addEmoji(customEmoji);
                  }
                }}
              />
              <button
                type="button"
                className="button secondary"
                onClick={() => addEmoji(customEmoji)}
              >
                <Plus size={14} /> Add
              </button>
            </div>

            <div style={{ display: "flex", flexWrap: "wrap", gap: 4, marginBottom: 10 }}>
              {QUICK_EMOJIS.map((emo) => (
                <button
                  key={emo}
                  type="button"
                  onClick={() => addEmoji(emo)}
                  style={{
                    border: "1px solid rgba(16, 26, 21, 0.12)",
                    background: "rgba(255, 255, 255, 0.65)",
                    borderRadius: 8,
                    padding: "4px 7px",
                    fontSize: 16,
                    cursor: "pointer",
                  }}
                >
                  {emo}
                </button>
              ))}
            </div>

            <label>
              <Layers size={13} style={{ verticalAlign: "-2px", marginRight: 5 }} />
              Emoji arrangement
            </label>
            <div style={{ display: "flex", gap: 6, marginBottom: 10 }}>
              {LAYOUTS.map((l) => (
                <button
                  key={l.id}
                  type="button"
                  className={`button ${form.layout === l.id ? "" : "secondary"}`}
                  onClick={() => set("layout", l.id)}
                >
                  {l.label}
                </button>
              ))}
            </div>

            <label>
              <Award size={13} style={{ verticalAlign: "-2px", marginRight: 5 }} />
              Badge silhouette
            </label>
            <div style={{ display: "flex", flexWrap: "wrap", gap: 6, marginBottom: 10 }}>
              {BADGE_SILHOUETTES.map((s) => (
                <button
                  key={s.id}
                  type="button"
                  className={`button ${form.badgeSilhouette === s.id ? "" : "secondary"}`}
                  onClick={() => set("badgeSilhouette", s.id)}
                >
                  {s.label}
                </button>
              ))}
            </div>

            <label>
              <Palette size={13} style={{ verticalAlign: "-2px", marginRight: 5 }} />
              Badge background
            </label>
            <div style={{ display: "flex", gap: 6, marginBottom: 8 }}>
              {[
                { id: "preset", label: "Glass Presets" },
                { id: "custom", label: "Custom Gradient" },
                { id: "rank", label: "Match Rarity" },
              ].map((m) => (
                <button
                  key={m.id}
                  type="button"
                  className={`button ${form.bgMode === m.id ? "" : "secondary"}`}
                  onClick={() => set("bgMode", m.id)}
                >
                  {m.label}
                </button>
              ))}
            </div>

            {form.bgMode === "preset" && (
              <div
                style={{
                  display: "grid",
                  gridTemplateColumns: "repeat(2, minmax(0, 1fr))",
                  gap: 6,
                  marginBottom: 10,
                }}
              >
                {BG_PRESETS.map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    className={`button ${form.bgPreset === p.id ? "" : "secondary"}`}
                    onClick={() => set("bgPreset", p.id)}
                    style={{ justifyContent: "flex-start", gap: 8 }}
                  >
                    <span
                      style={{
                        width: 14,
                        height: 14,
                        borderRadius: 999,
                        background: p.swatch,
                        border: "1px solid rgba(16, 26, 21, 0.2)",
                        flexShrink: 0,
                      }}
                    />
                    {p.label}
                  </button>
                ))}
              </div>
            )}

            {form.bgMode === "custom" && (
              <div
                style={{
                  display: "grid",
                  gridTemplateColumns: "1fr 1fr",
                  gap: 8,
                  padding: 10,
                  borderRadius: 12,
                  background: "rgba(255, 255, 255, 0.45)",
                  border: "1px solid rgba(16, 26, 21, 0.08)",
                  marginBottom: 10,
                }}
              >
                <div>
                  <small style={{ display: "block", marginBottom: 4 }}>Start color</small>
                  <input
                    type="color"
                    value={form.bgColor1}
                    onChange={(e) => set("bgColor1", e.target.value)}
                    style={{ width: "100%", height: 34, padding: 2 }}
                  />
                </div>
                <div>
                  <small style={{ display: "block", marginBottom: 4 }}>End color</small>
                  <input
                    type="color"
                    value={form.bgColor2}
                    onChange={(e) => set("bgColor2", e.target.value)}
                    style={{ width: "100%", height: 34, padding: 2 }}
                  />
                </div>
                <div>
                  <small style={{ display: "block", marginBottom: 4 }}>
                    Angle ({form.bgAngle}°)
                  </small>
                  <input
                    type="range"
                    min="0"
                    max="360"
                    value={form.bgAngle}
                    onChange={(e) => set("bgAngle", Number(e.target.value))}
                  />
                </div>
                <div>
                  <small style={{ display: "block", marginBottom: 4 }}>
                    Glass opacity ({Math.round(form.bgOpacity * 100)}%)
                  </small>
                  <input
                    type="range"
                    min="0.4"
                    max="0.96"
                    step="0.03"
                    value={form.bgOpacity}
                    onChange={(e) => set("bgOpacity", Number(e.target.value))}
                  />
                </div>
              </div>
            )}

            <label>
              <Grid size={13} style={{ verticalAlign: "-2px", marginRight: 5 }} />
              Surface texture
            </label>
            <div style={{ display: "flex", flexWrap: "wrap", gap: 6, marginBottom: 10 }}>
              {PATTERNS.map((pat) => (
                <button
                  key={pat.id}
                  type="button"
                  className={`button ${form.bgPattern === pat.id ? "" : "secondary"}`}
                  onClick={() => set("bgPattern", pat.id)}
                >
                  {pat.label}
                </button>
              ))}
            </div>

            <label>
              <Sparkles size={13} style={{ verticalAlign: "-2px", marginRight: 5 }} />
              Rarity rank & metallic rim
            </label>
            <select
              value={form.rarity}
              onChange={(e) => set("rarity", e.target.value)}
            >
              {RARITIES.map((x) => (
                <option key={x} value={x}>
                  {x}
                </option>
              ))}
            </select>

            <label style={{ display: "flex", alignItems: "center", gap: 8, marginTop: 10 }}>
              Holographic foil light sheen
              <input
                type="checkbox"
                checked={form.foilSheen}
                onChange={(e) => set("foilSheen", e.target.checked)}
              />
            </label>

            <label style={{ display: "flex", alignItems: "center", gap: 8 }}>
              Engrave business name   
              <input
                type="checkbox"
                checked={form.showBusinessName}
                onChange={(e) => set("showBusinessName", e.target.checked)}
              />
            </label>

            <label>Description</label>
            <textarea
              maxLength={300}
              value={form.description}
              onChange={(e) => set("description", e.target.value)}
            />

            <div className="badge-studio-actions">
              <button
                type="button"
                className="button secondary"
                disabled={busy}
                onClick={() => save(false)}
              >
                Save draft
              </button>
              <button
                type="button"
                className="button"
                disabled={busy}
                onClick={() => save(true)}
              >
                Publish badge
              </button>
            </div>

            {message && (
              <p
                className={
                  message.includes("published") || message.includes("saved")
                    ? "success"
                    : "error"
                }
              >
                {message}
              </p>
            )}
          </div>

          <div className="badge-studio-preview">
            <div className="kicker">LIVE COLLECTIBLE PREVIEW</div>
            <EmojiBadgePreview
              form={form}
              businessName={store?.name || "YOUR UMKM"}
              serial="#001"
            />
          </div>
        </div>
      </div>
    </section>
  );
}

