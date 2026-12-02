import { hasKeyword, normalize } from './text';

export type AllergenKey = 'lactose' | 'lait' | 'oeuf' | 'arachide' | 'moutarde' | 'coque' | 'poisson';

export interface AllergenInfo {
  key: AllergenKey;
  label: string;
  /** Intitulé court affiché dans les alertes : « contient du lactose ». */
  short: string;
  emoji: string;
  hint: string;
}

export const ALLERGENS: AllergenInfo[] = [
  { key: 'lactose', label: 'Intolérance au lactose', short: 'du lactose', emoji: '🥛', hint: 'Lait, crème, beurre, fromage, yaourt…' },
  { key: 'lait', label: 'Allergie au lait de vache', short: 'du lait', emoji: '🐄', hint: 'Lait et dérivés (caséine, lactosérum…)' },
  { key: 'oeuf', label: 'Allergie à l’œuf', short: 'de l’œuf', emoji: '🥚', hint: 'Œufs, mayonnaise, meringue, albumine…' },
  { key: 'arachide', label: 'Allergie à l’arachide', short: 'de l’arachide', emoji: '🥜', hint: 'Cacahuètes et dérivés' },
  { key: 'coque', label: 'Allergie aux fruits à coque', short: 'des fruits à coque', emoji: '🌰', hint: 'Amandes, noisettes, noix, cajou, pistaches…' },
  { key: 'moutarde', label: 'Allergie à la moutarde', short: 'de la moutarde', emoji: '🟡', hint: 'Moutarde et sauces qui en contiennent' },
  { key: 'poisson', label: 'Allergie au poisson', short: 'du poisson', emoji: '🐟', hint: 'Poissons, surimi, anchois…' },
];

export const ALLERGEN_BY_KEY = Object.fromEntries(ALLERGENS.map((a) => [a.key, a])) as Record<AllergenKey, AllergenInfo>;

/** Préfixe des « traces » dans FoodItem.allergens (ex. « trace:oeuf »). */
export const TRACE_PREFIX = 'trace:';

/** Tags Open Food Facts → allergènes. Le lait compte pour « lactose » et pour « lait de vache ». */
const OFF_TAGS: Record<string, AllergenKey[]> = {
  'en:milk': ['lactose', 'lait'],
  'en:eggs': ['oeuf'],
  'en:peanuts': ['arachide'],
  'en:mustard': ['moutarde'],
  'en:nuts': ['coque'],
  'en:fish': ['poisson'],
};

/** Convertit les tags OFF (allergens_tags / traces_tags) en liste stockée sur le produit. */
export function fromOffTags(allergens?: string[], traces?: string[]): string[] | undefined {
  if (!allergens && !traces) return undefined;
  const out = new Set<string>();
  for (const t of allergens ?? []) for (const k of OFF_TAGS[t.toLowerCase()] ?? []) out.add(k);
  for (const t of traces ?? []) for (const k of OFF_TAGS[t.toLowerCase()] ?? []) out.add(TRACE_PREFIX + k);
  return [...out];
}

/** Mots qui ne sont PAS du lait malgré « lait », « beurre » ou « crème ». */
const NOT_MILK = [
  /lait (de|d) (coco|amande|soja|riz|avoine|noisette|cajou|chanvre)/g,
  /lait vegetal/g,
  /(beurre|creme) (de|d) (cacao|karite|coco|cacahuete|cacahouete|amande|cajou|noisette|riz|soja)/g,
];

const MILK_WORDS = ['lait', 'lactose', 'creme', 'beurre', 'fromage', 'yaourt', 'yogourt', 'caseine', 'caseinate', 'lactoserum', 'petit lait', 'babeurre', 'mascarpone', 'ricotta', 'mozzarella', 'emmental', 'camembert', 'parmesan', 'gruyere', 'comte', 'raclette', 'brie', 'chevre', 'chantilly', 'lactoglobuline'];
const EGG_WORDS = ['oeuf', 'albumine', 'ovalbumine', 'lysozyme', 'mayonnaise', 'meringue', 'ovoproduit'];
const PEANUT_WORDS = ['arachide', 'cacahuete', 'cacahouete'];
const MUSTARD_WORDS = ['moutarde'];
const NUT_WORDS = ['amande', 'noisette', 'noix', 'cajou', 'pistache', 'pecan', 'macadamia', 'praline', 'pralin', 'gianduja', 'pignon'];
const FISH_WORDS = ['poisson', 'saumon', 'thon', 'cabillaud', 'colin', 'sardine', 'anchois', 'maquereau', 'truite', 'hareng', 'merlu', 'morue', 'surimi', 'sole', 'daurade', 'lieu noir', 'fumet'];

