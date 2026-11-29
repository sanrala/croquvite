import { normalizeRemoteItems, normalizeRemoteShopping } from './syncLogic';
import type { LogEntry } from './wasteLogic';
import type { FoodItem, ShoppingItem } from './types';

export interface Backup {
  app: 'croquvite';
  version: 1;
  exportedAt: string;
  items: FoodItem[];
  shopping: ShoppingItem[];
  log: LogEntry[];
}

export function buildBackup(items: FoodItem[], shopping: ShoppingItem[], log: LogEntry[], now = new Date()): Backup {
  return { app: 'croquvite', version: 1, exportedAt: now.toISOString(), items, shopping, log };
}

export function backupFileName(now = new Date()): string {
  const p = (n: number) => String(n).padStart(2, '0');
  return `croquvite-sauvegarde-${now.getFullYear()}-${p(now.getMonth() + 1)}-${p(now.getDate())}.json`;
}

export type ParsedBackup = { ok: true; items: FoodItem[]; shopping: ShoppingItem[]; log: LogEntry[] } | { ok: false; error: string };

function isLogEntry(x: unknown): x is LogEntry {
  if (!x || typeof x !== 'object') return false;
  const o = x as Record<string, unknown>;
  return (
    typeof o.id === 'string' &&
    typeof o.name === 'string' &&
    typeof o.at === 'string' &&
    typeof o.qty === 'number' &&
    (o.reason === 'used' || o.reason === 'thrown')
  );
}

/** Lit un fichier de sauvegarde ; tout ce qui est invalide est ignoré plutôt que de tout refuser. */
export function parseBackup(text: string): ParsedBackup {
  let data: unknown;
  try {
    data = JSON.parse(text);
  } catch {
    return { ok: false, error: "Ce texte n'est pas une sauvegarde Croqu'Vite (fichier illisible)." };
  }
  if (!data || typeof data !== 'object' || (data as Record<string, unknown>).app !== 'croquvite') {
    return { ok: false, error: "Ce fichier n'est pas une sauvegarde Croqu'Vite." };
  }
  const o = data as Record<string, unknown>;
  const list = (v: unknown) => (Array.isArray(v) ? v : []);
  return {
    ok: true,
    items: normalizeRemoteItems(list(o.items)),
    shopping: normalizeRemoteShopping(list(o.shopping)),
    log: list(o.log).filter(isLogEntry),
  };
}

/** Ajoute les éléments de la sauvegarde qui n'existent pas déjà (même identifiant) ; ne supprime ni ne remplace rien. */
export function mergeById<T extends { id: string }>(current: T[], incoming: T[]): { merged: T[]; added: number } {
  const known = new Set(current.map((c) => c.id));
  const fresh = incoming.filter((i) => !known.has(i.id));
  return { merged: [...fresh, ...current], added: fresh.length };
}
