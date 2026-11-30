import React, { useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Switch, useWindowDimensions, View } from 'react-native';
import { RecipeArt } from '../components/RecipeArt';
import { Scrim } from '../components/Scrim';
import { Text } from '../components/Text';
import { daysUntil } from '../dates';
import { suggestRecipes } from '../recipes';
import { radius, useTheme, WIDE_BREAKPOINT } from '../theme';
import { FoodItem } from '../types';

interface Props {
  items: FoodItem[];
  /** Ouvre le détail d'une recette. */
  onOpen: (id: string) => void;
}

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

  const { width } = useWindowDimensions();
  const wide = width >= WIDE_BREAKPOINT;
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

      <View style={styles.grid}>
        {suggestions.map((s) => {
          const ready = s.missing.length === 0;
          return (
            <Pressable
              key={s.recipe.id}
              onPress={() => onOpen(s.recipe.id)}
              accessibilityRole="button"
              accessibilityLabel={`Ouvrir la recette ${s.recipe.title}`}
              style={({ pressed }) => [styles.tile, { width: wide ? '32%' : '48.4%', opacity: pressed ? 0.88 : 1 }]}
            >
              <RecipeArt recipe={s.recipe} variant="thumb" radius={20} />
              <Scrim height={120} />
              <View style={styles.badges}>
                <View style={[styles.chip, { backgroundColor: ready ? theme.ok : '#FFFFFF' }]}>
                  <Text style={{ color: ready ? '#FFFFFF' : '#7A3B00', fontSize: 11, fontWeight: '800' }}>
                    {ready ? 'Tout est là' : `Manque ${s.missing.length}`}
                  </Text>
                </View>
                {s.urgentItems.length > 0 && (
                  <View style={[styles.chip, { backgroundColor: theme.accent }]}>
                    <Text style={{ color: theme.onAccent, fontSize: 11, fontWeight: '800' }}>À finir</Text>
                  </View>
                )}
              </View>
              <View style={styles.cap}>
                <Text display style={styles.tileTitle} numberOfLines={2}>{s.recipe.title}</Text>
                <Text style={{ color: '#FFFFFF', fontSize: 12, fontWeight: '600' }}>{s.recipe.minutes} min</Text>
              </View>
            </Pressable>
          );
        })}
      </View>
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
  grid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', rowGap: 12 },
  tile: { aspectRatio: 0.82, borderRadius: 20, overflow: 'hidden' },
  badges: { position: 'absolute', top: 10, left: 10, right: 10, flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  chip: { borderRadius: radius.pill, paddingHorizontal: 9, paddingVertical: 4 },
  cap: { position: 'absolute', left: 12, right: 12, bottom: 11, gap: 2 },
  tileTitle: { color: '#FFFFFF', fontSize: 17, fontWeight: '700', lineHeight: 20 },
});
