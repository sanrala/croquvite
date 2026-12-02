import DateTimePicker, { DateTimePickerEvent } from '@react-native-community/datetimepicker';
import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Image,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  TextInput,
  View,
} from 'react-native';
import { Text } from '../components/Text';
import { AllergenAlert } from '../components/AllergenAlert';
import { alertsFor, AllergenKey, hasAllergenData } from '../allergens';
import { Button } from '../components/Button';
import { NutriScoreBadge } from '../components/NutriScoreBadge';
import type { InfoTab } from './InfoScreen';
import { confirmAction, notify } from '../dialog';
import { addDays, formatFR, parseISODate, startOfToday, toISODate } from '../dates';
import { lookupBarcode, NutriScore } from '../openFoodFacts';
import { offerCalendarFile } from '../calendarFile';
import { guessKind, ProductKind } from '../productKind';
import { produceEmoji } from '../produce';
import { buildReminderIcs, icsFileName, REMINDER_DAYS } from '../reminderLogic';
import { effectiveExpiry } from '../openingLogic';
import { guessCategory, suggestExpiryDays, suggestOpenedDays } from '../shelfLife';
import { getKnownProduct } from '../storage';
import { fonts, MAX_WIDTH, radius, useTheme } from '../theme';
import { CATEGORY_EMOJI, CATEGORY_LABEL, Category, FoodItem, Location, LOCATION_LABEL } from '../types';

export interface ItemFormData {
  name: string;
  brand?: string;
  barcode?: string;
  imageUrl?: string;
  category: Category;
  categoryManual?: boolean;
  categoryTags: string[];
  kind?: ProductKind;
  /** Nutri-Score Open Food Facts (A à E), absent si non noté. */
  nutriscore?: NutriScore;
  reminderDate?: string;
  allergens?: string[];
  ingredients?: string;
  openedAt?: string;
  afterOpeningDays?: number;
  /** Date imprimée sur l'emballage (si expiryDate a été raccourcie par l'ouverture). */
  printedExpiry?: string;
  quantity: number;
  location: Location;
  expiryDate: string;
}

interface Props {
  barcode?: string;
  editing?: FoodItem;
  defaultLocation: Location;
  onSave: (data: ItemFormData) => void;
  onDelete?: () => void;
  onCancel: () => void;
  /** Ouvre la page « Bon à savoir » (dates et Nutri-Score). */
  onOpenInfo?: (tab?: InfoTab) => void;
  /** Allergies cochées dans les réglages. */
  allergies?: AllergenKey[];
  /** Signaler aussi les traces (« peut contenir »). */
  allergyTraces?: boolean;
}

type LookupState = 'idle' | 'loading' | 'found' | 'notfound';

/** Sélecteur de date : champ HTML sur le web, sélecteurs natifs sur iOS et Android. */
function DateField({ value, onChange, min, max }: { value: Date; onChange: (d: Date) => void; min?: Date; max?: Date }) {
  const theme = useTheme();
  const [show, setShow] = useState(false);

  if (Platform.OS === 'web') {
    return React.createElement('input', {
      type: 'date',
      value: toISODate(value),
      min: min ? toISODate(min) : undefined,
      max: max ? toISODate(max) : undefined,
      onChange: (e: React.ChangeEvent<HTMLInputElement>) => {
        if (e.target.value) onChange(parseISODate(e.target.value));
      },
      style: {
        minHeight: 52,
        padding: '0 16px',
        fontSize: 16,
        borderRadius: radius.control,
        border: `1px solid ${theme.border}`,
        backgroundColor: theme.card,
        color: theme.text,
        boxSizing: 'border-box',
        width: '100%',
        maxWidth: 260,
      },
    });
  }
  if (Platform.OS === 'ios') {
    return (
      <View style={styles.dateIos}>
        <DateTimePicker
          value={value}
          mode="date"
          display="compact"
          locale="fr-FR"
          minimumDate={min}
          maximumDate={max}
          onChange={(_e: DateTimePickerEvent, selected?: Date) => selected && onChange(selected)}
        />
      </View>
    );
  }
  return (
    <>
      <Pressable
        onPress={() => setShow(true)}
        style={[styles.input, styles.dateButton, { backgroundColor: theme.card, borderColor: theme.border }]}
      >
        <Text style={{ color: theme.text, fontSize: 16 }}>{formatFR(toISODate(value))}</Text>
      </Pressable>
      {show && (
        <DateTimePicker
          value={value}
          mode="date"
          minimumDate={min}
          maximumDate={max}
          onChange={(event: DateTimePickerEvent, selected?: Date) => {
            setShow(false);
            if (event.type === 'set' && selected) onChange(selected);
          }}
        />
      )}
    </>
  );
}

