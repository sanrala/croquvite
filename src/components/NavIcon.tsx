import React from 'react';
import { StyleSheet, View } from 'react-native';

export type NavIconName = 'tonight' | 'fridge' | 'pantry' | 'recipes' | 'cart' | 'scan' | 'plus' | 'info' | 'back';

interface Props {
  name: NavIconName;
  color: string;
  size?: number;
}

/**
 * Icônes dessinées en formes simples (aucune dépendance) : mêmes traits fins partout, couleur du texte courant.
 * Dessinées sur une grille de 24 points puis mises à l'échelle.
 */
export function NavIcon({ name, color, size = 24 }: Props) {
  const u = size / 24;
  const w = 2 * u;
  const box = (style: object) => <View style={[{ position: 'absolute', borderColor: color }, style]} />;
  let body: React.ReactNode = null;

  switch (name) {
    case 'tonight': // casserole : corps, couvercle, deux anses
      body = (
        <>
          {box({ left: 4 * u, top: 10 * u, width: 16 * u, height: 9 * u, borderWidth: w, borderBottomLeftRadius: 5 * u, borderBottomRightRadius: 5 * u, borderTopWidth: w })}
          {box({ left: 2 * u, top: 12 * u, width: 3 * u, height: 0, borderTopWidth: w })}
          {box({ left: 19 * u, top: 12 * u, width: 3 * u, height: 0, borderTopWidth: w })}
          {box({ left: 9 * u, top: 3 * u, width: 6 * u, height: 4 * u, borderLeftWidth: w, borderRightWidth: w, borderTopWidth: w, borderTopLeftRadius: 3 * u, borderTopRightRadius: 3 * u })}
        </>
      );
      break;
    case 'fridge':
      body = (
        <>
          {box({ left: 5 * u, top: 2 * u, width: 14 * u, height: 20 * u, borderWidth: w, borderRadius: 3 * u })}
          {box({ left: 5 * u, top: 9 * u, width: 14 * u, height: 0, borderTopWidth: w })}
          {box({ left: 8.5 * u, top: 5 * u, width: 0, height: 2 * u, borderLeftWidth: w })}
          {box({ left: 8.5 * u, top: 12 * u, width: 0, height: 4 * u, borderLeftWidth: w })}
        </>
      );
      break;
    case 'pantry': // bocal : couvercle + corps
      body = (
        <>
          {box({ left: 7 * u, top: 2 * u, width: 10 * u, height: 3 * u, borderWidth: w, borderRadius: 1.5 * u })}
          {box({ left: 5 * u, top: 7 * u, width: 14 * u, height: 15 * u, borderWidth: w, borderRadius: 4 * u })}
          {box({ left: 8 * u, top: 12 * u, width: 8 * u, height: 0, borderTopWidth: w })}
        </>
      );
      break;
    case 'recipes': // livre ouvert
      body = (
        <>
          {box({ left: 2 * u, top: 5 * u, width: 10 * u, height: 15 * u, borderWidth: w, borderTopLeftRadius: 3 * u, borderBottomLeftRadius: 3 * u })}
          {box({ left: 12 * u, top: 5 * u, width: 10 * u, height: 15 * u, borderWidth: w, borderTopRightRadius: 3 * u, borderBottomRightRadius: 3 * u })}
          {box({ left: 5 * u, top: 10 * u, width: 4 * u, height: 0, borderTopWidth: w })}
          {box({ left: 15 * u, top: 10 * u, width: 4 * u, height: 0, borderTopWidth: w })}
        </>
      );
      break;
    case 'cart': // panier : anse + corps
      body = (
        <>
          {box({ left: 7 * u, top: 3 * u, width: 10 * u, height: 8 * u, borderLeftWidth: w, borderRightWidth: w, borderTopWidth: w, borderTopLeftRadius: 5 * u, borderTopRightRadius: 5 * u })}
          {box({ left: 2 * u, top: 10 * u, width: 20 * u, height: 4 * u, borderWidth: w, borderRadius: 2 * u })}
          {box({ left: 4 * u, top: 14 * u, width: 16 * u, height: 7 * u, borderWidth: w, borderTopWidth: 0, borderBottomLeftRadius: 4 * u, borderBottomRightRadius: 4 * u })}
        </>
      );
      break;
    case 'scan': // viseur : quatre coins + trait central
      body = (
        <>
          {box({ left: 2 * u, top: 2 * u, width: 7 * u, height: 7 * u, borderLeftWidth: w, borderTopWidth: w, borderTopLeftRadius: 3 * u })}
          {box({ left: 15 * u, top: 2 * u, width: 7 * u, height: 7 * u, borderRightWidth: w, borderTopWidth: w, borderTopRightRadius: 3 * u })}
          {box({ left: 2 * u, top: 15 * u, width: 7 * u, height: 7 * u, borderLeftWidth: w, borderBottomWidth: w, borderBottomLeftRadius: 3 * u })}
          {box({ left: 15 * u, top: 15 * u, width: 7 * u, height: 7 * u, borderRightWidth: w, borderBottomWidth: w, borderBottomRightRadius: 3 * u })}
          {box({ left: 6 * u, top: 12 * u, width: 12 * u, height: 0, borderTopWidth: w })}
        </>
      );
      break;
    case 'plus':
      body = (
        <>
          {box({ left: 4 * u, top: 12 * u - w / 2, width: 16 * u, height: 0, borderTopWidth: w })}
          {box({ left: 12 * u - w / 2, top: 4 * u, width: 0, height: 16 * u, borderLeftWidth: w })}
        </>
      );
      break;
    case 'info':
      body = (
        <>
          {box({ left: 2 * u, top: 2 * u, width: 20 * u, height: 20 * u, borderWidth: w, borderRadius: 10 * u })}
          {box({ left: 12 * u - w / 2, top: 10 * u, width: 0, height: 7 * u, borderLeftWidth: w })}
          {box({ left: 12 * u - w / 2, top: 6.5 * u, width: 0, height: 1.5 * u, borderLeftWidth: w })}
        </>
      );
      break;
    case 'back':
      body = (
        <>
          {box({ left: 8 * u, top: 7 * u, width: 9 * u, height: 9 * u, borderLeftWidth: w, borderBottomWidth: w, transform: [{ rotate: '45deg' }] })}
        </>
      );
      break;
  }

  return <View style={[styles.base, { width: size, height: size }]} pointerEvents="none">{body}</View>;
}

const styles = StyleSheet.create({ base: { position: 'relative' } });
