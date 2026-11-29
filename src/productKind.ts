import { hasKeyword, normalize } from './text';
import type { Category, FoodItem } from './types';

/**
 * Un « produit fini » (yaourt aux fruits, compote, jus, biscuit…) ne doit pas être pris pour son ingrédient :
 * « Perle de Lait Mangue Pêche » n'est ni du lait, ni de la mangue, ni de la pêche.
 * On détecte donc son TYPE au moment de l'ajout (nom + catégories Open Food Facts), et les recettes
 * ne l'utilisent que pour les ingrédients de ce type (un yaourt pour « Yaourt nature », par exemple).
 */
export type ProductKind = 'sauce' | 'yaourt' | 'dessert' | 'compote' | 'boisson' | 'glace' | 'biscuit' | 'plat' | 'tartinable' | 'pates' | 'fromage';

interface KindRule {
  kind: ProductKind;
  /** Mots du nom (normalisé) qui identifient ce type. */
  names: string[];
  /** Fragments de catégories Open Food Facts (ex. « en:yogurts »). */
  tags: string[];
  /** Mots-clés d'ingrédients de recette que ce type de produit peut remplacer. */
  satisfies: string[];
}

const RULES: KindRule[] = [
  {
    kind: 'yaourt',
    names: ['yaourt', 'yogourt', 'yoghourt', 'perle de lait', 'skyr', 'fromage blanc', 'petit suisse', 'faisselle', 'gervita', 'gervais', 'yoplait', 'yop', 'activia', 'actimel', 'danone'],
    tags: ['en:yogurts', 'en:fermented-milks', 'en:dairy-desserts', 'en:fromage-blanc', 'en:fromages-blancs'],
    satisfies: ['yaourt', 'yogourt'],
  },
  {
    kind: 'dessert',
    names: ['creme dessert', 'danette', 'flan', 'liegeois', 'riz au lait', 'semoule au lait', 'panna cotta', 'ile flottante', 'dessert', 'gelee', 'mousse au chocolat'],
    tags: ['en:desserts'],
    satisfies: ['dessert'],
  },
  { kind: 'compote', names: ['compote', 'puree de fruits'], tags: ['en:compotes'], satisfies: ['compote'] },
  {
    kind: 'boisson',
    names: ['jus', 'soda', 'limonade', 'boisson', 'sirop', 'smoothie', 'nectar', 'cola', 'ice tea', 'the glace'],
    tags: ['en:sodas', 'en:fruit-juices', 'en:juices-and-nectars', 'en:sweetened-beverages'],
    satisfies: ['jus', 'boisson'],
  },
  { kind: 'glace', names: ['glace', 'sorbet', 'esquimau', 'cornet'], tags: ['en:ice-creams'], satisfies: ['glace'] },
  {
    kind: 'biscuit',
    names: ['biscuit', 'gateau', 'cookie', 'madeleine', 'brownie', 'muffin', 'cereales', 'barre', 'chips', 'bonbon', 'sucette'],
    tags: ['en:biscuits', 'en:cakes', 'en:snacks', 'en:confectioneries'],
    satisfies: ['biscuit', 'gateau'],
  },
  {
    kind: 'plat',
    names: [
      'plat cuisine', 'lasagne', 'pizza', 'quiche', 'soupe', 'sandwich', 'burger', 'nuggets', 'cordon bleu', 'tarte',
      // Produits instantanés ou déshydratés : « sauce poulet » n'est pas du poulet.
      'instantane', 'instantanee', 'instantanees', 'instantanes', 'nouilles instantanees', 'ramen', 'noodles', 'maggi', 'knorr', 'pot noodle', 'cup noodles', 'veloute', 'croquette', 'croquettes', 'frites', 'puree', 'rosti', 'galette', 'gratin', 'beignet', 'flocons',
    ],
    tags: ['en:meals', 'en:pizzas', 'en:quiches', 'en:soups', 'en:sandwiches', 'en:instant-noodles', 'en:instant-foods', 'en:dehydrated-soups', 'en:noodle-soups'],
    satisfies: ['plat'],
  },
  {
    // Pâtes (même aux légumes ou à la tomate) : « Torti tomates & épinards » n'est ni une tomate ni un épinard.
    kind: 'pates',
    names: ['pates', 'torti', 'tortellini', 'tortelloni', 'ravioli', 'spaghetti', 'spaghettis', 'tagliatelle', 'penne', 'coquillettes', 'macaroni', 'fusilli', 'farfalle', 'linguine', 'rigatoni', 'torsades', 'vermicelles'],
    tags: ['en:pastas', 'en:dry-pastas', 'en:fresh-pastas', 'en:stuffed-pastas'],
    satisfies: ['pates', 'spaghetti', 'tagliatelle', 'penne', 'coquillette', 'macaroni', 'fusilli', 'torsade'],
  },
  {
    // Fromages à tartiner et portions : ce sont des fromages, pas de la crème.
    kind: 'fromage',
    names: ['kiri', 'vache qui rit', 'babybel', 'boursin', 'philadelphia', 'saint moret', 'st moret', 'apericube', 'carre frais', 'fromage fondu', 'fromage a tartiner', 'tartare', 'madame loik'],
    tags: [],
    satisfies: ['fromage'],
  },
  {
    // Sauces et condiments : une sauce tomate n'est ni une tomate ni un légume frais.
    kind: 'sauce',
    names: ['sauce', 'coulis', 'passata', 'ketchup', 'mayonnaise', 'moutarde', 'pesto', 'concentre de tomate', 'vinaigrette', 'bolognaise', 'carbonara'],
    tags: ['en:sauces', 'en:tomato-sauces', 'en:condiments', 'en:dressings', 'en:pasta-sauces'],
    satisfies: ['coulis', 'passata', 'pesto', 'sauce', 'moutarde', 'mayonnaise', 'ketchup', 'vinaigrette'],
  },
  {
    // Sauces, coulis et tomates en conserve : une sauce tomate n'est pas un légume frais.
    // Elles ne servent que pour les recettes qui demandent un coulis, une sauce ou un pesto.
    kind: 'sauce',
    names: [
      'sauce', 'coulis', 'passata', 'concentre de tomate', 'double concentre', 'ketchup', 'mayonnaise',
      'vinaigrette', 'pesto', 'tomates pelees', 'tomates concassees', 'tomate concassee', 'pulpe de tomate',
    ],
    tags: ['en:sauces', 'en:tomato-sauces', 'en:condiments'],
    satisfies: ['coulis', 'passata', 'pesto', 'sauce'],
  },
  {
    kind: 'tartinable',
    names: ['confiture', 'pate a tartiner', 'nutella', 'creme de marron'],
    tags: ['en:jams', 'en:spreads'],
    satisfies: ['confiture'],
  },
];

