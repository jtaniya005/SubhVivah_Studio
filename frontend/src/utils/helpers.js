export const inr = (n) => {
  const num = Number(n);
  if (!Number.isFinite(num)) return "₹0";
  const sign = num < 0 ? "-" : "";
  const abs = Math.abs(num);
  return `${sign}₹${abs >= 100000 ? `${(abs / 100000).toFixed(abs % 100000 ? 1 : 0)}L` : abs.toLocaleString("en-IN")}`;
};

export const parseLocalDate = (d) => {
  if (!d) return null;
  if (typeof d === "string" && /^\d{4}-\d{2}-\d{2}$/.test(d.trim())) {
    const [y, m, day] = d.trim().split("-").map(Number);
    const localDt = new Date(y, m - 1, day);
    return Number.isNaN(localDt.getTime()) ? null : localDt;
  }
  const dt = new Date(d);
  return Number.isNaN(dt.getTime()) ? null : dt;
};

export const days = (d) => {
  const dt = parseLocalDate(d);
  if (!dt) return 0;
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const target = new Date(dt.getFullYear(), dt.getMonth(), dt.getDate());
  return Math.max(0, Math.round((target - today) / 864e5));
};

export const formatDate = (d, options = { day: "numeric", month: "short", year: "numeric" }, fallback = "Date TBD") => {
  const dt = parseLocalDate(d);
  if (!dt) return fallback;
  return dt.toLocaleDateString("en-IN", options);
};

let counter = Date.now();
export const newId = () => ++counter;
export const COL = ["#6B2D5C", "#E8A33D", "#1F7A6D", "#D8466F", "#4B5BA6", "#9AA0A6"];

const TONES = ["plum", "teal", "rose", "gold"];
export const toneForId = (id) => {
  const num = Number(id);
  if (Number.isFinite(num)) return TONES[Math.abs(num) % TONES.length];
  const str = String(id || "");
  let hash = 0;
  for (let i = 0; i < str.length; i += 1) hash = (hash * 31 + str.charCodeAt(i)) | 0;
  return TONES[Math.abs(hash) % TONES.length];
};
