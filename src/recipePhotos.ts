import AsyncStorage from '@react-native-async-storage/async-storage';
import { useEffect, useSyncExternalStore } from 'react';
import { PHOTO_OVERRIDES, PHOTO_TITLES } from './recipePhotoTitles';
import { RECIPES } from './recipes';

const KEY = 'croquvite:recipe-photos:v2';
const TTL_MS = 7 * 86_400_000;
const API = 'https://fr.wikipedia.org/w/api.php';

type PhotoMap = Record<string, string>;

let photos: PhotoMap = { ...PHOTO_OVERRIDES };
let started = false;
const listeners = new Set<() => void>();
const emit = () => listeners.forEach((l) => l());

/** Miniatures (une requête par lot de 40 titres) ; un titre sans image, ou dont l'image est un schéma SVG, est ignoré. */
export async function fetchThumbnails(titles: string[]): Promise<Record<string, string>> {
  const out: Record<string, string> = {};
  for (let i = 0; i < titles.length; i += 40) {
    const batch = titles.slice(i, i + 40);
    const url =
      `${API}?action=query&format=json&origin=*&prop=pageimages&piprop=thumbnail&pithumbsize=720&redirects=1` +
      `&titles=${encodeURIComponent(batch.join('|'))}`;
    try {
      const res = await fetch(url, { headers: { 'Api-User-Agent': 'CroquVite/1.0 (application personnelle)' } });
      if (!res.ok) continue;
      const json = (await res.json()) as {
        query?: {
          normalized?: { from: string; to: string }[];
          redirects?: { from: string; to: string }[];
          pages?: Record<string, { title: string; thumbnail?: { source: string } }>;
        };
      };
      const q = json.query;
      if (!q?.pages) continue;
      const byTitle = new Map<string, string>();
      for (const p of Object.values(q.pages)) {
        const src = p.thumbnail?.source;
        if (src && !/\.svg/i.test(src)) byTitle.set(p.title, src);
      }
      const alias = new Map<string, string>();
      for (const n of q.normalized ?? []) alias.set(n.from, n.to);
      for (const r of q.redirects ?? []) alias.set(r.from, r.to);
      for (const t of batch) {
        let cur = t;
        for (let k = 0; k < 3 && alias.has(cur); k++) cur = alias.get(cur) as string;
        const src = byTitle.get(cur);
        if (src) out[t] = src;
      }
    } catch {
      // hors ligne : on réessaiera au prochain démarrage
    }
  }
  return out;
}

/** Recherche de secours : la première page de Wikipédia qui correspond au titre de la recette ET possède une image. */
export async function searchThumbnail(query: string): Promise<string | undefined> {
  const url =
    `${API}?action=query&format=json&origin=*&generator=search&gsrnamespace=0&gsrlimit=4` +
    `&gsrsearch=${encodeURIComponent(query)}&prop=pageimages&piprop=thumbnail&pithumbsize=720`;
  try {
    const res = await fetch(url, { headers: { 'Api-User-Agent': 'CroquVite/1.0 (application personnelle)' } });
    if (!res.ok) return undefined;
    const json = (await res.json()) as {
      query?: { pages?: Record<string, { index?: number; thumbnail?: { source: string } }> };
    };
    const pages = Object.values(json.query?.pages ?? {}).sort((a, b) => (a.index ?? 99) - (b.index ?? 99));
    return pages.map((p) => p.thumbnail?.source).find((src) => !!src && !/\.svg/i.test(src));
  } catch {
    return undefined;
  }
}

/** Complète les recettes restées sans photo par une recherche (4 requêtes à la fois). */
export async function fillMissing(map: PhotoMap, recipes: { id: string; title: string }[]): Promise<PhotoMap> {
  const out = { ...map };
  const todo = recipes.filter((r) => !out[r.id]);
  for (let i = 0; i < todo.length; i += 4) {
    await Promise.all(
      todo.slice(i, i + 4).map(async (r) => {
        const src = await searchThumbnail(r.title);
        if (src) out[r.id] = src;
      }),
    );
  }
  return out;
}

/** Associe chaque recette à la première de ses pages qui a une image. */
export function pickPhotos(thumbs: Record<string, string>): PhotoMap {
  const map: PhotoMap = {};
  for (const [id, titles] of Object.entries(PHOTO_TITLES)) {
    const t = titles.find((x) => thumbs[x]);
    if (t) map[id] = thumbs[t];
  }
  return map;
}

async function start() {
  if (started) return;
  started = true;
  try {
    const raw = await AsyncStorage.getItem(KEY);
    if (raw) {
      const cached = JSON.parse(raw) as { at: number; map: PhotoMap };
      photos = { ...cached.map, ...PHOTO_OVERRIDES };
      emit();
      if (Date.now() - cached.at < TTL_MS) return;
    }
  } catch {
    // cache illisible : on retélécharge
  }
  const titles = [...new Set(Object.values(PHOTO_TITLES).flat())];
  let map = pickPhotos(await fetchThumbnails(titles));
  if (Object.keys(map).length === 0) {
    started = false; // aucun résultat (hors ligne) : nouvel essai au prochain affichage
    return;
  }
  photos = { ...map, ...PHOTO_OVERRIDES };
  emit(); // les photos de plats s'affichent tout de suite, la recherche de secours complète ensuite
  map = await fillMissing(map, RECIPES);
  photos = { ...map, ...PHOTO_OVERRIDES };
  emit();
  try {
    await AsyncStorage.setItem(KEY, JSON.stringify({ at: Date.now(), map }));
  } catch {
    // facultatif
  }
}

const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => listeners.delete(l);
};

/** Adresse de la photo d'une recette (ou undefined) ; déclenche le chargement au premier appel. */
export function useRecipePhoto(id: string): string | undefined {
  useEffect(() => {
    void start();
  }, []);
  return useSyncExternalStore(subscribe, () => photos[id], () => photos[id]);
}
