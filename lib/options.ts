// Číselníky denního záznamu a článků. Hodnota v DB = klíč, v UI se zobrazuje popisek.

export const PAIN_LOCATIONS = {
  podbrisek: "podbřišek",
  zada: "záda",
  panev: "pánev",
  ovulace: "při ovulaci",
  menstruace: "při menstruaci",
  styk: "při styku",
  vyprazdnovani: "při vyprazdňování",
  jine: "jiné",
} as const;

export const SYMPTOMS = {
  krece: "křeče",
  nadymani: "nadýmání",
  unava: "únava",
  nevolnost: "nevolnost",
  bolest_hlavy: "bolest hlavy",
  krvaceni_mimo: "krvácení mimo cyklus",
  silne_krvaceni: "silné krvácení",
  uzkost: "úzkost / nálada",
  bolest_nohou: "bolest nohou",
  problemy_moceni: "potíže s močením",
} as const;

export const FOOD_TAGS = {
  lepek: "lepek",
  mlecne: "mléčné",
  alkohol: "alkohol",
  kava: "káva",
  cukr: "cukr",
  maso: "červené maso",
} as const;

export const ACTIVITY_TAGS = {
  sport: "sport",
  sezeni: "dlouhé sezení",
  stres: "stres",
} as const;

export const CATEGORIES = {
  strava: "Strava",
  pohyb: "Pohyb",
  spanek: "Spánek",
  lekar: "Komunikace s lékařem",
  myty: "Mýty",
} as const;

type Labels = Record<string, string>;

/** Popisek pro klíč (neznámý klíč vrátí beze změny). */
export function label(map: Labels, key: string) {
  return map[key] ?? key;
}

export function triggerLabel(type: "food" | "activity", tag: string) {
  return label(type === "food" ? FOOD_TAGS : ACTIVITY_TAGS, tag);
}

// Teplá škála bolesti: 0 = písková, 10 = tmavá terakota. Používá kalendář i PDF.
const PAIN_SCALE = [
  "#f3efe8", "#f3e3c7", "#efd3a6", "#e9c08a", "#e2a874",
  "#d98f62", "#cc7653", "#b85f47", "#a14b3d", "#883b34", "#6e2e2b",
];

export function painColor(pain: number) {
  return PAIN_SCALE[Math.max(0, Math.min(10, Math.round(pain)))];
}

/** Čitelný text na barvě bolesti. */
export function painTextColor(pain: number) {
  return pain >= 6 ? "#ffffff" : "#3f3a35";
}
