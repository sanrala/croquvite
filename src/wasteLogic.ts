import { daysUntil } from './dates';
import { normalize } from './text';
import type { Category, FoodItem } from './types';

export type Reason = 'used' | 'thrown';

/** Une ligne du journal : « j'ai utilisé / jeté tant d'unités de ce produit ». Stocké sur l'appareil. */
export interface LogEntry {
  id: string;
  name: string;
  qty: number;
  /** Date ISO complète. */
  at: string;
  reason: Reason;
  category?: Category;
}

export const LOG_LIMIT = 500;

/** Retire `qty` unités d'un produit ; au-delà de la quantité restante, le produit disparaît. */
export function applyRemoval(items: FoodItem[], id: string, qty: number): FoodItem[] {
  return items.flatMap((i) => {
    if (i.id !== id) return [i];
    const left = i.quantity - Math.max(1, qty);
    return left > 0 ? [{ ...i, quantity: left }] : [];
  });
}

export function makeEntry(item: FoodItem, qty: number, reason: Reason, id: string, now = new Date()): LogEntry {
  return {
    id,
    name: item.name,
    qty: Math.max(1, Math.min(qty, item.quantity)),
    at: now.toISOString(),
    reason,
    category: item.category,
  };
}

export function addToLog(log: LogEntry[], entries: LogEntry[]): LogEntry[] {
  return [...entries, ...log].slice(0, LOG_LIMIT);
}

/** Produits dont la date est dépassée. */
export function expiredItems(items: FoodItem[]): FoodItem[] {
  return items.filter((i) => daysUntil(i.expiryDate) < 0);
}

/** Produits à consommer dans les `days` prochains jours (aujourd'hui compris), pas encore périmés. */
export function expiringItems(items: FoodItem[], days = 3): FoodItem[] {
  return items
    .filter((i) => {
      const n = daysUntil(i.expiryDate);
      return n >= 0 && n <= days;
    })
    .sort((a, b) => a.expiryDate.localeCompare(b.expiryDate));
}

export interface WasteSummary {
  used: number;
  thrown: number;
  /** Part jetée, de 0 à 100 (0 s'il n'y a rien). */
  thrownPercent: number;
  top: { name: string; qty: number }[];
}

export function summarize(log: LogEntry[], days: number, now = new Date(), topN = 5): WasteSummary {
  const since = now.getTime() - days * 86_400_000;
  const recent = log.filter((e) => new Date(e.at).getTime() >= since);
  let used = 0;
  let thrown = 0;
  const byName = new Map<string, { name: string; qty: number }>();
  for (const e of recent) {
    if (e.reason === 'used') {
      used += e.qty;
      continue;
    }
    thrown += e.qty;
    const key = normalize(e.name).trim().replace(/s\b/g, ''); // « pomme » et « pommes » vont ensemble
    const cur = byName.get(key);
    if (cur) cur.qty += e.qty;
    else byName.set(key, { name: e.name, qty: e.qty });
  }
  const total = used + thrown;
  return {
    used,
    thrown,
    thrownPercent: total === 0 ? 0 : Math.round((thrown / total) * 100),
    top: [...byName.values()].sort((a, b) => b.qty - a.qty || a.name.localeCompare(b.name)).slice(0, topN),
  };
}
