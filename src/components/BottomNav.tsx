import React from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { fonts, useTheme } from '../theme';
import { NavIcon, NavIconName } from './NavIcon';
import { Text } from './Text';

export interface NavItem {
  key: string;
  label: string;
  icon: NavIconName;
  badge?: number;
}

interface Props {
  /** Deux onglets à gauche, deux à droite : le bouton « Scanner » prend le centre. */
  items: NavItem[];
  active: string;
  onChange: (key: string) => void;
  onScan: () => void;
}

/** Barre du bas pleine largeur, avec le bouton de scan surélevé au centre : l'action principale de l'appli. */
export function BottomNav({ items, active, onChange, onScan }: Props) {
  const theme = useTheme();
  const left = items.slice(0, 2);
  const right = items.slice(2);

  const tab = (it: NavItem) => {
    const on = it.key === active;
    const color = on ? theme.primary : theme.muted;
    return (
      <Pressable
        key={it.key}
        accessibilityRole="tab"
        accessibilityState={{ selected: on }}
        accessibilityLabel={it.label}
        onPress={() => onChange(it.key)}
        style={styles.item}
      >
        <View>
          <NavIcon name={it.icon} color={color} size={24} />
          {it.badge ? (
            <View style={[styles.badge, { backgroundColor: theme.primary }]}>
              <Text style={{ color: theme.onPrimary, fontSize: 10, fontWeight: '800' }}>{it.badge > 99 ? '99+' : it.badge}</Text>
            </View>
          ) : null}
        </View>
        <Text numberOfLines={1} style={{ color, fontSize: 11, fontWeight: on ? '700' : '500', fontFamily: fonts.body }}>
          {it.label}
        </Text>
        <View style={[styles.mark, { backgroundColor: on ? theme.primary : 'transparent' }]} />
      </Pressable>
    );
  };

  return (
    <View style={[styles.wrap, { backgroundColor: theme.card, borderTopColor: theme.border }]}>
      <View accessibilityRole="tablist" style={styles.bar}>
        {left.map(tab)}
        <View style={styles.centerSlot}>
          <Pressable
            onPress={onScan}
            accessibilityRole="button"
            accessibilityLabel="Scanner un produit"
            style={({ pressed }) => [
              styles.scan,
              { backgroundColor: theme.primary, shadowColor: theme.shadow, opacity: pressed ? 0.9 : 1, borderColor: theme.card },
            ]}
          >
            <NavIcon name="scan" color={theme.onPrimary} size={26} />
          </Pressable>
          <Text style={{ color: theme.muted, fontSize: 11, fontWeight: '500', marginTop: 4 }}>Scanner</Text>
        </View>
        {right.map(tab)}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { position: 'absolute', left: 0, right: 0, bottom: 0, borderTopWidth: StyleSheet.hairlineWidth, alignItems: 'center', paddingBottom: 8 },
  bar: { flexDirection: 'row', width: '100%', maxWidth: 640, paddingTop: 8, alignItems: 'flex-end' },
  item: { flex: 1, alignItems: 'center', gap: 3, paddingBottom: 2 },
  mark: { width: 16, height: 3, borderRadius: 2, marginTop: 1 },
  badge: { position: 'absolute', top: -6, right: -11, minWidth: 18, height: 18, borderRadius: 9, paddingHorizontal: 4, alignItems: 'center', justifyContent: 'center' },
  centerSlot: { flex: 1, alignItems: 'center', marginTop: -30, paddingBottom: 4 },
  scan: {
    width: 62,
    height: 62,
    borderRadius: 31,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 5,
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 1,
    shadowRadius: 14,
    elevation: 10,
  },
});
