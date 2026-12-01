import type { NutriScore } from './openFoodFacts';
import type { ProductKind } from './productKind';

export type Location = 'frigo' | 'placard';

export const LOCATION_LABEL: Record<Location, string> = {
  frigo: 'Frigo',
  placard: 'Hors frigo',
};

export type Category =
  | 'laitier'
  | 'viande'
  | 'poisson'
  | 'fruits-legumes'
  | 'plat'
  | 'boisson'
  | 'epicerie'
  | 'autre';

export const CATEGORY_LABEL: Record<Category, string> = {
  laitier: 'Laitiers & œufs',
  viande: 'Viandes & charcuterie',
  poisson: 'Poissons',
  'fruits-legumes': 'Fruits & légumes',
  plat: 'Plats préparés',
  boisson: 'Boissons',
  epicerie: 'Épicerie',
  autre: 'Autre',
};

export const CATEGORY_EMOJI: Record<Category, string> = {
  laitier: '🧀',
  viande: '🥩',
  poisson: '🐟',
  'fruits-legumes': '🥕',
  plat: '🍲',
  boisson: '🥤',
  epicerie: '🥫',
  autre: '🍽️',
};

export interface FoodItem {
  id: string;
  barcode?: string;
  name: string;
  brand?: string;
  imageUrl?: string;
  category?: Category;
  /** Type de produit fini (yaourt, compote, jus…), absent pour un produit brut. Voir productKind.ts. */
  kind?: ProductKind;
  /** Catégorie choisie à la main : la détection automatique n'y touche plus. */
  categoryManual?: boolean;
  /** Nutri-Score Open Food Facts (A à E), absent si non noté. */
  nutriscore?: NutriScore;
  /** Liste des ingrédients (Open Food Facts ou saisie à la main). */
  ingredients?: string;
  /** Allergènes détectés (clés de allergens.ts, « trace:… » pour les traces) ; absent si inconnus. */
  allergens?: string[];
  /** Jour d'ouverture (AAAA-MM-JJ) : le produit est entamé. */
  openedAt?: string;
  /** Durée de conservation après ouverture, en jours. */
  afterOpeningDays?: number;
  /** Date imprimée sur l'emballage, conservée quand expiryDate a été raccourcie par l'ouverture. */
  printedExpiry?: string;
  quantity: number;
  location: Location;
  /** Date d'expiration au format AAAA-MM-JJ (heure locale) : la plus proche entre l'emballage et la fin de conservation après ouverture. */
  expiryDate: string;
  addedAt: string;
  /** Date de rappel choisie (AAAA-MM-JJ) : remplace les rappels automatiques. */
  reminderDate?: string;
  /**
   * Ancien champ (versions précédentes) : rappels planifiés sur CET appareil.
   * Il n'est plus synchronisé ; les rappels sont maintenant gérés par appareil (voir notifications.ts).
   */
  notificationIds?: string[];
}

export interface ShoppingItem {
  id: string;
  name: string;
  done: boolean;
  createdAt?: number;
}

export type SyncStatus = 'off' | 'syncing' | 'ok' | 'offline' | 'error';

export const SYNC_LABEL: Record<SyncStatus, string> = {
  off: 'Non connecté',
  syncing: 'Synchronisation…',
  ok: 'Synchronisé',
  offline: 'En attente de connexion',
  error: 'Erreur de synchronisation',
};