const has = (text: string, words: string[]) => words.some((w) => hasKeyword(text, w));

export type Presence = 'contains' | 'traces';

export interface DetectInput {
  name?: string;
  ingredients?: string;
  /** FoodItem.allergens : clés, ou « trace:clé ». */
  allergens?: string[];
}

/** Allergènes présents dans un produit : tags Open Food Facts + lecture du nom et des ingrédients. */
export function detectAllergens(p: DetectInput): Map<AllergenKey, Presence> {
  const found = new Map<AllergenKey, Presence>();
  const add = (k: AllergenKey, presence: Presence) => {
    if (found.get(k) === 'contains') return;
    found.set(k, presence);
  };

  // Quand la liste d'ingrédients est connue, elle seule décide de ce que le produit « contient » ;
  // les allergènes d'Open Food Facts ne servent que s'il n'y a pas d'ingrédients.
  const hasText = Boolean(p.ingredients?.trim());
  for (const a of p.allergens ?? []) {
    if (a.startsWith(TRACE_PREFIX)) add(a.slice(TRACE_PREFIX.length) as AllergenKey, 'traces');
    else if (!hasText) add(a as AllergenKey, 'contains');
  }

  // Le texte « peut contenir… » ne compte que comme traces.
  const full = normalize(`${p.name ?? ''} . ${p.ingredients ?? ''}`);
  const cut = full.search(/ (peut contenir|traces?|contient des traces) /);
  const body = cut >= 0 ? full.slice(0, cut + 1) : full;
  const trace = cut >= 0 ? full.slice(cut) : '';

  const scan = (text: string, presence: Presence) => {
    let milk = text;
    for (const re of NOT_MILK) milk = milk.replace(re, ' ');
    const noCoco = text.replace(/noix de (coco|muscade)/g, ' ');
    if (has(milk, MILK_WORDS)) {
      add('lait', presence);
      add('lactose', presence);
    }
    if (hasKeyword(text, 'lactose')) add('lactose', presence);
    if (has(text, EGG_WORDS)) add('oeuf', presence);
    if (has(text, PEANUT_WORDS)) add('arachide', presence);
    if (has(text, MUSTARD_WORDS)) add('moutarde', presence);
    if (has(noCoco, NUT_WORDS)) add('coque', presence);
    if (has(text, FISH_WORDS)) add('poisson', presence);
  };
  scan(body, 'contains');
  if (trace) scan(trace, 'traces');

  // « Sans lactose » : le lait y est, mais plus le lactose (intolérance seulement).
  if (/ (sans lactose|delactose|lactose free) /.test(full)) found.delete('lactose');
  return found;
}

export interface Alerts {
  contains: AllergenInfo[];
  traces: AllergenInfo[];
}

/** Allergènes du produit qui concernent la personne (ceux qu'elle a cochés). Les traces (« peut contenir ») ne comptent que si `withTraces`. */
export function alertsFor(p: DetectInput, selected: AllergenKey[], withTraces = false): Alerts {
  const out: Alerts = { contains: [], traces: [] };
  if (selected.length === 0) return out;
  const found = detectAllergens(p);
  for (const a of ALLERGENS) {
    if (!selected.includes(a.key)) continue;
    const presence = found.get(a.key);
    if (presence === 'contains') out.contains.push(a);
    else if (presence === 'traces' && withTraces) out.traces.push(a);
  }
  return out;
}

/** Vrai si on a de quoi juger : ingrédients ou allergènes connus (même une liste vide d'Open Food Facts). */
export const hasAllergenData = (p: DetectInput): boolean => Boolean(p.ingredients?.trim()) || p.allergens !== undefined;