export function AddItemScreen({ barcode, editing, defaultLocation, onSave, onDelete, onCancel, onOpenInfo, allergies = [], allergyTraces = false }: Props) {
  const theme = useTheme();
  const code = editing?.barcode ?? barcode;

  const [name, setName] = useState(editing?.name ?? '');
  const [brand, setBrand] = useState(editing?.brand ?? '');
  const [imageUrl, setImageUrl] = useState<string | undefined>(editing?.imageUrl);
  const [offTags, setOffTags] = useState<string[]>([]);
  const [nutriscore, setNutriscore] = useState<NutriScore | undefined>(editing?.nutriscore);
  const [quantity, setQuantity] = useState(editing?.quantity ?? 1);
  const [location, setLocation] = useState<Location>(editing?.location ?? defaultLocation);
  const [dateTouched, setDateTouched] = useState(Boolean(editing));
  const [date, setDate] = useState<Date>(() =>
    editing
      ? parseISODate(editing.printedExpiry ?? editing.expiryDate)
      : addDays(startOfToday(), suggestExpiryDays('', defaultLocation, 'autre')),
  );
  const [reminder, setReminder] = useState<Date | null>(() =>
    editing?.reminderDate ? parseISODate(editing.reminderDate) : null,
  );
  const [lookup, setLookup] = useState<LookupState>('idle');
  const [ingredients, setIngredients] = useState(editing?.ingredients ?? '');
  const [offAllergens, setOffAllergens] = useState<string[] | undefined>(editing?.allergens);
  const [showIngredients, setShowIngredients] = useState(false);
  const [opened, setOpened] = useState(Boolean(editing?.openedAt));
  const [openDays, setOpenDays] = useState<number | undefined>(editing?.afterOpeningDays);

  const [manualCat, setManualCat] = useState<Category | undefined>(
    editing?.categoryManual ? editing.category : undefined,
  );
  const [showCats, setShowCats] = useState(false);

  const category: Category =
    manualCat ??
    (editing && name.trim() === editing.name
      ? (editing.category ?? guessCategory(name))
      : guessCategory(name, offTags));

  const daysAfterOpening = openDays ?? suggestOpenedDays(name, category);
  const openedAt = opened ? (editing?.openedAt ?? toISODate(startOfToday())) : undefined;
  const finalExpiry = effectiveExpiry(toISODate(date), openedAt, opened ? daysAfterOpening : undefined);
  const alerts = alertsFor({ name, ingredients, allergens: offAllergens }, allergies, allergyTraces);
  const allergenUnverified = allergies.length > 0 && lookup !== 'loading' && !hasAllergenData({ ingredients, allergens: offAllergens });
  const shortened = opened && finalExpiry !== toISODate(date);

  // Date d'expiration suggérée tant que l'utilisateur ne l'a pas choisie lui-même.
  useEffect(() => {
    if (dateTouched) return;
    setDate(addDays(startOfToday(), suggestExpiryDays(name, location, category)));
  }, [name, location, category, dateTouched]);

  // Produit déjà en stock sans ingrédients (scanné avant cette fonction) : on les récupère à l'ouverture de la fiche.
  useEffect(() => {
    if (!editing?.barcode || (editing.ingredients && editing.allergens)) return;
    let cancelled = false;
    setLookup('loading');
    lookupBarcode(editing.barcode).then((info) => {
      if (cancelled) return;
      if (info?.ingredients) setIngredients((prev) => prev || info.ingredients!);
      if (info?.allergens) setOffAllergens((prev) => prev ?? info.allergens);
      setLookup('idle');
    });
    return () => {
      cancelled = true;
    };
  }, [editing]);

  useEffect(() => {
    if (!barcode || editing) return;
    let cancelled = false;

    (async () => {
      setLookup('loading');
      const known = await getKnownProduct(barcode);
      if (cancelled) return;
      if (known) {
        setName((prev) => prev || known.name);
        setBrand(known.brand ?? '');
        setImageUrl(known.imageUrl);
        setOffTags(known.categoryTags ?? []);
        setLookup('found');
        // Produit déjà mémorisé : on récupère son Nutri-Score (et des catégories à jour) en arrière-plan.
        lookupBarcode(barcode).then((info) => {
          if (cancelled || !info) return;
          if (info.nutriscore) setNutriscore(info.nutriscore);
          if (info.ingredients) setIngredients((prev) => prev || info.ingredients!);
          if (info.allergens) setOffAllergens((prev) => prev ?? info.allergens);
          if (info.categoryTags.length > 0) setOffTags(info.categoryTags);
        });
        return;
      }
      const info = await lookupBarcode(barcode);
      if (cancelled) return;
      if (info) {
        setName((prev) => prev || info.name);
        setBrand(info.brand ?? '');
        setImageUrl(info.imageUrl);
        setOffTags(info.categoryTags);
        setNutriscore(info.nutriscore);
        setIngredients((prev) => prev || info.ingredients || '');
        setOffAllergens(info.allergens);
        setLookup('found');
      } else {
        setLookup('notfound');
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [barcode, editing]);

  const chooseDate = (d: Date) => {
    setDate(d);
    setDateTouched(true);
  };

  const addToCalendar = () => {
    const trimmed = name.trim();
    if (!trimmed) {
      notify('Nom manquant', 'Indiquez le nom du produit.');
      return;
    }
    const ics = buildReminderIcs({
      id: editing?.id,
      name: trimmed,
      location,
      expiryDate: finalExpiry,
      reminderDate: reminder ? toISODate(reminder) : undefined,
    });
    offerCalendarFile(icsFileName(trimmed), ics);
  };

  const save = () => {
    const trimmed = name.trim();
    if (!trimmed) {
      notify('Nom manquant', 'Indiquez le nom du produit.');
      return;
    }
    if (reminder) {
      const changed = toISODate(reminder) !== editing?.reminderDate;
      if (changed && reminder < startOfToday()) {
        notify('Rappel déjà passé', 'Choisissez une date de rappel à partir d’aujourd’hui.');
        return;
      }
      if (toISODate(reminder) > finalExpiry) {
        notify('Rappel trop tardif', 'Le rappel doit être au plus tard le jour de l’expiration.');
        return;
      }
    }
    onSave({
      name: trimmed,
      brand: brand.trim() || undefined,
      barcode: code,
      imageUrl,
      category,
      categoryManual: manualCat ? true : undefined,
      categoryTags: offTags,
      kind: guessKind(trimmed, offTags),
      nutriscore,
      ingredients: ingredients.trim() || undefined,
      allergens: offAllergens,
      openedAt,
      afterOpeningDays: opened ? daysAfterOpening : undefined,
      printedExpiry: shortened ? toISODate(date) : undefined,
      reminderDate: reminder ? toISODate(reminder) : undefined,
      quantity,
      location,
      expiryDate: finalExpiry,
    });
  };

  const confirmDelete = () => {
    if (!onDelete) return;
    confirmAction('Supprimer ce produit ?', editing?.name, 'Supprimer', onDelete);
  };

  const inputStyle = [styles.input, { backgroundColor: theme.card, borderColor: theme.border, color: theme.text }];

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView
        style={{ backgroundColor: theme.bg }}
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
      >
        <Text display style={[styles.title, { color: theme.text }]}>
          {editing ? 'Modifier le produit' : 'Nouveau produit'}
        </Text>

        <View style={[styles.hero, { backgroundColor: theme.card }]}>
          {imageUrl ? (
            <Image source={{ uri: imageUrl }} style={styles.photo} resizeMode="contain" />
          ) : (
            <View style={[styles.photo, styles.photoPlaceholder, { backgroundColor: theme.fill }]}>
              <Text style={{ fontSize: 40 }}>{(!code && produceEmoji(name)) || CATEGORY_EMOJI[category]}</Text>
            </View>
          )}
          <View style={{ flex: 1, gap: 4 }}>
            <Text display style={{ color: theme.text, fontSize: 17, fontWeight: '700' }}>
              {CATEGORY_LABEL[category]}
            </Text>
            <Pressable onPress={() => setShowCats((v) => !v)} accessibilityRole="button" accessibilityLabel="Changer la catégorie">
              <Text style={{ color: theme.primary, fontSize: 13, fontWeight: '600' }}>
                {showCats ? 'Fermer' : 'Changer la catégorie'}
              </Text>
            </Pressable>
            {code ? <Text style={{ color: theme.muted, fontSize: 12 }}>Code-barres : {code}</Text> : null}
            {nutriscore ? (
              <Pressable onPress={() => onOpenInfo?.('nutriscore')} disabled={!onOpenInfo} accessibilityRole="button" accessibilityHint="Ouvre l'explication du Nutri-Score">
                <NutriScoreBadge grade={nutriscore} />
              </Pressable>
            ) : null}
            {lookup === 'loading' && <ActivityIndicator size="small" color={theme.primary} style={{ alignSelf: 'flex-start' }} />}
          </View>
        </View>
        {showCats && (
          <View style={styles.catRow}>
            {(Object.keys(CATEGORY_LABEL) as Category[]).map((c) => {
              const on = c === category;
              return (
                <Pressable
                  key={c}
                  onPress={() => {
                    setManualCat(c);
                    setShowCats(false);
                  }}
                  accessibilityRole="button"
                  accessibilityState={{ selected: on }}
                  style={[
                    styles.catChip,
                    { backgroundColor: on ? theme.primary : theme.fill },
                  ]}
                >
                  <Text style={{ color: on ? '#FFFFFF' : theme.text, fontSize: 13, fontWeight: '600' }}>
                    {CATEGORY_EMOJI[c]} {CATEGORY_LABEL[c]}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        )}

        <AllergenAlert alerts={alerts} unverified={allergenUnverified} />

        {lookup === 'found' && !editing && (
          <Text style={{ color: theme.ok }}>Produit reconnu — vérifiez le nom si besoin.</Text>
        )}
        {lookup === 'notfound' && (
          <Text style={{ color: theme.warn }}>
            Produit introuvable (ou hors ligne). Saisissez son nom : il sera mémorisé pour la prochaine fois.
          </Text>
        )}

        <Text style={[styles.label, { color: theme.muted }]}>Nom</Text>
        <TextInput
          style={inputStyle}
          value={name}
          onChangeText={setName}
          placeholder="Ex. Yaourt nature"
          placeholderTextColor={theme.muted}
        />

        <Text style={[styles.label, { color: theme.muted }]}>Marque (facultatif)</Text>
        <TextInput
          style={inputStyle}
          value={brand}
          onChangeText={setBrand}
          placeholder="Ex. Danone"
          placeholderTextColor={theme.muted}
        />

        <Text style={[styles.label, { color: theme.muted }]}>Emplacement</Text>
        <View style={styles.row}>
          {(Object.keys(LOCATION_LABEL) as Location[]).map((loc) => (
            <Button
              key={loc}
              title={LOCATION_LABEL[loc]}
              variant={location === loc ? 'primary' : 'secondary'}
              onPress={() => setLocation(loc)}
              style={{ flex: 1 }}
            />
          ))}
        </View>

        <Text style={[styles.label, { color: theme.muted }]}>Quantité</Text>
        <View style={styles.row}>
          <Button title="−" variant="secondary" onPress={() => setQuantity((q) => Math.max(1, q - 1))} style={styles.stepper} />
          <Text style={[styles.qty, { color: theme.text }]}>{quantity}</Text>
          <Button title="+" variant="secondary" onPress={() => setQuantity((q) => q + 1)} style={styles.stepper} />
        </View>

        <Text style={[styles.label, { color: theme.muted }]}>Date d’expiration</Text>
        <DateField value={date} onChange={chooseDate} />
        {!dateTouched && (
          <Text style={[styles.hintLabel, { color: theme.muted }]}>
            Date suggérée d’après le type de produit — remplacez-la par celle de l’emballage.
          </Text>
        )}
        {onOpenInfo ? (
          <Pressable
            onPress={() => onOpenInfo('dates')}
            accessibilityRole="button"
            style={({ pressed }) => [
              styles.infoCard,
              { backgroundColor: theme.primarySoft, borderColor: theme.primary, opacity: pressed ? 0.8 : 1 },
            ]}
          >
            <Text style={styles.infoIcon}>💡</Text>
            <View style={{ flex: 1, gap: 2 }}>
              <Text style={{ color: theme.text, fontSize: 15, fontWeight: '800' }}>
                « Jusqu’au » ou « de préférence » ?
              </Text>
              <Text style={{ color: theme.muted, fontSize: 13, lineHeight: 18 }}>
                L’un est un risque pour la santé, l’autre non. Touchez pour savoir lequel.
              </Text>
            </View>
            <Text style={{ color: theme.primary, fontSize: 22, fontWeight: '800' }}>›</Text>
          </Pressable>
        ) : null}

        <Text style={[styles.label, { color: theme.muted }]}>Après ouverture</Text>
        <View style={styles.row}>
          <Button title="Fermé" variant={opened ? 'secondary' : 'primary'} onPress={() => setOpened(false)} style={{ flex: 1 }} />
          <Button title="Déjà ouvert" variant={opened ? 'primary' : 'secondary'} onPress={() => setOpened(true)} style={{ flex: 1 }} />
        </View>
        {opened ? (
          <>
            <Text style={[styles.hintLabel, { color: theme.muted }]}>À consommer dans les… (voir la mention « après ouverture » de l’emballage)</Text>
            <View style={styles.row}>
              <Button title="−" variant="secondary" onPress={() => setOpenDays(Math.max(1, daysAfterOpening - 1))} style={styles.stepper} />
              <Text style={[styles.qty, { color: theme.text }]}>{daysAfterOpening} j</Text>
              <Button title="+" variant="secondary" onPress={() => setOpenDays(Math.min(365, daysAfterOpening + 1))} style={styles.stepper} />
            </View>
            <Text style={[styles.hintLabel, { color: shortened ? theme.warn : theme.muted }]}>
              {shortened
                ? `Ouvert aujourd’hui : à consommer avant le ${formatFR(finalExpiry)} (au lieu du ${formatFR(toISODate(date))}).`
                : `La date de l’emballage (${formatFR(toISODate(date))}) arrive avant : elle reste la limite.`}
            </Text>
          </>
        ) : (
          <Text style={[styles.hintLabel, { color: theme.muted }]}>
            Si le produit est déjà entamé, indiquez-le : la date limite sera raccourcie en conséquence.
          </Text>
        )}

        <Text style={[styles.label, { color: theme.muted }]}>Rappel</Text>
        {reminder ? (
          <>
            <DateField value={reminder} onChange={setReminder} min={startOfToday()} max={date} />
            <Text style={[styles.hintLabel, { color: theme.muted }]}>Vous serez prévenu ce jour-là à 9 h.</Text>
            <Button title="Revenir aux rappels automatiques" variant="secondary" onPress={() => setReminder(null)} />
          </>
        ) : (
          <>
            <Text style={[styles.hintLabel, { color: theme.muted }]}>
              Rappels automatiques à 9 h : {REMINDER_DAYS[location].map((d) => (d === 1 ? 'la veille' : `${d} jours avant`)).join(' et ')}.
            </Text>
            <Button
              title="Choisir une date de rappel"
              variant="secondary"
              onPress={() => setReminder(date > startOfToday() ? addDays(date, -1) : startOfToday())}
            />
          </>
        )}
        {Platform.OS === 'web' && (
          <>
            <Button title="Ajouter à mon calendrier (iPhone, ordinateur)" variant="secondary" onPress={addToCalendar} />
            <Text style={[styles.hintLabel, { color: theme.muted }]}>
              Sur iPhone, un site ne peut pas envoyer de notification : le calendrier le fait à votre place, avec une alerte.
            </Text>
          </>
        )}

        <View style={[styles.ingHead, { backgroundColor: theme.card, borderColor: theme.border }]}>
          <Text style={{ color: theme.text, fontSize: 15, fontWeight: '700', flex: 1 }}>Ingrédients</Text>
          <Pressable onPress={() => setShowIngredients((v) => !v)} accessibilityRole="button" hitSlop={10}>
            <Text style={{ color: theme.primary, fontSize: 13, fontWeight: '600' }}>
              {showIngredients ? 'Terminé' : ingredients ? 'Modifier' : 'Ajouter'}
            </Text>
          </Pressable>
        </View>
        {showIngredients ? (
          <TextInput
            style={[...inputStyle, styles.ingInput]}
            value={ingredients}
            onChangeText={setIngredients}
            multiline
            placeholder="Recopiez-les depuis l’emballage si besoin"
            placeholderTextColor={theme.muted}
          />
        ) : ingredients ? (
          <Text style={{ color: theme.text, fontSize: 14, lineHeight: 20 }} selectable>
            {ingredients}
          </Text>
        ) : (
          <Text style={[styles.hintLabel, { color: theme.muted }]}>
            {lookup === 'loading'
              ? 'Recherche des ingrédients…'
              : code
                ? 'Pas d’ingrédients dans Open Food Facts pour ce produit.'
                : 'Facultatif : touchez « Ajouter » pour les saisir.'}
          </Text>
        )}

        <View style={styles.actions}>
          <Button title="Enregistrer" onPress={save} />
          <Button title="Annuler" variant="secondary" onPress={onCancel} />
          {editing && onDelete ? <Button title="Supprimer" variant="danger" onPress={confirmDelete} /> : null}
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  catRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  catChip: { paddingHorizontal: 12, paddingVertical: 8, borderRadius: 999 },
  content: { padding: 20, gap: 8, paddingBottom: 56, width: '100%', maxWidth: MAX_WIDTH, alignSelf: 'center' },
  title: { fontSize: 28, fontWeight: '800', letterSpacing: -0.4, marginBottom: 8 },
  hero: { flexDirection: 'row', alignItems: 'center', gap: 16, padding: 14, borderRadius: radius.sheet },
  photo: { width: 88, height: 88, borderRadius: radius.thumb + 2 },
  photoPlaceholder: { alignItems: 'center', justifyContent: 'center' },
  label: { fontSize: 14, fontWeight: '700', marginTop: 16, marginBottom: 2 },
  hintLabel: { fontSize: 13, lineHeight: 18 },
  input: { borderWidth: 1, borderRadius: radius.control, paddingHorizontal: 16, minHeight: 52, fontSize: 16, fontFamily: fonts.body },
  row: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  stepper: { width: 56, paddingHorizontal: 0 },
  qty: { fontSize: 26, fontWeight: '800', minWidth: 48, textAlign: 'center', fontFamily: fonts.display },
  dateIos: { alignItems: 'flex-start' },
  dateButton: { justifyContent: 'center' },
  actions: { marginTop: 28, gap: 10 },
  infoCard: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 14, marginTop: 8, borderRadius: radius.sheet, borderWidth: 1 },
  infoIcon: { fontSize: 26 },
  ingHead: { flexDirection: 'row', alignItems: 'center', padding: 14, marginTop: 16, borderRadius: radius.control, borderWidth: 1 },
  ingInput: { minHeight: 110, paddingTop: 12, textAlignVertical: 'top' },
});
