import { StatusBar } from 'expo-status-bar';
import type { User } from 'firebase/auth';
import React, { useEffect, useRef, useState } from 'react';
import {
  AppState,
  Platform,
  Pressable,
  SafeAreaView,
  StatusBar as RNStatusBar,
  StyleSheet,
  useWindowDimensions,
  View,
} from 'react-native';
import { Text } from './src/components/Text';
import { deleteAccount, logOut, watchAuth } from './src/auth';
import { fetchCollection, householdSpace, personalSpace, pushDiff, subscribe, uploadAll } from './src/cloud';
import { Button } from './src/components/Button';
import { confirmAction, notify } from './src/dialog';
import { firebaseConfigured } from './src/firebaseConfig';
import {
  cachedHouseholdId,
  createHousehold,
  findMyHousehold,
  joinHousehold,
  leaveHousehold,
  regenerateCode,
  rememberHouseholdId,
  removeMember,
  subscribeHousehold,
} from './src/household';
import { Household, memberLabel } from './src/householdLogic';
import { addDays, startOfToday, toISODate } from './src/dates';
import { makeId } from './src/id';
import { ensureNotificationPermission, syncNotifications } from './src/notifications';
import { AccountScreen } from './src/screens/AccountScreen';
import { AddItemScreen, ItemFormData } from './src/screens/AddItemScreen';
import { InfoScreen, InfoTab } from './src/screens/InfoScreen';
import { InventoryScreen } from './src/screens/InventoryScreen';
import { RemindersScreen } from './src/screens/RemindersScreen';
import { ProduceScreen } from './src/screens/ProduceScreen';
import { HomeScreen } from './src/screens/HomeScreen';
import { RecipeDetailScreen } from './src/screens/RecipeDetailScreen';
import { BottomNav } from './src/components/BottomNav';
import { DataScreen } from './src/screens/DataScreen';
import { UrgentBanner, RecipeIdea } from './src/components/UrgentBanner';
import { suggestRecipes } from './src/recipes';
import { buildBackup, mergeById } from './src/backupLogic';
import { loadLog, saveLog } from './src/wasteLog';
import { AllergenKey } from './src/allergens';
import { lookupBarcode } from './src/openFoodFacts';
import { loadAllergies, loadTraces, saveAllergies, saveTraces } from './src/allergyStorage';
import { AllergiesScreen } from './src/screens/AllergiesScreen';
import { addToLog, applyRemoval, expiredItems, expiringItems, LogEntry, makeEntry, Reason } from './src/wasteLogic';
import type { ProduceEntry } from './src/produce';
import { PrivacyScreen } from './src/screens/PrivacyScreen';
import { RecipesScreen } from './src/screens/RecipesScreen';
import { ScannerScreen } from './src/screens/ScannerScreen';
import { ShoppingScreen } from './src/screens/ShoppingScreen';
import {
  dismissBanner,
  isBannerDismissed,
  isMergePending,
  loadItems,
  loadShopping,
  rememberProduct,
  saveItems,
  saveShopping,
  setMergePending,
} from './src/storage';
import { describeSyncError } from './src/syncErrors';
import {
  normalizeRemoteItems,
  normalizeRemoteShopping,
  sameJSON,
  stripItem,
  stripShopping,
} from './src/syncLogic';
import { MAX_WIDTH, radius, useTheme, WIDE_BREAKPOINT, WIDE_MAX_WIDTH } from './src/theme';
import { FoodItem, Location, ShoppingItem, SYNC_LABEL, SyncStatus } from './src/types';

type Tab = Location | 'accueil' | 'recettes' | 'courses';

type Mode =
  | { type: 'list' }
  | { type: 'scan' }
  | { type: 'produce' }
  | { type: 'reminders' }
  | { type: 'data' }
  | { type: 'allergies' }
  | { type: 'recipe'; id: string }
  | { type: 'add'; barcode?: string; editing?: FoodItem }
  | { type: 'account' }
  | { type: 'privacy'; from: 'list' | 'account' };

