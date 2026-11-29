import type { Category, Location } from './types';

export interface Produce {
  /** Nom enregistré (singulier : les recettes reconnaissent aussi le pluriel). */
  name: string;
  emoji: string;
  group: 'fruits' | 'legumes' | 'frais' | 'boulangerie';
  /** Catégorie enregistrée avec le produit. */
  category: Category;
  /** Où on le range d'habitude. */
  location: Location;
  /** Durée de conservation estimée, en jours, à l'endroit habituel. */
  days: number;
}

const f = (name: string, emoji: string, location: Location, days: number): Produce => ({ name, emoji, group: 'fruits', category: 'fruits-legumes', location, days });
const l = (name: string, emoji: string, location: Location, days: number): Produce => ({ name, emoji, group: 'legumes', category: 'fruits-legumes', location, days });
const fr = (name: string, emoji: string, category: Category, days: number): Produce => ({ name, emoji, group: 'frais', category, location: 'frigo', days });
const bo = (name: string, emoji: string, days: number): Produce => ({ name, emoji, group: 'boulangerie', category: 'epicerie', location: 'placard', days });

export const PRODUCE: Produce[] = [
  f('Pomme', '🍎', 'frigo', 21),
  f('Poire', '🍐', 'frigo', 10),
  f('Banane', '🍌', 'placard', 5),
  f('Orange', '🍊', 'placard', 14),
  f('Clémentine', '🍊', 'placard', 10),
  f('Citron', '🍋', 'frigo', 21),
  f('Kiwi', '🥝', 'frigo', 14),
  f('Pêche', '🍑', 'frigo', 5),
  f('Nectarine', '🍑', 'frigo', 5),
  f('Abricot', '🍑', 'frigo', 5),
  f('Prune', '🍑', 'frigo', 6),
  f('Avocat', '🥑', 'placard', 5),
  f('Mangue', '🥭', 'placard', 6),
  f('Ananas', '🍍', 'placard', 5),
  f('Melon', '🍈', 'frigo', 7),
  f('Pastèque', '🍉', 'frigo', 7),
  f('Raisin', '🍇', 'frigo', 7),
  f('Fraises', '🍓', 'frigo', 3),
  f('Framboises', '🍓', 'frigo', 3),
  f('Myrtilles', '🫐', 'frigo', 7),
  l('Tomate', '🍅', 'placard', 5),
  l('Carotte', '🥕', 'frigo', 14),
  l('Pomme de terre', '🥔', 'placard', 30),
  l('Patate douce', '🍠', 'placard', 21),
  l('Oignon', '🧅', 'placard', 30),
  l('Échalote', '🧅', 'placard', 30),
  l('Ail', '🧄', 'placard', 30),
  l('Courgette', '🥒', 'frigo', 7),
  l('Aubergine', '🍆', 'frigo', 7),
  l('Poivron', '🫑', 'frigo', 7),
  l('Concombre', '🥒', 'frigo', 7),
  l('Salade', '🥬', 'frigo', 4),
  l('Endive', '🥬', 'frigo', 7),
  l('Épinards', '🥬', 'frigo', 3),
  l('Brocoli', '🥦', 'frigo', 5),
  l('Chou-fleur', '🥦', 'frigo', 7),
  l('Chou', '🥬', 'frigo', 14),
  l('Poireau', '🧅', 'frigo', 10),
  l('Champignons', '🍄', 'frigo', 5),
  l('Haricots verts', '🫛', 'frigo', 5),
  l('Petits pois', '🫛', 'frigo', 4),
  l('Radis', '🥕', 'frigo', 5),
  l('Betterave', '🥕', 'frigo', 14),
  l('Navet', '🥕', 'frigo', 14),
  l('Courge', '🎃', 'placard', 60),
  l('Céleri', '🥬', 'frigo', 10),
  l('Fenouil', '🥬', 'frigo', 7),
  l('Maïs', '🌽', 'frigo', 4),
  l('Artichaut', '🥬', 'frigo', 5),
  // Produits frais achetés à l'unité ou chez le boucher, le poissonnier, le boulanger.
  fr('Œufs', '🥚', 'laitier', 21),
  fr('Poulet', '🍗', 'viande', 3),
  fr('Steak haché', '🥩', 'viande', 2),
  fr('Bœuf', '🥩', 'viande', 3),
  fr('Côtes de porc', '🥩', 'viande', 3),
  fr('Saucisses', '🌭', 'viande', 3),
  fr('Lardons', '🥓', 'viande', 5),
  fr('Jambon', '🥓', 'viande', 5),
  fr('Saumon', '🐟', 'poisson', 2),
  fr('Cabillaud', '🐟', 'poisson', 2),
  fr('Crevettes', '🦐', 'poisson', 2),
  bo('Baguette', '🥖', 2),
  bo('Pain de mie', '🍞', 7),
  bo('Pain complet', '🍞', 4),
  bo('Croissant', '🥐', 2),
  bo('Pain au chocolat', '🥐', 2),
];

export interface ProduceEntry {
  name: string;
  location: Location;
  days: number;
  quantity: number;
  category: Category;
}

const norm = (s: string) =>
  s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/œ/g, 'oe').replace(/[^a-z0-9]+/g, ' ').trim().replace(/s\b/g, '');

const BY_NAME = new Map(PRODUCE.map((p) => [norm(p.name), p.emoji]));

/** Émoji d'un fruit ou légume ajouté à l'unité (🍎 pour « Pomme »), sinon undefined. */
export function produceEmoji(name: string): string | undefined {
  return BY_NAME.get(norm(name));
}
