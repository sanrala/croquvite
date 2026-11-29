import React from 'react';
import { StyleSheet, View } from 'react-native';
import { radius, useTheme } from '../theme';
import type { FoodItem } from '../types';
import { Button } from './Button';
import { Text } from './Text';

export interface RecipeIdea {
  title: string;
  /** Produits à consommer vite que cette recette utilise. */
  uses: string[];
}

interface Props {
  expired: FoodItem[];
  soon: FoodItem[];
  idea?: RecipeIdea;
  onDiscard: () => void;
  onOpenRecipes: () => void;
}

function names(list: FoodItem[], max = 3): string {
  const shown = list.slice(0, max).map((i) => i.name);
  return shown.join(', ') + (list.length > max ? ` et ${list.length - max} autre${list.length - max > 1 ? 's' : ''}` : '');
}

/** Haut de l'accueil : produits périmés à jeter, produits à consommer vite et une recette pour les utiliser. */
export function UrgentBanner({ expired, soon, idea, onDiscard, onOpenRecipes }: Props) {
  const theme = useTheme();
  if (expired.length === 0 && !(soon.length > 0 && idea)) return null;

  return (
    <View style={{ gap: 10, marginBottom: 6 }}>
      {expired.length > 0 && (
        <View style={[styles.card, { backgroundColor: theme.dangerSoft }]}>
          <Text display style={{ color: theme.danger, fontSize: 17, fontWeight: '800' }}>
            Trop tard : {expired.length} produit{expired.length > 1 ? 's' : ''} périmé{expired.length > 1 ? 's' : ''}
          </Text>
          <Text style={{ color: theme.text, fontSize: 14, lineHeight: 20 }}>
            {names(expired)}. Pensez à {expired.length > 1 ? 'les' : 'le'} jeter, ne {expired.length > 1 ? 'les' : 'le'} consommez pas.
          </Text>
          <Button
            title={expired.length > 1 ? `Jeter les ${expired.length} produits` : 'Jeter ce produit'}
            variant="danger"
            onPress={onDiscard}
          />
        </View>
      )}

      {/* Les produits à consommer vite sont déjà listés plus bas : on n'ajoute ici que l'idée de recette. */}
      {soon.length > 0 && idea ? (
        <View style={[styles.card, { backgroundColor: theme.warnSoft }]}>
          <Text display style={{ color: theme.warn, fontSize: 17, fontWeight: '800' }}>
            Une idée pour ne rien perdre
          </Text>
          <Text style={{ color: theme.text, fontSize: 14, lineHeight: 20 }}>
            <Text style={{ fontWeight: '700', color: theme.text }}>{idea.title}</Text>
            {idea.uses.length > 0 ? `, avec ${idea.uses.join(', ')}` : ''}.
          </Text>
          <Button title="Voir les recettes" variant="secondary" onPress={onOpenRecipes} />
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  card: { borderRadius: radius.sheet, padding: 16, gap: 8 },
});
