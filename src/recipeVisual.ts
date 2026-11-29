import type { Recipe } from './recipes';
import { normalize } from './text';

/** Mot-clé d'ingrédient → émoji. Premier trouvé = le plus parlant (viande, poisson, féculent avant les légumes). */
const EMOJI: [string, string][] = [
  ['poulet', '🍗'], ['dinde', '🍗'], ['boeuf', '🥩'], ['steak', '🥩'], ['porc', '🥩'], ['saucisse', '🌭'], ['jambon', '🥓'], ['lardon', '🥓'], ['bacon', '🥓'],
  ['saumon', '🐟'], ['thon', '🐟'], ['poisson', '🐟'], ['cabillaud', '🐟'], ['crevette', '🦐'],
  ['pate', '🍝'], ['spaghetti', '🍝'], ['tagliatelle', '🍝'], ['macaroni', '🍝'], ['lasagne', '🍝'], ['riz', '🍚'], ['semoule', '🍚'], ['pizza', '🍕'], ['pain', '🍞'], ['tortilla', '🫓'], ['crepe', '🥞'],
  ['oeuf', '🥚'], ['fromage', '🧀'], ['mozzarella', '🧀'], ['emmental', '🧀'], ['creme', '🥛'], ['lait', '🥛'], ['beurre', '🧈'], ['yaourt', '🥛'],
  ['pomme de terre', '🥔'], ['tomate', '🍅'], ['carotte', '🥕'], ['courgette', '🥒'], ['concombre', '🥒'], ['poivron', '🫑'], ['aubergine', '🍆'], ['champignon', '🍄'],
  ['brocoli', '🥦'], ['epinard', '🥬'], ['salade', '🥬'], ['oignon', '🧅'], ['ail', '🧄'], ['mais', '🌽'], ['haricot', '🫛'], ['poireau', '🧅'], ['courge', '🎃'],
  ['pomme', '🍎'], ['poire', '🍐'], ['banane', '🍌'], ['fraise', '🍓'], ['citron', '🍋'], ['orange', '🍊'], ['peche', '🍑'], ['fruit', '🍓'], ['chocolat', '🍫'], ['soupe', '🍲'],
];

export function recipeEmojis(recipe: Recipe, max = 3): string[] {
  const out: string[] = [];
  const texts = [normalize(recipe.title), ...recipe.ingredients.map((i) => normalize(i.label))];
  for (const text of texts) {
    for (const [kw, emoji] of EMOJI) {
      if ((text.includes(` ${kw} `) || text.includes(` ${kw}s `) || text.includes(` ${kw}x `) || text.includes(` ${kw}`)) && !out.includes(emoji)) {
        out.push(emoji);
        break;
      }
    }
    if (out.length >= max) break;
  }
  return out.length > 0 ? out : ['🍽️'];
}

/** Teinte stable par recette (vert, citron, abricot, tomate, bleu, lilas) pour varier les visuels sans photo. */
const TINTS = [
  { bg: '#DDEBC8', fg: '#2C5A2E' },
  { bg: '#F4E7B0', fg: '#7A5A07' },
  { bg: '#F8D9BE', fg: '#8A4310' },
  { bg: '#F5CFC6', fg: '#8E2B19' },
  { bg: '#CFE3EE', fg: '#1F5873' },
  { bg: '#E2D8F0', fg: '#52357F' },
];

export function recipeTint(id: string): { bg: string; fg: string } {
  let h = 0;
  for (let i = 0; i < id.length; i++) h = (h * 31 + id.charCodeAt(i)) >>> 0;
  return TINTS[h % TINTS.length];
}