export default function App() {
  const theme = useTheme();
  const { width } = useWindowDimensions();
  const [items, setItems] = useState<FoodItem[]>([]);
  const [shopping, setShopping] = useState<ShoppingItem[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [tab, setTab] = useState<Tab>('accueil');
  const [log, setLog] = useState<LogEntry[]>([]);
  const [allergies, setAllergies] = useState<AllergenKey[]>([]);
  const [allergyTraces, setAllergyTraces] = useState(false);
  useEffect(() => {
    void loadAllergies().then(setAllergies);
    void loadTraces().then(setAllergyTraces);
  }, []);
  const logRef = useRef<LogEntry[]>([]);
  const [mode, setMode] = useState<Mode>({ type: 'list' });
  /** Page « Bon à savoir » affichée par-dessus l'écran courant (le formulaire en cours reste intact). */
  const [infoTab, setInfoTab] = useState<InfoTab | null>(null);
  const [user, setUser] = useState<User | null>(null);
  const [sync, setSync] = useState<SyncStatus>('off');
  const [syncDetail, setSyncDetail] = useState<string | null>(null);
  const [bannerHidden, setBannerHidden] = useState(true);
  // undefined = pas encore connu, null = aucun foyer.
  const [household, setHousehold] = useState<Household | null | undefined>(undefined);
  // Incrémenté pour relancer la synchronisation après création / arrivée / départ d'un foyer.
  const [syncNonce, setSyncNonce] = useState(0);

  // Les références évitent de lire une valeur périmée dans les callbacks de synchronisation.
  const itemsRef = useRef<FoodItem[]>([]);
  const shoppingRef = useRef<ShoppingItem[]>([]);
  const userRef = useRef<User | null>(null);
  /** Où écrire dans le cloud : users/{uid} ou households/{id}. null tant que non déterminé. */
  const spaceRef = useRef<string | null>(null);
  /** Vrai pendant un départ volontaire du foyer (pour ne pas afficher « vous avez été retiré »). */
  const leavingRef = useRef(false);

  const applyItems = (next: FoodItem[]) => {
    itemsRef.current = next;
    setItems(next);
  };
  const applyShopping = (next: ShoppingItem[]) => {
    shoppingRef.current = next;
    setShopping(next);
  };

  // --- Démarrage -------------------------------------------------------------
  useEffect(() => {
    (async () => {
      const [storedItems, storedShopping, dismissed, storedLog] = await Promise.all([
        loadItems(),
        loadShopping(),
        isBannerDismissed(),
        loadLog(),
      ]);
      logRef.current = storedLog;
      setLog(storedLog);
      applyItems(storedItems);
      applyShopping(storedShopping);
      setBannerHidden(dismissed);
      setLoaded(true);
      if (Platform.OS !== 'web') await ensureNotificationPermission().catch(() => false);
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // --- Rappels d'expiration (par appareil, y compris pour les produits venus du cloud) ---
  useEffect(() => {
    if (loaded) void syncNotifications(items);
  }, [items, loaded]);

  // Au retour dans l'app (autorisation accordée dans les réglages, date qui a changé…), on réaligne les rappels.
  useEffect(() => {
    if (Platform.OS === 'web') return;
    const sub = AppState.addEventListener('change', (s) => {
      if (s === 'active' && loaded) void syncNotifications(itemsRef.current);
    });
    return () => sub.remove();
  }, [loaded]);

  // --- État de connexion -----------------------------------------------------
  useEffect(
    () =>
      watchAuth((u) => {
        userRef.current = u;
        setUser(u);
      }),
    [],
  );

  // --- Synchronisation avec le compte ---------------------------------------
  useEffect(() => {
    const uid = user?.uid;
    if (!uid || !loaded) {
      spaceRef.current = null;
      setHousehold(undefined);
      setSync('off');
      setSyncDetail(null);
      return;
    }

    let cancelled = false;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const unsubscribers: (() => void)[] = [];
    const stale = () => cancelled || userRef.current?.uid !== uid;

    // À la connexion : envoie au compte les produits présents seulement sur cet appareil.
    const mergeIfNeeded = async (space: string): Promise<{ ok: true } | { ok: false; error: unknown }> => {
      if (!(await isMergePending())) return { ok: true };
      try {
        const [remoteItems, remoteShopping] = await Promise.all([
          fetchCollection<FoodItem>(space, 'items'),
          fetchCollection<ShoppingItem>(space, 'shopping'),
        ]);
        const remoteItemIds = new Set(remoteItems.map((i) => i.id));
        const remoteShoppingIds = new Set(remoteShopping.map((i) => i.id));
        await uploadAll(space, 'items', itemsRef.current.filter((i) => !remoteItemIds.has(i.id)), stripItem);
        await uploadAll(space, 'shopping', shoppingRef.current.filter((i) => !remoteShoppingIds.has(i.id)), stripShopping);
        await setMergePending(false);
        return { ok: true };
      } catch (error) {
        return { ok: false, error }; // on réessaie plus tard, sans écraser les données de l'appareil
      }
    };

    const report = (error: unknown) => {
      const problem = describeSyncError(error);
      setSync(problem.kind === 'network' ? 'offline' : 'error');
      setSyncDetail(problem.message);
      return problem;
    };

    // Trouve le foyer de l'utilisateur. Hors connexion, on se fie à la dernière valeur connue.
    const resolveHousehold = async (): Promise<{ ok: true; hid: string | null } | { ok: false; error: unknown }> => {
      try {
        const found = await findMyHousehold(uid);
        await rememberHouseholdId(uid, found?.id ?? null);
        if (!stale()) setHousehold(found);
        return { ok: true, hid: found?.id ?? null };
      } catch (error) {
        const problem = describeSyncError(error);
        const cached = await cachedHouseholdId(uid);
        if (cached !== undefined && problem.kind === 'network') return { ok: true, hid: cached };
        // Règles pas encore republiées : le compte seul continue de fonctionner, le foyer apparaîtra ensuite.
        // (Si les règles du compte seul manquent aussi, la fusion juste après affichera l'erreur.)
        if (problem.code === 'permission-denied') {
          if (!stale()) setHousehold(null);
          return { ok: true, hid: null };
        }
        return { ok: false, error };
      }
    };

    // Plus membre (retiré, foyer supprimé) : on garde une copie sur l'appareil et on repart sur le compte seul.
    const handleLost = () => {
      void (async () => {
        await setMergePending(true);
        if (stale()) return;
        if (leavingRef.current) return;
        notify('Foyer', 'Vous ne faites plus partie de ce foyer. Vos produits restent sur cet appareil et sont ajoutés à votre compte.');
        setSyncNonce((n) => n + 1);
      })();
    };

    let householdWatched = false;
    const start = async () => {
      setSync('syncing');
      const resolved = await resolveHousehold();
      if (stale()) return;
      if (!resolved.ok) {
        const problem = report(resolved.error);
        timer = setTimeout(() => void start(), problem.kind === 'network' ? 15000 : 30000);
        return;
      }
      const hid = resolved.hid;
      const space = hid ? householdSpace(hid) : personalSpace(uid);
      spaceRef.current = space;

      if (hid && !householdWatched) {
        householdWatched = true;
        unsubscribers.push(
          subscribeHousehold(
            hid,
            (h, fromCache) => {
              if (stale()) return;
              if (!h) {
                if (!fromCache) handleLost();
                return;
              }
              setHousehold(h);
            },
            (error) => {
              if (stale()) return;
              if ((error as { code?: string } | null)?.code === 'permission-denied') handleLost();
            },
          ),
        );
      }

      const merged = await mergeIfNeeded(space);
      if (stale()) return;
      if (!merged.ok) {
        const problem = report(merged.error);
        // Une erreur de configuration (règles, base absente) se corrige dans Firebase : on réessaie toute seule.
        timer = setTimeout(() => void start(), problem.kind === 'network' ? 15000 : 30000);
        return;
      }
      setSyncDetail(null);

      unsubscribers.push(
        subscribe<FoodItem>(
          space,
          'items',
          (list, fromCache) => {
            if (stale()) return;
            setSync(fromCache ? 'offline' : 'ok');
            if (!fromCache) setSyncDetail(null);
            // Hors connexion au démarrage, le cache peut être vide : on garde alors les données de l'appareil.
            if (fromCache && list.length === 0) return;
            const next = normalizeRemoteItems(list);
            if (sameJSON(next, itemsRef.current)) return;
            applyItems(next);
            void saveItems(next);
          },
          (error) => !stale() && report(error),
        ),
      );
      unsubscribers.push(
        subscribe<ShoppingItem>(
          space,
          'shopping',
          (list, fromCache) => {
            if (stale()) return;
            if (fromCache && list.length === 0) return;
            const next = normalizeRemoteShopping(list);
            if (sameJSON(next, shoppingRef.current)) return;
            applyShopping(next);
            void saveShopping(next);
          },
          (error) => !stale() && report(error),
        ),
      );
    };

    void start();
    return () => {
      cancelled = true;
      spaceRef.current = null;
      if (timer) clearTimeout(timer);
      unsubscribers.forEach((u) => u());
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user?.uid, loaded, syncNonce]);

  // --- Sauvegardes (local, puis cloud si connecté) ---------------------------------
  const persist = async (next: FoodItem[]) => {
    const prev = itemsRef.current;
    applyItems(next);
    await saveItems(next);
    const space = spaceRef.current;
    if (space) pushDiff(space, 'items', prev, next, stripItem).catch(() => setSync('error'));
    else if (userRef.current) void setMergePending(true); // espace pas encore connu : envoyé au prochain démarrage
  };

  // Allergies cochées : on complète en arrière-plan les produits déjà en stock qui n'ont ni ingrédients ni allergènes
  // (scannés avant cette fonction). Un produit à la fois, 30 au plus par session ; nécessite du réseau.
  const enrichedRef = useRef<Set<string>>(new Set());
  useEffect(() => {
    if (allergies.length === 0 || !loaded) return;
    let cancelled = false;
    (async () => {
      const todo = itemsRef.current
        .filter((i) => i.barcode && !i.ingredients && i.allergens === undefined && !enrichedRef.current.has(i.id))
        .slice(0, 30);
      for (const it of todo) {
        const info = await lookupBarcode(it.barcode!);
        if (cancelled) return;
        enrichedRef.current.add(it.id);
        if (!info || (!info.ingredients && !info.allergens)) continue;
        const cur = itemsRef.current;
        if (!cur.some((i) => i.id === it.id)) continue;
        await persist(
          cur.map((i) => (i.id === it.id ? { ...i, ingredients: i.ingredients ?? info.ingredients, allergens: i.allergens ?? info.allergens } : i)),
        );
        await new Promise((r) => setTimeout(r, 300));
      }
    })();
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [allergies, items.length, loaded]);

  const handleAddProduce = async (entries: ProduceEntry[]) => {
    let next = [...itemsRef.current];
    const now = new Date().toISOString();
    for (const e of entries) {
      const expiryDate = toISODate(addDays(startOfToday(), e.days));
      const same = next.findIndex(
        (i) => i.name === e.name && i.location === e.location && i.expiryDate === expiryDate && !i.barcode,
      );
      if (same >= 0) {
        next[same] = { ...next[same], quantity: next[same].quantity + e.quantity };
      } else {
        next = [
          { id: makeId(), name: e.name, category: e.category, quantity: e.quantity, location: e.location, expiryDate, addedAt: now },
          ...next,
        ];
      }
    }
    await persist(next);
    setTab(entries[0].location);
    setMode({ type: 'list' });
  };

  const persistShopping = (next: ShoppingItem[]) => {
    const prev = shoppingRef.current;
    applyShopping(next);
    void saveShopping(next);
    const space = spaceRef.current;
    if (space) pushDiff(space, 'shopping', prev, next, stripShopping).catch(() => setSync('error'));
    else if (userRef.current) void setMergePending(true);
  };

  const clearLocalData = async () => {
    applyItems([]);
    applyShopping([]);
    await Promise.all([saveItems([]), saveShopping([])]);
  };

  // --- Produits ----------------------------------------------------------------
  const handleSave = async (data: ItemFormData) => {
    const editing = mode.type === 'add' ? mode.editing : undefined;

    if (data.barcode) {
      await rememberProduct(data.barcode, {
        name: data.name,
        brand: data.brand,
        imageUrl: data.imageUrl,
        categoryTags: data.categoryTags,
      });
    }

    // Même produit, même emplacement, même date : on additionne simplement les quantités.
    if (!editing && data.barcode) {
      const same = items.find(
        (i) => i.barcode === data.barcode && i.location === data.location && i.expiryDate === data.expiryDate,
      );
      if (same) {
        await persist(items.map((i) => (i.id === same.id ? { ...i, quantity: i.quantity + data.quantity } : i)));
        setTab(data.location);
        setMode({ type: 'list' });
        return;
      }
    }

    const item: FoodItem = {
      id: editing?.id ?? makeId(),
      barcode: data.barcode,
      name: data.name,
      brand: data.brand,
      imageUrl: data.imageUrl,
      category: data.category,
      categoryManual: data.categoryManual || undefined,
      kind: data.kind,
      nutriscore: data.nutriscore,
      ingredients: data.ingredients,
      allergens: data.allergens,
      openedAt: data.openedAt,
      afterOpeningDays: data.afterOpeningDays,
      printedExpiry: data.printedExpiry,
      reminderDate: data.reminderDate,
      quantity: data.quantity,
      location: data.location,
      expiryDate: data.expiryDate,
      addedAt: editing?.addedAt ?? new Date().toISOString(),
    };

    await persist(editing ? items.map((i) => (i.id === editing.id ? item : i)) : [item, ...items]);
    setTab(data.location);
    setMode({ type: 'list' });
  };

  const recordLog = (entries: LogEntry[]) => {
    if (entries.length === 0) return;
    const next = addToLog(logRef.current, entries);
    logRef.current = next;
    setLog(next);
    void saveLog(next);
  };

  /** Retire `qty` unités d'un produit (utilisées ou jetées) et le note dans l'historique. */
  const handleUse = async (item: FoodItem, qty = 1, reason: Reason = 'used') => {
    recordLog([makeEntry(item, qty, reason, makeId())]);
    await persist(applyRemoval(itemsRef.current, item.id, qty));
  };

  const discardExpired = () => {
    const expired = expiredItems(itemsRef.current);
    if (expired.length === 0) return;
    confirmAction(
      expired.length > 1 ? `Jeter ${expired.length} produits périmés ?` : 'Jeter ce produit périmé ?',
      'Ils seront retirés de la liste.',
      'Jeter',
      () => {
        recordLog(expired.map((i) => makeEntry(i, i.quantity, 'thrown', makeId())));
        const ids = new Set(expired.map((i) => i.id));
        void persist(itemsRef.current.filter((i) => !ids.has(i.id)));
      },
    );
  };

  const importBackup = async (data: { items: FoodItem[]; shopping: ShoppingItem[]; log: LogEntry[] }) => {
    const it = mergeById(itemsRef.current, data.items);
    const sh = mergeById(shoppingRef.current, data.shopping);
    const lg = mergeById(logRef.current, data.log);
    if (it.added > 0) await persist(it.merged);
    if (sh.added > 0) persistShopping(sh.merged);
    if (lg.added > 0) {
      logRef.current = lg.merged.slice(0, 500);
      setLog(logRef.current);
      void saveLog(logRef.current);
    }
    return { items: it.added, shopping: sh.added };
  };

  const handleDelete = async (item: FoodItem) => {
    await persist(items.filter((i) => i.id !== item.id));
    setMode({ type: 'list' });
  };

  const addToShopping = (labels: string[]) => {
    const pending = new Set(shopping.filter((s) => !s.done).map((s) => s.name.toLowerCase()));
    const toAdd: ShoppingItem[] = labels
      .filter((l) => !pending.has(l.toLowerCase()))
      .map((name) => ({ id: makeId(), name, done: false, createdAt: Date.now() }));

    if (toAdd.length === 0) {
      notify('Déjà dans la liste', 'Ces produits sont déjà dans votre liste de courses.');
      return;
    }
    persistShopping([...toAdd, ...shopping]);
    notify('Liste de courses', `${toAdd.length} produit${toAdd.length > 1 ? 's' : ''} ajouté${toAdd.length > 1 ? 's' : ''}.`);
  };

  // --- Compte --------------------------------------------------------------------
  const handleSignOut = () => {
    confirmAction(
      'Se déconnecter ?',
      'Vos produits restent dans votre compte. Cet appareil sera vidé et les retrouvera à la prochaine connexion.',
      'Se déconnecter',
      () => {
        void (async () => {
          userRef.current = null; // coupe tout envoi ou réception de données pendant la déconnexion
          spaceRef.current = null;
          await logOut().catch(() => {});
          await setMergePending(false);
          await clearLocalData();
          setMode({ type: 'list' });
        })();
      },
      false,
    );
  };

  const handleDeleteAccount = async (password?: string) => {
    await deleteAccount(password);
    userRef.current = null;
    spaceRef.current = null;
    await setMergePending(false);
    await clearLocalData();
    setMode({ type: 'list' });
    notify('Compte supprimé', 'Votre compte et vos données en ligne ont été supprimés.');
  };

  // --- Foyer ---------------------------------------------------------------------
  const requireUser = (): User => {
    const u = userRef.current;
    if (!u) throw { code: 'app/not-signed-in' };
    return u;
  };

  /** Les produits de cet appareil sont ajoutés au nouvel espace au redémarrage de la synchronisation. */
  const switchSpace = async (action: () => Promise<unknown>) => {
    await setMergePending(true);
    try {
      await action();
    } catch (e) {
      await setMergePending(false);
      throw e;
    }
    setSyncNonce((n) => n + 1);
  };

  const handleCreateHousehold = () => {
    const u = requireUser();
    return switchSpace(() => createHousehold(u.uid, memberLabel(u)));
  };
  const handleJoinHousehold = (code: string) => {
    const u = requireUser();
    return switchSpace(() => joinHousehold(u.uid, memberLabel(u), code));
  };
  const handleLeaveHousehold = (h: Household) => {
    const u = requireUser();
    leavingRef.current = true;
    return switchSpace(() => leaveHousehold(u.uid, h)).finally(() => {
      leavingRef.current = false;
    });
  };
  const handleRemoveMember = (h: Household, uid: string) => removeMember(h, uid);
  const handleRegenerateCode = (h: Household) => regenerateCode(h);

  const hideBanner = () => {
    setBannerHidden(true);
    void dismissBanner();
  };

  if (!loaded) return null;

  const topPadding = Platform.OS === 'android' ? (RNStatusBar.currentHeight ?? 0) : 0;
  const screen = (child: React.ReactNode) => (
    <SafeAreaView style={[styles.root, { backgroundColor: theme.bg, paddingTop: topPadding }]}>
      <StatusBar style="auto" />
      <View style={[styles.column, width >= WIDE_BREAKPOINT && mode.type === 'list' && { maxWidth: WIDE_MAX_WIDTH }]}>{child}</View>
    </SafeAreaView>
  );

  if (mode.type === 'scan') {
    return (
      <>
        <StatusBar style="light" />
        <ScannerScreen
          onScanned={(barcode) => setMode({ type: 'add', barcode })}
          onManual={() => setMode({ type: 'add' })}
          onClose={() => setMode({ type: 'list' })}
        />
      </>
    );
  }

  if (mode.type === 'recipe') {
    return screen(
      <RecipeDetailScreen
        recipeId={mode.id}
        items={items}
        onAddToShopping={addToShopping}
        onBack={() => setMode({ type: 'list' })}
      />,
    );
  }

  if (mode.type === 'data') {
    return screen(
      <DataScreen
        log={log}
        getBackup={() => buildBackup(itemsRef.current, shoppingRef.current, logRef.current)}
        onImport={importBackup}
        onClearLog={() => {
          logRef.current = [];
          setLog([]);
          void saveLog([]);
        }}
        onBack={() => setMode({ type: 'list' })}
      />,
    );
  }

  if (mode.type === 'allergies') {
    return screen(
      <AllergiesScreen
        selected={allergies}
        traces={allergyTraces}
        onTraces={(on) => {
          setAllergyTraces(on);
          void saveTraces(on);
        }}
        onChange={(next) => {
          setAllergies(next);
          void saveAllergies(next);
        }}
        onBack={() => setMode({ type: 'list' })}
      />,
    );
  }

  if (mode.type === 'reminders') {
    return screen(<RemindersScreen onBack={() => setMode({ type: 'list' })} />);
  }

  if (mode.type === 'produce') {
    return screen(<ProduceScreen onAdd={(e) => void handleAddProduce(e)} onClose={() => setMode({ type: 'list' })} />);
  }

  if (mode.type === 'add') {
    const editing = mode.editing;
    // Le formulaire est seulement masqué (pas démonté) pendant la lecture de « Bon à savoir » :
    // rien de ce qui a été saisi n'est perdu.
    return screen(
      <>
        <View style={{ flex: 1, display: infoTab ? 'none' : 'flex' }}>
          <AddItemScreen
            barcode={mode.barcode}
            editing={editing}
            defaultLocation={tab === 'placard' ? 'placard' : 'frigo'}
            onSave={(data) => void handleSave(data)}
            onDelete={editing ? () => void handleDelete(editing) : undefined}
            onCancel={() => setMode({ type: 'list' })}
            onOpenInfo={(t) => setInfoTab(t ?? 'dates')}
            allergies={allergies}
            allergyTraces={allergyTraces}
          />
        </View>
        {infoTab && <InfoScreen initialTab={infoTab} onClose={() => setInfoTab(null)} />}
      </>,
    );
  }

  if (mode.type === 'account') {
    return screen(
      <AccountScreen
        user={user}
        sync={sync}
        syncDetail={syncDetail}
        household={household}
        onCreateHousehold={handleCreateHousehold}
        onJoinHousehold={handleJoinHousehold}
        onLeaveHousehold={handleLeaveHousehold}
        onRemoveMember={handleRemoveMember}
        onRegenerateCode={handleRegenerateCode}
        onBack={() => setMode({ type: 'list' })}
        onPrivacy={() => setMode({ type: 'privacy', from: 'account' })}
        onAuthStart={() => setMergePending(true)}
        onAuthFail={() => setMergePending(false)}
        onSignedIn={() => setMode({ type: 'list' })}
        onSignOut={handleSignOut}
        onDeleteAccount={handleDeleteAccount}
      />,
    );
  }

  if (mode.type === 'privacy') {
    const from = mode.from;
    return screen(<PrivacyScreen onBack={() => setMode(from === 'account' ? { type: 'account' } : { type: 'list' })} />);
  }

  if (infoTab) {
    return screen(<InfoScreen initialTab={infoTab} onClose={() => setInfoTab(null)} />);
  }

  const count = (loc: Location) => items.filter((i) => i.location === loc).length;
  const toBuy = shopping.filter((s) => !s.done).length;

  const urgent = { expired: expiredItems(items), soon: expiringItems(items, 3) };
  const inStock = tab === 'frigo' || tab === 'placard';
  const navItems: { key: string; label: string; icon: 'tonight' | 'fridge' | 'recipes' | 'cart'; badge?: number }[] = [
    { key: 'accueil', label: 'Ce soir', icon: 'tonight' },
    { key: 'stock', label: 'Stock', icon: 'fridge', badge: items.length },
    { key: 'recettes', label: 'Recettes', icon: 'recipes' },
    { key: 'courses', label: 'Courses', icon: 'cart', badge: toBuy },
  ];
  const narrow = width < 460;
  const syncDot: Record<SyncStatus, string> = {
    off: theme.muted,
    syncing: theme.warn,
    ok: theme.ok,
    offline: theme.muted,
    error: theme.danger,
  };
  const inventoryTab = tab === 'frigo' || tab === 'placard';

  return screen(
    <>
      <View style={styles.headerRow}>
        <Text display style={[styles.header, { color: theme.text }]}>
          Croqu<Text display style={{ color: theme.primary }}>’</Text>Vite
        </Text>
        <View style={styles.headerActions}>
        <Pressable
          onPress={() => setInfoTab('dates')}
          accessibilityRole="button"
          accessibilityLabel="Bon à savoir : dates et Nutri-Score"
          hitSlop={8}
          style={({ pressed }) => [
            styles.infoBtn,
            { backgroundColor: theme.card, borderColor: theme.border, opacity: pressed ? 0.7 : 1 },
          ]}
        >
          <View style={[styles.infoGlyph, { backgroundColor: theme.primary }]}>
            <Text style={[styles.infoGlyphText, { color: theme.onPrimary }]}>i</Text>
          </View>
          {!narrow && <Text style={{ color: theme.text, fontWeight: '700', fontSize: 13 }}>Guide</Text>}
        </Pressable>
        {firebaseConfigured && (
          <Pressable
            onPress={() => setMode({ type: 'account' })}
            accessibilityLabel={user ? 'Mon compte' : 'Se connecter'}
            style={[styles.account, { backgroundColor: user ? theme.card : theme.primary }]}
          >
            {user ? <View style={[styles.dot, { backgroundColor: syncDot[sync] }]} /> : null}
            <Text style={{ color: user ? theme.text : theme.onPrimary, fontWeight: '700', fontSize: 13 }}>
              {user ? SYNC_LABEL[sync] : 'Se connecter'}
            </Text>
          </Pressable>
        )}
        </View>
      </View>

      {firebaseConfigured && !user && !bannerHidden && (inventoryTab || tab === 'accueil') && (
        <View style={[styles.banner, { backgroundColor: theme.primarySoft }]}>
          <View style={{ flex: 1, gap: 2 }}>
            <Text display style={{ color: theme.text, fontWeight: '700', fontSize: 16 }}>
              Retrouvez vos produits partout
            </Text>
            <Text style={{ color: theme.muted, fontSize: 13, lineHeight: 18 }}>
              Un compte gratuit synchronise votre frigo entre votre téléphone et votre ordinateur.
            </Text>
            <Pressable onPress={() => setMode({ type: 'account' })} hitSlop={8}>
              <Text style={{ color: theme.primary, fontWeight: '700', marginTop: 4 }}>Créer mon compte</Text>
            </Pressable>
          </View>
          <Pressable onPress={hideBanner} accessibilityLabel="Masquer" hitSlop={10}>
            <Text style={{ color: theme.muted, fontSize: 16 }}>✕</Text>
          </Pressable>
        </View>
      )}

      <View style={{ flex: 1, paddingTop: 8 }}>
        {tab === 'accueil' ? (
          <HomeScreen
            items={items}
            toBuy={toBuy}
            onOpenRecipe={(id) => setMode({ type: 'recipe', id })}
            onGo={(t) => setTab(t)}
            onDiscardExpired={discardExpired}
            onScan={() => setMode({ type: 'scan' })}
            onGuide={() => setInfoTab('dates')}
            onReminders={() => setMode({ type: 'reminders' })}
            onAllergies={() => setMode({ type: 'allergies' })}
            onData={() => setMode({ type: 'data' })}
            onPrivacy={() => setMode({ type: 'privacy', from: 'list' })}
          />
        ) : tab === 'recettes' ? (
          <RecipesScreen items={items} onOpen={(id) => setMode({ type: 'recipe', id })} />
        ) : tab === 'courses' ? (
          <ShoppingScreen items={shopping} onChange={persistShopping} />
        ) : (
          <InventoryScreen
            items={items.filter((i) => i.location === tab)}
            emptyText={
              tab === 'frigo'
                ? 'Votre frigo est vide. Scannez un produit pour commencer.'
                : 'Rien en dehors du frigo pour le moment (placard, fruits, conserves…). Scannez un produit pour commencer.'
            }
            onEdit={(item) => setMode({ type: 'add', editing: item })}
            onUse={(item, qty, reason) => void handleUse(item, qty, reason)}
            hideSummary
            allergies={allergies}
            allergyTraces={allergyTraces}
            header={
              <View style={{ gap: 10, marginBottom: 6 }}>
                <View style={[styles.seg, { backgroundColor: theme.fill }]} accessibilityRole="tablist">
                  {(['frigo', 'placard'] as const).map((loc) => {
                    const on = tab === loc;
                    return (
                      <Pressable
                        key={loc}
                        onPress={() => setTab(loc)}
                        accessibilityRole="tab"
                        accessibilityState={{ selected: on }}
                        style={[styles.segBtn, on && { backgroundColor: theme.card }]}
                      >
                        <Text style={{ color: on ? theme.text : theme.muted, fontWeight: '700', fontSize: 14 }}>
                          {loc === 'frigo' ? 'Frigo' : 'Hors frigo'} · {count(loc)}
                        </Text>
                      </Pressable>
                    );
                  })}
                </View>
                <View style={styles.actions}>
                  <Button title="Saisir à la main" variant="secondary" onPress={() => setMode({ type: 'add' })} style={{ flex: 1 }} />
                  <Button title="À l’unité" variant="secondary" onPress={() => setMode({ type: 'produce' })} style={{ flex: 1 }} />
                </View>
                <UrgentBanner expired={urgent.expired} soon={urgent.soon} onDiscard={discardExpired} onOpenRecipes={() => setTab('recettes')} />
              </View>
            }
          />
        )}
      </View>

      <BottomNav
        items={navItems}
        active={inStock ? 'stock' : tab}
        onChange={(k) => setTab(k === 'stock' ? (tab === 'placard' ? 'placard' : 'frigo') : (k as Tab))}
        onScan={() => setMode({ type: 'scan' })}
      />
    </>,
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  column: { flex: 1, width: '100%', maxWidth: MAX_WIDTH, alignSelf: 'center' },
  headerRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 20, paddingTop: 14, paddingBottom: 6 },
  brand: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  logo: { width: 38, height: 38, borderRadius: 13, alignItems: 'center', justifyContent: 'center' },
  header: { fontSize: 28, fontWeight: '700', letterSpacing: -0.5 },
  headerActions: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  infoBtn: { flexDirection: 'row', alignItems: 'center', gap: 7, borderRadius: radius.pill, borderWidth: StyleSheet.hairlineWidth, paddingLeft: 6, paddingRight: 12, paddingVertical: 6, minHeight: 36 },
  infoGlyph: { width: 22, height: 22, borderRadius: 11, alignItems: 'center', justifyContent: 'center' },
  infoGlyphText: { fontSize: 13, fontWeight: '900', fontStyle: 'italic', fontFamily: Platform.select({ ios: 'Georgia', android: 'serif', default: 'Georgia, serif' }) },
  account: { flexDirection: 'row', alignItems: 'center', gap: 8, borderRadius: radius.pill, paddingHorizontal: 14, paddingVertical: 9 },
  dot: { width: 8, height: 8, borderRadius: 4 },
  tabs: { flexDirection: 'row', marginHorizontal: 16, borderBottomWidth: StyleSheet.hairlineWidth },
  tab: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 5, paddingVertical: 13, borderBottomWidth: 3, marginBottom: -StyleSheet.hairlineWidth },
  tabNarrow: { gap: 3 },
  badgeNarrow: { minWidth: 18, height: 18, borderRadius: 9, paddingHorizontal: 4 },
  badge: { minWidth: 20, height: 20, borderRadius: 10, paddingHorizontal: 5, alignItems: 'center', justifyContent: 'center' },
  banner: { flexDirection: 'row', alignItems: 'flex-start', gap: 12, marginHorizontal: 16, marginTop: 12, padding: 16, borderRadius: radius.sheet },
  actions: { flexDirection: 'row', gap: 8 },
  seg: { flexDirection: 'row', borderRadius: radius.control, padding: 4 },
  segBtn: { flex: 1, alignItems: 'center', paddingVertical: 10, borderRadius: radius.control - 4 },
  dockWrap: { position: 'absolute', left: 0, right: 0, bottom: 0, paddingHorizontal: 16, paddingTop: 10, paddingBottom: 12, alignItems: 'stretch' },
  dock: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    padding: 8,
    borderRadius: radius.sheet + 4,
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 1,
    shadowRadius: 24,
    elevation: 10,
  },
  legal: { flexDirection: 'row', alignItems: 'center', gap: 10, alignSelf: 'center', paddingTop: 10 },
});