/** Ces produits restent des ingrédients simples malgré un mot-clé trompeur (« jus de citron »). */
const INGREDIENT_EXCEPTIONS = ['jus de citron', 'jus de citron vert', 'jus de lime'];

/** Type de produit fini, ou undefined pour un produit « brut » (lait, pomme, œufs…). */
export function guessKind(name: string, offTags: string[] = []): ProductKind | undefined {
  const text = normalize(name);
  if (INGREDIENT_EXCEPTIONS.some((e) => hasKeyword(text, e))) return undefined;
  for (const rule of RULES) {
    if (rule.names.some((n) => hasKeyword(text, n))) return rule.kind;
  }
  const tags = offTags.join(' ').toLowerCase();
  if (tags) {
    for (const rule of RULES) {
      if (rule.tags.some((t) => tags.includes(t))) return rule.kind;
    }
  }
  return undefined;
}

/** Pour une sauce, un mot-clé d'ingrédient n'est valable que si le nom du produit le justifie (un pesto n'est pas un coulis de tomate). */
function sauceMatches(k: string, text: string): boolean {
  if (k === 'sauce') return true;
  if (k === 'coulis' || k === 'passata') {
    return ['tomate', 'coulis', 'passata', 'bolognaise', 'concentre'].some((w) => hasKeyword(text, w));
  }
  return hasKeyword(text, k);
}

/** Un produit fini peut-il servir pour cet ingrédient de recette ? `name` affine le cas des sauces. */
export function kindSatisfies(kind: ProductKind, ingredientKeywords: string[], name?: string): boolean {
  const rule = RULES.find((r) => r.kind === kind);
  if (!rule) return false;
  const hits = ingredientKeywords.filter((k) => rule.satisfies.includes(k));
  if (hits.length === 0) return false;
  if (kind !== 'sauce' || name === undefined) return true;
  const text = normalize(name);
  return hits.some((k) => sauceMatches(k, text));
}

/** Catégorie d'affichage d'un produit fini (un yaourt aux fraises est un produit laitier, pas un fruit). */
export function categoryForKind(kind: ProductKind): Category {
  switch (kind) {
    case 'yaourt':
    case 'dessert':
    case 'fromage':
      return 'laitier';
    case 'boisson':
      return 'boisson';
    case 'plat':
      return 'plat';
    case 'sauce':
      return 'epicerie';
    default:
      return 'epicerie';
  }
}

/** Corrige un produit déjà enregistré : type et catégorie déduits du nom (sans rien réécrire dans le cloud). */
export function upgradeItem(item: FoodItem): FoodItem {
  const kind = item.kind ?? guessKind(item.name);
  if (!kind) return item;
  if (item.categoryManual) return item.kind === kind ? item : { ...item, kind };
  const category = categoryForKind(kind);
  return item.kind === kind && item.category === category ? item : { ...item, kind, category };
}
