import React, { useEffect, useMemo, useState } from 'react';
import { Image, Pressable, ScrollView, StyleSheet, useWindowDimensions, View } from 'react-native';
import { Button } from '../components/Button';
import { RecipeArt } from '../components/RecipeArt';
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
  onData: () => void;
  onPrivacy: () => void;
}

/** « Ce soir » : une recette à cuisiner avec ce qu'il y a dans le frigo et le placard, et l'état du stock en un coup d'œil. */
export function HomeScreen({ items, toBuy, onOpenRecipe, onGo, onDiscardExpired, onScan, onGuide, onReminders, onData, onPrivacy }: Props) {
  const theme = useTheme();
  const { width } = useWindowDimensions();
  const wide = width >= WIDE_BREAKPOINT;
  const [idx, setIdx] = useState(0);

  const suggestions = useMemo<RecipeSuggestion[]>(() => {
    const all = suggestRecipes(items, 40);
    // Les recettes complètes d'abord, puis celles à qui il manque peu ; l'ordre interne suit le score (produits à finir en premier).
    return [...all.filter((s) => s.missing.length === 0), ...all.filter((s) => s.missing.length > 0)].slice(0, 8);
  }, [items]);

  useEffect(() => {
    if (idx >= suggestions.length) setIdx(0);
  }, [suggestions.length, idx]);

  const pick = suggestions[idx] ?? suggestions[0];
  const expired = useMemo(() => expiredItems(items), [items]);
  const soon = useMemo(() => expiringItems(items, 3), [items]);
  const frigoCount = items.filter((i) => i.location === 'frigo').length;
  const pantryCount = items.length - frigoCount;

  const productImages = pick
    ? pick.lines.map((l) => (l.itemName ? items.find((i) => i.name === l.itemName)?.imageUrl : undefined)).filter((u): u is string => !!u)
    : [];

  const hero = pick ? (
    <View style={styles.heroWrap}>
      <View style={[styles.hero, { backgroundColor: theme.chrome }]}>
        <View style={styles.art}>
          <RecipeArt recipe={pick.recipe} variant="hero" productImages={productImages} radius={22} />
          <View style={[styles.pill, { backgroundColor: theme.accent }]}>
            <Text style={{ color: theme.onAccent, fontWeight: '800', fontSize: 13 }}>
              {pick.urgentItems.length > 0 ? 'À finir vite' : 'À ton menu'}
            </Text>
          </View>
        </View>
        <Text display style={[styles.heroTitle, { color: theme.onChrome }]} accessibilityRole="header">
          {pick.recipe.title}
        </Text>
        <Text style={{ color: theme.chromeMuted, fontSize: 14 }}>
          {pick.recipe.minutes} min · {pick.recipe.servings} pers.
        </Text>
        <Text style={{ color: pick.missing.length === 0 ? theme.accent : '#FFD7A3', fontSize: 14, fontWeight: '700', marginTop: 4 }}>
          {pick.missing.length === 0
            ? 'Tout est là, avec ce que tu as.'
            : `Il manque ${pick.missing.length} : ${pick.missing.slice(0, 3).join(', ')}${pick.missing.length > 3 ? '…' : ''}`}
        </Text>
        {pick.urgentItems.length > 0 ? (
          <Text style={{ color: theme.chromeMuted, fontSize: 13 }}>Utilise : {pick.urgentItems.join(', ')}</Text>
        ) : null}
      </View>
      <Button
        title="Je cuisine ça"
        onPress={() => onOpenRecipe(pick.recipe.id)}
        style={{ backgroundColor: theme.chrome, marginTop: 12 }}
        labelColor={theme.onChrome}
      />
      {suggestions.length > 1 ? (
        <Pressable
          onPress={() => setIdx((i) => (i + 1) % suggestions.length)}
          accessibilityRole="button"
          accessibilityLabel="Changer de plat"
          style={styles.change}
        >
          <Text style={{ color: theme.muted, fontWeight: '700', fontSize: 15 }}>↻  Changer de plat</Text>
        </Pressable>
      ) : null}
    </View>
  ) : (
    <View style={styles.heroWrap}>
      <View style={[styles.hero, { backgroundColor: theme.chrome, alignItems: 'center', paddingVertical: 36 }]}>
        <Text style={{ fontSize: 52 }}>🧺</Text>
        <Text display style={[styles.heroTitle, { color: theme.onChrome, textAlign: 'center' }]}>
          {items.length === 0 ? 'Ton frigo est vide' : 'Pas encore d’idée de plat'}
        </Text>
        <Text style={{ color: theme.chromeMuted, fontSize: 14, textAlign: 'center', lineHeight: 20 }}>
          {items.length === 0
            ? 'Scanne ton premier produit pour voir ce que tu peux cuisiner.'
            : 'Ajoute des œufs, des pâtes, des légumes ou du fromage pour obtenir des recettes.'}
        </Text>
      </View>
      <Button title="Scanner un produit" onPress={onScan} style={{ backgroundColor: theme.chrome, marginTop: 12 }} labelColor={theme.onChrome} />
    </View>
  );

  const tile = (big: string, label: string, sub: string, onPress: () => void, tone?: 'danger' | 'dark') => {
    const dark = tone === 'dark';
    return (
      <Pressable
        onPress={onPress}
        accessibilityRole="button"
        accessibilityLabel={`${label} : ${big}`}
        style={[
          styles.tile,
          { backgroundColor: dark ? theme.chrome : tone === 'danger' ? theme.dangerSoft : theme.fill },
        ]}
      >
        <Text display style={{ color: dark ? theme.onChrome : tone === 'danger' ? theme.danger : theme.text, fontSize: 30, fontWeight: '800', lineHeight: 34 }}>
          {big}
        </Text>
        <Text style={{ color: dark ? theme.onChrome : theme.text, fontWeight: '700', fontSize: 14 }}>{label}</Text>
        <Text style={{ color: dark ? theme.accent : theme.muted, fontSize: 12 }} numberOfLines={1}>
          {sub}
        </Text>
      </Pressable>
    );
  };

  const side = (
    <View style={[styles.sheet, { backgroundColor: theme.card }]}>
      <View style={styles.tiles}>
        {tile(String(frigoCount), 'Frigo', soon.length > 0 ? `${soon.length} à finir vite` : 'tout est frais', () => onGo('frigo'))}
        {tile(String(pantryCount), 'Hors frigo', 'placard, fruits…', () => onGo('placard'))}
        {tile(String(toBuy), 'Courses', toBuy > 0 ? 'à acheter' : 'liste vide', () => onGo('courses'), 'dark')}
      </View>

      {expired.length > 0 && (
        <View style={[styles.alert, { backgroundColor: theme.dangerSoft }]}>
          <Text display style={{ color: theme.danger, fontSize: 17, fontWeight: '800' }}>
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
        <View style={{ gap: 4 }}>
          <Text display style={{ color: theme.text, fontSize: 18, fontWeight: '800', marginBottom: 4 }}>
            À finir en premier
          </Text>
          {soon.slice(0, 4).map((it) => {
            const n = daysUntil(it.expiryDate);
            const color = urgencyColor(theme, 'soon');
            const emoji = (!it.barcode && produceEmoji(it.name)) || CATEGORY_EMOJI[it.category ?? 'autre'];
            return (
              <Pressable key={it.id} onPress={() => onGo(it.location)} style={[styles.row, { borderBottomColor: theme.border }]}>
                <View style={[styles.rowThumb, { backgroundColor: theme.fill }]}>
                  {it.imageUrl ? <Image source={{ uri: it.imageUrl }} style={{ width: 34, height: 34 }} resizeMode="contain" /> : <Text style={{ fontSize: 22 }}>{emoji}</Text>}
                </View>
                <Text style={{ color: theme.text, flex: 1, fontSize: 15, fontWeight: '600' }} numberOfLines={1}>
                  {it.name}
                </Text>
                <Text display style={{ color, fontWeight: '800', fontSize: 16 }}>
                  {n === 0 ? 'Aujourd’hui' : `J-${n}`}
                </Text>
              </Pressable>
            );
          })}
        </View>
      )}

      <View style={styles.legal}>
        <Pressable onPress={onGuide} hitSlop={8}><Text style={[styles.legalText, { color: theme.muted }]}>Bon à savoir</Text></Pressable>
        <Pressable onPress={onReminders} hitSlop={8}><Text style={[styles.legalText, { color: theme.muted }]}>Rappels</Text></Pressable>
        <Pressable onPress={onData} hitSlop={8}><Text style={[styles.legalText, { color: theme.muted }]}>Stats et sauvegarde</Text></Pressable>
        <Pressable onPress={onPrivacy} hitSlop={8}><Text style={[styles.legalText, { color: theme.muted }]}>Confidentialité</Text></Pressable>
      </View>
    </View>
  );

  return (
    <ScrollView contentContainerStyle={[styles.content, wide && styles.contentWide]} showsVerticalScrollIndicator={false}>
      {wide ? (
        <View style={{ flexDirection: 'row', gap: 20, alignItems: 'flex-start' }}>
          <View style={{ flex: 1.1 }}>{hero}</View>
          <View style={{ flex: 1 }}>{side}</View>
        </View>
      ) : (
        <>
          {hero}
          {side}
        </>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: { paddingHorizontal: 16, paddingTop: 8, paddingBottom: 130, gap: 16 },
  contentWide: { paddingHorizontal: 20 },
  heroWrap: {},
  hero: { borderRadius: 32, padding: 10, paddingBottom: 20, gap: 4 },
  art: { height: 230, marginBottom: 12 },
  pill: { position: 'absolute', top: 12, right: 12, borderRadius: radius.pill, paddingHorizontal: 14, paddingVertical: 7 },
  heroTitle: { fontSize: 26, fontWeight: '800', lineHeight: 31, paddingHorizontal: 10 },
  change: { alignSelf: 'center', paddingVertical: 14, paddingHorizontal: 12 },
  sheet: { borderRadius: 32, padding: 14, gap: 16 },
  tiles: { flexDirection: 'row', gap: 8 },
  tile: { flex: 1, borderRadius: 22, padding: 12, gap: 2, minHeight: 104, justifyContent: 'flex-end' },
  alert: { borderRadius: 22, padding: 16, gap: 8 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 8, borderBottomWidth: StyleSheet.hairlineWidth },
  rowThumb: { width: 44, height: 44, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  legal: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: 16, paddingTop: 4 },
  legalText: { fontSize: 12 },
});
