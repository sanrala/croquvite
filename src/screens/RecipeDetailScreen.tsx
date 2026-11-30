import React, { useMemo } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { Button } from '../components/Button';
import { RecipeArt } from '../components/RecipeArt';
import { Text } from '../components/Text';
import { RecipeLine, suggestRecipes } from '../recipes';
import { useRecipePhoto } from '../recipePhotos';
import { MAX_WIDTH, radius, useTheme } from '../theme';
import { FoodItem } from '../types';

interface Props {
  recipeId: string;
  items: FoodItem[];
  onAddToShopping: (labels: string[]) => void;
  onBack: () => void;
}

const MARK: Record<RecipeLine['status'], string> = {
  have: '✓',
  missing: '✕',
  'optional-have': '✓',
  'optional-missing': '–',
  staple: '•',
};

/** Détail d'une recette : ce que tu as, ce qu'il manque, et les étapes. */
export function RecipeDetailScreen({ recipeId, items, onAddToShopping, onBack }: Props) {
  const theme = useTheme();
  const photo = useRecipePhoto(recipeId);
  const s = useMemo(() => suggestRecipes(items, 500).find((x) => x.recipe.id === recipeId), [items, recipeId]);

  const color = (status: RecipeLine['status']) =>
    status === 'have' || status === 'optional-have' ? theme.ok : status === 'missing' ? theme.danger : theme.muted;

  return (
    <ScrollView contentContainerStyle={styles.content}>
      <Pressable onPress={onBack} hitSlop={10} accessibilityRole="button" accessibilityLabel="Retour">
        <Text style={{ color: theme.primary, fontWeight: '700', fontSize: 15 }}>‹ Retour</Text>
      </Pressable>

      {!s ? (
        <Text style={{ color: theme.muted, fontSize: 15 }}>
          Cette recette n’est plus proposée : il te manque trop d’ingrédients ou des produits ont expiré.
        </Text>
      ) : (
        <>
          <View style={styles.art}>
            <RecipeArt recipe={s.recipe} variant="hero" radius={28} />
          </View>
          {photo && !s.recipe.image ? (
            <Text style={{ color: theme.muted, fontSize: 11, marginTop: -8 }}>Photo : Wikipédia / Wikimedia Commons (licence libre)</Text>
          ) : null}
          <Text display style={{ color: theme.text, fontSize: 28, fontWeight: '800', lineHeight: 33 }} accessibilityRole="header">
            {s.recipe.title}
          </Text>
          <View style={styles.chips}>
            <View style={[styles.chip, { backgroundColor: theme.fill }]}>
              <Text style={[styles.chipText, { color: theme.text }]}>{s.recipe.minutes} min</Text>
            </View>
            <View style={[styles.chip, { backgroundColor: theme.fill }]}>
              <Text style={[styles.chipText, { color: theme.text }]}>{s.recipe.servings} pers.</Text>
            </View>
            <View style={[styles.chip, { backgroundColor: s.missing.length === 0 ? theme.okSoft : theme.warnSoft }]}>
              <Text style={[styles.chipText, { color: s.missing.length === 0 ? theme.ok : theme.warn }]}>
                {s.missing.length === 0 ? 'Tout est là' : `Il manque ${s.missing.length}`}
              </Text>
            </View>
          </View>
          {s.urgentItems.length > 0 && (
            <Text style={{ color: theme.warn, fontWeight: '700', fontSize: 14 }}>À finir vite : {s.urgentItems.join(', ')}</Text>
          )}

          {s.missing.length > 0 && (
            <Button title="Ajouter les manquants aux courses" onPress={() => onAddToShopping(s.missing)} />
          )}

          <View style={[styles.sheet, { backgroundColor: theme.card }]}>
            <Text display style={[styles.h, { color: theme.text }]}>Ingrédients</Text>
            {s.lines.map((l) => (
              <View key={l.label} style={styles.line}>
                <Text style={{ color: color(l.status), width: 22, fontWeight: '800' }}>{MARK[l.status]}</Text>
                <Text style={{ color: l.status === 'missing' ? theme.danger : theme.text, flex: 1, lineHeight: 21 }}>
                  {l.label}
                  {l.itemName ? ` (${l.itemName})` : ''}
                  {l.status === 'optional-have' || l.status === 'optional-missing' ? ', facultatif' : ''}
                  {l.status === 'staple' ? ', dans le placard' : ''}
                </Text>
              </View>
            ))}
          </View>

          <View style={[styles.sheet, { backgroundColor: theme.card }]}>
            <Text display style={[styles.h, { color: theme.text }]}>Préparation</Text>
            {s.recipe.steps.map((step, idx) => (
              <View key={idx} style={styles.line}>
                <View style={[styles.no, { backgroundColor: theme.accent }]}>
                  <Text style={{ color: theme.onAccent, fontSize: 13, fontWeight: '800' }}>{idx + 1}</Text>
                </View>
                <Text style={{ color: theme.text, flex: 1, lineHeight: 22 }}>{step}</Text>
              </View>
            ))}
          </View>
        </>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: { padding: 16, gap: 14, paddingBottom: 56, width: '100%', maxWidth: MAX_WIDTH, alignSelf: 'center' },
  art: { height: 240 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: { borderRadius: radius.pill, paddingHorizontal: 12, paddingVertical: 6 },
  chipText: { fontSize: 13, fontWeight: '700' },
  sheet: { borderRadius: radius.sheet, padding: 18, gap: 12 },
  h: { fontSize: 20, fontWeight: '800' },
  line: { flexDirection: 'row', alignItems: 'flex-start', gap: 8 },
  no: { width: 26, height: 26, borderRadius: 13, alignItems: 'center', justifyContent: 'center' },
});
