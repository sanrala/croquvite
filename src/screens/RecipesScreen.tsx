import React, { useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Switch, useWindowDimensions, View } from 'react-native';
import { RecipeArt } from '../components/RecipeArt';
import { Text } from '../components/Text';
import { daysUntil } from '../dates';
import { RecipeLine, suggestRecipes } from '../recipes';
import { radius, useTheme, WIDE_BREAKPOINT } from '../theme';
import { FoodItem } from '../types';

interface Props {
  items: FoodItem[];
  /** Ouvre le détail d'une recette. */
  onOpen: (id: string) => void;
}

const ICON: Record<RecipeLine['status'], string> = {
  have: '✓',
  missing: '✕',
  'optional-have': '✓',
  'optional-missing': '–',
  staple: '•',
};

export function RecipesScreen({ items, onOpen }: Props) {
  const theme = useTheme();
  const [withPantry, setWithPantry] = useState(true);

  const pool = useMemo(
    () => items.filter((i) => withPantry || i.location === 'frigo'),
    [items, withPantry],
  );
  const suggestions = useMemo(() => suggestRecipes(pool), [pool]);
  const expiredCount = pool.filter((i) => daysUntil(i.expiryDate) < 0).length;
  const readyCount = suggestions.filter((s) => s.missing.length === 0).length;

  const lineColor = (status: RecipeLine['status']): string => {
    if (status === 'have') return theme.ok;
    if (status === 'missing') return theme.danger;
    return theme.muted;
  };

  const { width } = useWindowDimensions();
  const wide = width >= WIDE_BREAKPOINT;
  /** Tablette : deux colonnes indépendantes (une recette dépliée n'étire pas sa voisine). */
  const layoutCards = (cards: React.ReactNode[]) =>
    wide ? (
      <View style={{ flexDirection: 'row', gap: 12, alignItems: 'flex-start' }}>
        {[0, 1].map((c) => (
          <View key={c} style={{ flex: 1, gap: 12 }}>
            {cards.filter((_, i) => i % 2 === c)}
          </View>
        ))}
      </View>
    ) : (
      cards
    );

  return (
    <ScrollView contentContainerStyle={styles.content}>
      {suggestions.length > 0 && (
        <View style={styles.intro}>
          <Text display style={[styles.introBig, { color: theme.primary }]}>
            {readyCount}
          </Text>
          <View style={{ flex: 1 }}>
            <Text display style={[styles.introTitle, { color: theme.text }]}>
              {readyCount > 1 ? 'recettes prêtes à cuisiner' : 'recette prête à cuisiner'}
            </Text>
            <Text style={{ color: theme.muted, fontSize: 14 }}>
              {suggestions.length} idée{suggestions.length > 1 ? 's' : ''}, les produits à finir en premier
            </Text>
          </View>
        </View>
      )}

      <View style={[styles.toggle, { backgroundColor: theme.card }]}>
        <Text style={{ color: theme.text, flex: 1, fontSize: 15 }}>Inclure les produits hors frigo</Text>
        <Switch
          value={withPantry}
          onValueChange={setWithPantry}
          trackColor={{ false: theme.fill, true: theme.primary }}
          thumbColor="#FFFFFF"
        />
      </View>

      {expiredCount > 0 && (
        <Text style={{ color: theme.warn, fontSize: 14 }}>
          {expiredCount} produit{expiredCount > 1 ? 's' : ''} périmé{expiredCount > 1 ? 's' : ''} ignoré
          {expiredCount > 1 ? 's' : ''}.
        </Text>
      )}

      {suggestions.length === 0 && (
        <View style={styles.empty}>
          <Text style={{ fontSize: 44 }}>🍳</Text>
          <Text style={[styles.emptyText, { color: theme.muted }]}>
            {pool.length === 0
              ? 'Ajoutez des produits à votre frigo pour obtenir des idées de recettes.'
              : 'Aucune recette ne correspond pour le moment. Ajoutez d’autres produits (œufs, pâtes, légumes, fromage…).'}
          </Text>
        </View>
      )}

      {layoutCards(suggestions.map((s) => {
        const ready = s.missing.length === 0;
        const have = s.lines.filter((l) => l.itemName).map((l) => l.itemName as string);
        return (
          <Pressable
            key={s.recipe.id}
            onPress={() => onOpen(s.recipe.id)}
            accessibilityRole="button"
            accessibilityLabel={`Ouvrir la recette ${s.recipe.title}`}
            style={({ pressed }) => [styles.card, { backgroundColor: theme.card, opacity: pressed ? 0.85 : 1 }]}
          >
            <View style={styles.thumb}>
              <RecipeArt recipe={s.recipe} variant="thumb" radius={18} />
            </View>
            <View style={{ flex: 1, gap: 5 }}>
              <Text display style={[styles.title, { color: theme.text }]} numberOfLines={2}>
                {s.recipe.title}
              </Text>
              <Text style={{ color: theme.muted, fontSize: 13, lineHeight: 18 }} numberOfLines={2}>
                {have.length > 0 ? `Avec : ${have.slice(0, 3).map((n) => n.replace(/\s*[-–(].*$/, '')).join(', ')}` : 'Avec ce que tu as'}
              </Text>
              {s.urgentItems.length > 0 && (
                <Text style={{ color: theme.warn, fontWeight: '700', fontSize: 12 }} numberOfLines={1}>
                  À finir vite : {s.urgentItems.join(', ')}
                </Text>
              )}
              <View style={styles.chips}>
                <View style={[styles.chip, { backgroundColor: theme.fill }]}>
                  <Text style={[styles.chipText, { color: theme.text }]}>{s.recipe.minutes} min</Text>
                </View>
                <View style={[styles.chip, { backgroundColor: ready ? theme.okSoft : theme.warnSoft }]}>
                  <Text style={[styles.chipText, { color: ready ? theme.ok : theme.warn }]}>
                    {ready ? 'Tout est là' : `Il manque ${s.missing.length}`}
                  </Text>
                </View>
              </View>
            </View>
          </Pressable>
        );
      }))}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: { paddingHorizontal: 16, paddingTop: 4, gap: 12, paddingBottom: 130 },
  intro: { flexDirection: 'row', alignItems: 'center', gap: 14, paddingBottom: 4 },
  introBig: { fontSize: 56, fontWeight: '800', lineHeight: 60, minWidth: 44, textAlign: 'center' },
  introTitle: { fontSize: 20, fontWeight: '700', lineHeight: 24 },
  toggle: { flexDirection: 'row', alignItems: 'center', borderRadius: radius.control, paddingHorizontal: 16, paddingVertical: 10 },
  empty: { alignItems: 'center', gap: 12, marginTop: 32, paddingHorizontal: 24 },
  emptyText: { textAlign: 'center', fontSize: 15, lineHeight: 22 },
  card: { borderRadius: radius.sheet, flexDirection: 'row', gap: 14, padding: 10, alignItems: 'center' },
  thumb: { width: 112, height: 112 },
  title: { fontSize: 18, fontWeight: '800', lineHeight: 22 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 2 },
  chip: { borderRadius: radius.pill, paddingHorizontal: 10, paddingVertical: 4 },
  chipText: { fontSize: 12, fontWeight: '700' },
});
