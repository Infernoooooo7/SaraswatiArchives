export const SITE = {
  name: "Saraswati Archives",
  shortName: "Saraswati",
  description:
    "A community archive of India's living heritage: folk tales, songs, dances, festivals, rituals, crafts and food, told by the people who carry them and readable in your language.",
} as const;

export const CATEGORIES = [
  {
    value: "folklore",
    label: "Folk tales",
    blurb: "Legends, fables and the stories grandparents tell.",
  },
  {
    value: "song",
    label: "Songs",
    blurb: "Work songs, lullabies, devotional and harvest songs.",
  },
  {
    value: "dance",
    label: "Dance",
    blurb: "Folk and classical forms, and the occasions they belong to.",
  },
  {
    value: "festival",
    label: "Festivals",
    blurb: "How a place celebrates, season by season.",
  },
  {
    value: "ritual",
    label: "Rituals",
    blurb: "Rites of passage, offerings and everyday observances.",
  },
  {
    value: "craft",
    label: "Crafts",
    blurb: "Weaving, pottery, painting and the hands behind them.",
  },
  {
    value: "cuisine",
    label: "Food",
    blurb: "Recipes, kitchens and the memories that come with them.",
  },
  {
    value: "tradition",
    label: "Customs",
    blurb: "Ways of living, dressing, greeting and gathering.",
  },
  {
    value: "other",
    label: "Other",
    blurb: "Anything else worth remembering.",
  },
] as const;

export type CategoryValue = (typeof CATEGORIES)[number]["value"];
export const CATEGORY_VALUES = CATEGORIES.map((c) => c.value) as [
  CategoryValue,
  ...CategoryValue[],
];

export function categoryLabel(value: string | null | undefined) {
  return CATEGORIES.find((c) => c.value === value)?.label ?? "Other";
}

/**
 * Languages a story can be written in and translated into.
 * `dir` matters for Urdu; `native` is shown in pickers so people can find
 * their own language without reading English.
 */
export const LANGUAGES = [
  { code: "en", name: "English", native: "English", dir: "ltr" },
  { code: "hi", name: "Hindi", native: "हिन्दी", dir: "ltr" },
  { code: "bn", name: "Bengali", native: "বাংলা", dir: "ltr" },
  { code: "mr", name: "Marathi", native: "मराठी", dir: "ltr" },
  { code: "te", name: "Telugu", native: "తెలుగు", dir: "ltr" },
  { code: "ta", name: "Tamil", native: "தமிழ்", dir: "ltr" },
  { code: "gu", name: "Gujarati", native: "ગુજરાતી", dir: "ltr" },
  { code: "kn", name: "Kannada", native: "ಕನ್ನಡ", dir: "ltr" },
  { code: "ml", name: "Malayalam", native: "മലയാളം", dir: "ltr" },
  { code: "or", name: "Odia", native: "ଓଡ଼ିଆ", dir: "ltr" },
  { code: "pa", name: "Punjabi", native: "ਪੰਜਾਬੀ", dir: "ltr" },
  { code: "as", name: "Assamese", native: "অসমীয়া", dir: "ltr" },
  { code: "ur", name: "Urdu", native: "اردو", dir: "rtl" },
  { code: "sa", name: "Sanskrit", native: "संस्कृतम्", dir: "ltr" },
  { code: "ne", name: "Nepali", native: "नेपाली", dir: "ltr" },
  { code: "kok", name: "Konkani", native: "कोंकणी", dir: "ltr" },
  { code: "mai", name: "Maithili", native: "मैथिली", dir: "ltr" },
] as const;

export type LanguageCode = (typeof LANGUAGES)[number]["code"];
export const LANGUAGE_CODES = LANGUAGES.map((l) => l.code) as [
  LanguageCode,
  ...LanguageCode[],
];

export function getLanguage(code: string | null | undefined) {
  return LANGUAGES.find((l) => l.code === code);
}

export function languageName(code: string | null | undefined) {
  return getLanguage(code)?.name ?? code ?? "Unknown";
}

