import React, { useEffect, useMemo, useState } from 'react';
import { Image, Pressable, ScrollView, StyleSheet, useWindowDimensions, View } from 'react-native';
import { Button } from '../components/Button';
import { RecipeArt } from '../components/RecipeArt';
import { Scrim } from '../components/Scrim';
import { Text } from '../components/Text';
import { daysUntil } from '../dates';
import { produceEmoji } from '../produce';
import { RecipeSuggestion, suggestRecipes } from '../recipes';
import { radius, urgencyColor, useTheme, WIDE_BREAKPOINT } from '../theme';
import { CATEGORY_EMOJI, FoodItem } from '../types';
import { expiredItems, expiringItems } from '../wasteLogic';

interface Props {
  items: FoodItem[];
  toBuy: number;
  onOpenRecipe: (id: string) => void;
  onGo: (tab: 'frigo' | 'placard' | 'courses' | 'recettes') => void;
  onDiscardExpired: () => void;
  onScan: () => void;
  onGuide: () => void;
  onReminders: () => void;
  onAllergies: () => void;
  onData: () => void;
  onPrivacy: () => void;
}

/** « Ce soir » : une recette à cuisiner avec ce qu'il y a dans le frigo et le placard, et l'état du stock en un coup d'œil. */
export function HomeScreen({ items, toBuy, onOpenRecipe, onGo, onDiscardExpired, onScan, onGuide, onReminders, onAllergies, onData, onPrivacy }: Props) {
  const theme = useTheme();
  const { width } = useWindowDimensions();
  const wide = width >= WIDE_BREAKPOINT;
  const [idx, setIdx] = useState(0);

  const suggestions = useMemo<RecipeSuggestion[]>(() => {
    const all = suggestRecipes(items, 40);
    // Les recettes complètes d'abord, puis celles à qui il manque peu ; l'ordre interne suit le score (produits à finir en premier).
    return [...all.filter((s) => s.missing.length === 0), ...all.filter((s) => s.missing.length > 0)].slice(0, 9);
  }, [items]);

  useEffect(() => {
    if (idx >= suggestions.length) setIdx(0);
  }, [suggestions.length, idx]);

  const pick = suggestions[idx] ?? suggestions[0];
  const others = suggestions.filter((s) => s !== pick).slice(0, 6);
  const expired = useMemo(() => expiredItems(items), [items]);
  const soon = useMemo(() => expiringItems(items, 3), [items]);
  const frigoCount = items.filter((i) => i.location === 'frigo').length;
  const pantryCount = items.length - frigoCount;

  // Le produit le plus pressé que la recette utilise : c'est lui qu'on met en avant sur le macaron de date.
  const urgentItem = pick
    ? pick.urgentItems.map((n) => items.find((i) => i.name === n)).filter((i): i is FoodItem => !!i).sort((a, b) => a.expiryDate.localeCompare(b.expiryDate))[0]
    : undefined;
  const urgentDays = urgentItem ? daysUntil(urgentItem.expiryDate) : undefined;

  const hero = pick ? (
    <View>
      <View style={[styles.hero, { backgroundColor: theme.chrome }]}>
        <RecipeArt recipe={pick.recipe} variant="hero" radius={0} />
        <Scrim height={190} />

        <View style={[styles.sticker, { backgroundColor: theme.accent }]}>
          {urgentItem && urgentDays !== undefined ? (
            <>
              <Text style={{ color: theme.onAccent, fontSize: 11, fontWeight: '700' }} numberOfLines={1}>
                À finir : {urgentItem.name.split(' ')[0]}
              </Text>
              <Text display style={{ color: theme.onAccent, fontSize: 26, fontWeight: '800', lineHeight: 28 }}>
                {urgentDays === 0 ? 'Auj.' : `J-${urgentDays}`}
              </Text>
            </>
          ) : (
            <Text display style={{ color: theme.onAccent, fontSize: 18, fontWeight: '800' }}>Ce soir</Text>
          )}
        </View>

        {suggestions.length > 1 ? (
          <Pressable
            onPress={() => setIdx((i) => (i + 1) % suggestions.length)}
            accessibilityRole="button"
            accessibilityLabel="Changer de plat"
            style={styles.swap}
          >
            <Text style={{ color: '#FFFFFF', fontSize: 13, fontWeight: '700' }}>Autre plat</Text>
          </Pressable>
        ) : null}

        <View style={styles.caption}>
          <Text display style={styles.heroTitle} accessibilityRole="header" numberOfLines={2}>
            {pick.recipe.title}
          </Text>
          <View style={styles.metaRow}>
            <Text style={{ color: '#FFFFFF', fontSize: 14, fontWeight: '600' }}>
              {pick.recipe.minutes} min · {pick.recipe.servings} pers.
            </Text>
            <View style={[styles.status, { backgroundColor: pick.missing.length === 0 ? theme.ok : '#FFFFFF' }]}>
              <Text style={{ color: pick.missing.length === 0 ? '#FFFFFF' : '#7A3B00', fontSize: 12, fontWeight: '800' }} numberOfLines={1}>
                {pick.missing.length === 0 ? 'Tout est là' : `Il manque ${pick.missing.length}`}
              </Text>
            </View>
          </View>
        </View>
      </View>

      <Button title="Je cuisine ça" onPress={() => onOpenRecipe(pick.recipe.id)} style={styles.cta} />
      {pick.missing.length > 0 ? (
        <Text style={{ color: theme.muted, fontSize: 13, textAlign: 'center', marginTop: 10 }}>
          À acheter : {pick.missing.slice(0, 3).join(', ')}
          {pick.missing.length > 3 ? '…' : ''}
        </Text>
      ) : null}
    </View>
  ) : (
    <View>
      <View style={[styles.hero, { backgroundColor: theme.chrome, alignItems: 'center', justifyContent: 'center', padding: 24, gap: 10 }]}>
        <Text style={{ fontSize: 52 }}>🧺</Text>
        <Text display style={[styles.heroTitle, { textAlign: 'center' }]}>
          {items.length === 0 ? 'Ton frigo est vide' : 'Pas encore d’idée de plat'}
        </Text>
        <Text style={{ color: theme.chromeMuted, fontSize: 14, textAlign: 'center', lineHeight: 20 }}>
          {items.length === 0
            ? 'Scanne ton premier produit pour voir ce que tu peux cuisiner.'
            : 'Ajoute des œufs, des pâtes, des légumes ou du fromage pour obtenir des recettes.'}
        </Text>
      </View>
      <Button title="Scanner un produit" onPress={onScan} style={styles.cta} />
    </View>
  );

  const stat = (big: string, label: string, onPress: () => void, last?: boolean) => (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={`${label} : ${big}`}
      style={[styles.stat, !last && { borderRightWidth: StyleSheet.hairlineWidth, borderRightColor: theme.border }]}
    >
      <Text display style={{ color: theme.text, fontSize: 30, fontWeight: '700', lineHeight: 34 }}>{big}</Text>
      <Text style={{ color: theme.muted, fontSize: 12, fontWeight: '600' }}>{label}</Text>
    </Pressable>
  );

  const side = (
    <View style={{ gap: 20 }}>
      <View style={[styles.strip, { backgroundColor: theme.card }]}>
        {stat(String(frigoCount), 'au frigo', () => onGo('frigo'))}
        {stat(String(pantryCount), 'hors frigo', () => onGo('placard'))}
        {stat(String(toBuy), 'à acheter', () => onGo('courses'), true)}
      </View>

      {expired.length > 0 && (
        <View style={[styles.alert, { backgroundColor: theme.dangerSoft, borderLeftColor: theme.danger }]}>
          <Text display style={{ color: theme.danger, fontSize: 17, fontWeight: '700' }}>
            Trop tard : {expired.length} produit{expired.length > 1 ? 's' : ''} périmé{expired.length > 1 ? 's' : ''}
          </Text>
          <Text style={{ color: theme.text, fontSize: 14, lineHeight: 20 }}>
            {expired.slice(0, 3).map((i) => i.name).join(', ')}
            {expired.length > 3 ? ` et ${expired.length - 3} autre${expired.length - 3 > 1 ? 's' : ''}` : ''}. Pense à {expired.length > 1 ? 'les' : 'le'} jeter.
          </Text>
          <Button title={expired.length > 1 ? `Jeter les ${expired.length}` : 'Jeter'} variant="danger" onPress={onDiscardExpired} />
        </View>
      )}

      {soon.length > 0 && (
        <View>
          <Text display style={[styles.h, { color: theme.text }]}>À finir en premier</Text>
          {soon.slice(0, 4).map((it) => {
            const n = daysUntil(it.expiryDate);
            const emoji = (!it.barcode && produceEmoji(it.name)) || CATEGORY_EMOJI[it.category ?? 'autre'];
            return (
              <Pressable key={it.id} onPress={() => onGo(it.location)} style={[styles.row, { borderBottomColor: theme.border }]}>
                <View style={[styles.rowThumb, { backgroundColor: theme.fill }]}>
                  {it.imageUrl ? <Image source={{ uri: it.imageUrl }} style={{ width: 34, height: 34 }} resizeMode="contain" /> : <Text style={{ fontSize: 22 }}>{emoji}</Text>}
                </View>
                <Text style={{ color: theme.text, flex: 1, fontSize: 15, fontWeight: '600' }} numberOfLines={1}>
                  {it.name}
                </Text>
                <Text display style={{ color: urgencyColor(theme, 'soon'), fontWeight: '700', fontSize: 18 }}>
                  {n === 0 ? 'Aujourd’hui' : `J-${n}`}
                </Text>
              </Pressable>
            );
          })}
        </View>
      )}
    </View>
  );

  const ideas =
    others.length > 0 ? (
      <View>
        <View style={styles.ideasHead}>
          <Text display style={[styles.h, { color: theme.text }]}>D’autres idées</Text>
          <Pressable onPress={() => onGo('recettes')} hitSlop={8}>
            <Text style={{ color: theme.primary, fontWeight: '700', fontSize: 14 }}>Tout voir</Text>
          </Pressable>
        </View>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 12, paddingRight: 16 }}>
          {others.map((s) => (
            <Pressable
              key={s.recipe.id}
              onPress={() => onOpenRecipe(s.recipe.id)}
              accessibilityRole="button"
              accessibilityLabel={`Ouvrir la recette ${s.recipe.title}`}
              style={styles.idea}
            >
              <RecipeArt recipe={s.recipe} variant="thumb" radius={18} />
              <Scrim height={86} />
              <Text display style={styles.ideaTitle} numberOfLines={2}>{s.recipe.title}</Text>
            </Pressable>
          ))}
        </ScrollView>
      </View>
    ) : null;

  const legal = (
    <View style={styles.legal}>
      <Pressable onPress={onGuide} hitSlop={8}><Text style={[styles.legalText, { color: theme.muted }]}>Bon à savoir</Text></Pressable>
      <Pressable onPress={onReminders} hitSlop={8}><Text style={[styles.legalText, { color: theme.muted }]}>Rappels</Text></Pressable>
      <Pressable onPress={onAllergies} hitSlop={8}><Text style={[styles.legalText, { color: theme.muted }]}>Allergies</Text></Pressable>
      <Pressable onPress={onData} hitSlop={8}><Text style={[styles.legalText, { color: theme.muted }]}>Stats et sauvegarde</Text></Pressable>
      <Pressable onPress={onPrivacy} hitSlop={8}><Text style={[styles.legalText, { color: theme.muted }]}>Confidentialité</Text></Pressable>
    </View>
  );

  return (
    <ScrollView contentContainerStyle={[styles.content, wide && styles.contentWide]} showsVerticalScrollIndicator={false}>
      {wide ? (
        <View style={{ flexDirection: 'row', gap: 24, alignItems: 'flex-start' }}>
          <View style={{ flex: 1.15, gap: 24 }}>
            {hero}
            {ideas}
          </View>
          <View style={{ flex: 1 }}>{side}</View>
        </View>
      ) : (
        <>
          {hero}
          {side}
          {ideas}
        </>
      )}
      {legal}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: { paddingHorizontal: 16, paddingTop: 6, paddingBottom: 150, gap: 24 },
  contentWide: { paddingHorizontal: 20 },
  hero: { height: 340, borderRadius: 30, overflow: 'hidden' },
  sticker: { position: 'absolute', top: 16, left: 14, paddingHorizontal: 12, paddingVertical: 8, borderRadius: 6, transform: [{ rotate: '-4deg' }], maxWidth: 160 },
  swap: { position: 'absolute', top: 16, right: 14, backgroundColor: 'rgba(7, 22, 32, 0.55)', borderRadius: radius.pill, paddingHorizontal: 14, paddingVertical: 9 },
  caption: { position: 'absolute', left: 18, right: 18, bottom: 40, gap: 8 },
  heroTitle: { color: '#FFFFFF', fontSize: 30, fontWeight: '700', lineHeight: 34 },
  metaRow: { flexDirection: 'row', alignItems: 'center', gap: 10, flexWrap: 'wrap' },
  status: { borderRadius: radius.pill, paddingHorizontal: 10, paddingVertical: 4 },
  cta: { marginTop: -26, alignSelf: 'center', width: '78%', minHeight: 54, borderRadius: radius.pill },
  strip: { flexDirection: 'row', borderRadius: radius.sheet, paddingVertical: 14 },
  stat: { flex: 1, alignItems: 'center', gap: 2 },
  alert: { borderRadius: radius.control, borderLeftWidth: 5, padding: 16, gap: 8 },
  h: { fontSize: 20, fontWeight: '700', marginBottom: 6 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 9, borderBottomWidth: StyleSheet.hairlineWidth },
  rowThumb: { width: 44, height: 44, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  ideasHead: { flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between' },
  idea: { width: 150, height: 190, borderRadius: 18, overflow: 'hidden' },
  ideaTitle: { position: 'absolute', left: 10, right: 10, bottom: 10, color: '#FFFFFF', fontSize: 16, fontWeight: '700', lineHeight: 19 },
  legal: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: 16, paddingTop: 4 },
  legalText: { fontSize: 12 },
});
