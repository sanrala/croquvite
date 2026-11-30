import React from 'react';
import { View } from 'react-native';

const LAYERS = 30;

/**
 * Voile sombre en dégradé sous un titre posé sur une photo : des bandes translucides qui se chevauchent
 * (la plus haute est la plus légère). Même rendu sur le web et sur mobile, sans dépendance.
 */
export function Scrim({ height, strength = 0.7 }: { height: number; strength?: number }) {
  return (
    <View pointerEvents="none" style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height }}>
      {Array.from({ length: LAYERS }, (_, i) => (
        <View
          key={i}
          style={{
            position: 'absolute',
            left: 0,
            right: 0,
            bottom: 0,
            height: (height * (LAYERS - i)) / LAYERS,
            backgroundColor: `rgba(7, 22, 32, ${(strength / LAYERS).toFixed(4)})`,
          }}
        />
      ))}
    </View>
  );
}