/** States, union territories, and the diaspora. */
export const REGIONS = [
  { value: "andhra-pradesh", label: "Andhra Pradesh" },
  { value: "arunachal-pradesh", label: "Arunachal Pradesh" },
  { value: "assam", label: "Assam" },
  { value: "bihar", label: "Bihar" },
  { value: "chhattisgarh", label: "Chhattisgarh" },
  { value: "goa", label: "Goa" },
  { value: "gujarat", label: "Gujarat" },
  { value: "haryana", label: "Haryana" },
  { value: "himachal-pradesh", label: "Himachal Pradesh" },
  { value: "jharkhand", label: "Jharkhand" },
  { value: "karnataka", label: "Karnataka" },
  { value: "kerala", label: "Kerala" },
  { value: "madhya-pradesh", label: "Madhya Pradesh" },
  { value: "maharashtra", label: "Maharashtra" },
  { value: "manipur", label: "Manipur" },
  { value: "meghalaya", label: "Meghalaya" },
  { value: "mizoram", label: "Mizoram" },
  { value: "nagaland", label: "Nagaland" },
  { value: "odisha", label: "Odisha" },
  { value: "punjab", label: "Punjab" },
  { value: "rajasthan", label: "Rajasthan" },
  { value: "sikkim", label: "Sikkim" },
  { value: "tamil-nadu", label: "Tamil Nadu" },
  { value: "telangana", label: "Telangana" },
  { value: "tripura", label: "Tripura" },
  { value: "uttar-pradesh", label: "Uttar Pradesh" },
  { value: "uttarakhand", label: "Uttarakhand" },
  { value: "west-bengal", label: "West Bengal" },
  { value: "andaman-nicobar", label: "Andaman and Nicobar Islands" },
  { value: "chandigarh", label: "Chandigarh" },
  { value: "dnh-dd", label: "Dadra and Nagar Haveli and Daman and Diu" },
  { value: "delhi", label: "Delhi" },
  { value: "jammu-kashmir", label: "Jammu and Kashmir" },
  { value: "ladakh", label: "Ladakh" },
  { value: "lakshadweep", label: "Lakshadweep" },
  { value: "puducherry", label: "Puducherry" },
  { value: "diaspora", label: "Diaspora" },
] as const;

export type RegionValue = (typeof REGIONS)[number]["value"];
export const REGION_VALUES = REGIONS.map((r) => r.value) as [
  RegionValue,
  ...RegionValue[],
];

export function regionLabel(value: string | null | undefined) {
  return REGIONS.find((r) => r.value === value)?.label ?? null;
}

export const SORTS = [
  { value: "recent", label: "Newest" },
  { value: "popular", label: "Most read" },
  { value: "loved", label: "Most loved" },
] as const;

export type SortValue = (typeof SORTS)[number]["value"];

export const ROLES = ["user", "moderator", "admin"] as const;
export type Role = (typeof ROLES)[number];

export const PAGE_SIZE = 12;

export const UPLOAD_LIMITS = {
  image: { maxBytes: 8 * 1024 * 1024, types: ["image/jpeg", "image/png", "image/webp", "image/avif", "image/gif"] },
  audio: {
    maxBytes: 40 * 1024 * 1024,
    types: ["audio/mpeg", "audio/mp4", "audio/x-m4a", "audio/aac", "audio/wav", "audio/x-wav", "audio/webm", "audio/ogg", "audio/flac"],
  },
  video: { maxBytes: 80 * 1024 * 1024, types: ["video/mp4", "video/webm", "video/quicktime"] },
} as const;

export type MediaKind = keyof typeof UPLOAD_LIMITS;

/** Per-user (or per-visitor) AI calls allowed in a rolling 24 hours. */
export const AI_DAILY_LIMITS = {
  translate: 30,
  polish: 20,
  insights: 30,
  transcribe: 10,
} as const;

export type AiAction = keyof typeof AI_DAILY_LIMITS | "moderate";
