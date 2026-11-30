import React, { useState } from 'react';
import { Image, StyleSheet, View } from 'react-native';
import type { Recipe } from '../recipes';
import { useRecipePhoto } from '../recipePhotos';
import { recipeEmojis, recipeTint } from '../recipeVisual';
import { Text } from './Text';

interface Props {
  recipe: Recipe;
  variant: 'hero' | 'thumb';
  /** Photos des produits du stock utilisés par la recette (affichées en pastilles sur le visuel principal). */
  productImages?: string[];
  radius?: number;
}

/** Visuel d'une recette : sa photo si elle en a une, sinon une composition d'émojis sur fond teinté. */
export function RecipeArt({ recipe, variant, productImages = [], radius = 20 }: Props) {
  const tint = recipeTint(recipe.id);
  const emojis = recipeEmojis(recipe, 3);
  const hero = variant === 'hero';

  const remote = useRecipePhoto(recipe.id);
  const [failed, setFailed] = useState<string | null>(null);
  const photo = recipe.image ?? remote;

  if (photo && failed !== photo) {
    return (
      <Image
        source={{ uri: photo }}
        onError={() => setFailed(photo)}
        accessibilityLabel={recipe.title}
        style={{ width: '100%', height: '100%', borderRadius: radius, backgroundColor: tint.bg }}
        resizeMode="cover"
      />
    );
  }

  return (
    <View style={[styles.base, { backgroundColor: tint.bg, borderRadius: radius }]}>
      {/* assiette */}
      <View
        style={[
          styles.plate,
          hero ? { width: 190, height: 190, borderRadius: 95, top: 26, alignSelf: 'center' } : { width: '78%', aspectRatio: 1, borderRadius: 999 },
          { backgroundColor: 'rgba(255,255,255,0.55)' },
        ]}
      />
      <Text style={{ fontSize: hero ? 92 : 40, lineHeight: hero ? 104 : 48, marginTop: hero ? -80 : 0 }} accessibilityElementsHidden>
        {emojis[0]}
      </Text>
      {emojis[1] ? (
        <Text style={[styles.side, hero ? { fontSize: 44, left: '14%', top: '52%' } : { fontSize: 20, left: 6, bottom: 4 }]} accessibilityElementsHidden>
          {emojis[1]}
        </Text>
      ) : null}
      {emojis[2] ? (
        <Text style={[styles.side, hero ? { fontSize: 38, right: '14%', top: '16%' } : { fontSize: 18, right: 6, top: 4 }]} accessibilityElementsHidden>
          {emojis[2]}
        </Text>
      ) : null}
      {hero && productImages.length > 0 ? (
        <View style={styles.photos}>
          {productImages.slice(0, 3).map((uri, i) => (
            <View key={uri + i} style={[styles.photo, { marginLeft: i === 0 ? 0 : -14 }]}>
              <Image source={{ uri }} style={{ width: 38, height: 38 }} resizeMode="contain" />
            </View>
          ))}
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  base: { width: '100%', height: '100%', alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
  plate: { position: 'absolute' },
  side: { position: 'absolute' },
  photos: { position: 'absolute', left: 14, bottom: 14, flexDirection: 'row' },
  photo: { width: 46, height: 46, borderRadius: 23, backgroundColor: '#FFFFFF', alignItems: 'center', justifyContent: 'center', borderWidth: 2, borderColor: 'rgba(0,0,0,0.06)' },
});
