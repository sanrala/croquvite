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
  items: NavItem[];
  active: string;
  onChange: (key: string) => void;
}

/** Barre de navigation flottante vert forêt : l'onglet actif passe en vert pomme. */
export function BottomNav({ items, active, onChange }: Props) {
  const theme = useTheme();
  return (
    <View style={styles.wrap} pointerEvents="box-none">
      <View
        accessibilityRole="tablist"
        style={[styles.bar, { backgroundColor: theme.chrome, shadowColor: theme.shadow }]}
      >
        {items.map((it) => {
          const on = it.key === active;
          const color = on ? theme.accent : theme.chromeMuted;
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
                  <View style={[styles.badge, { backgroundColor: theme.accent }]}>
                    <Text style={{ color: theme.onAccent, fontSize: 10, fontWeight: '800' }}>{it.badge > 99 ? '99+' : it.badge}</Text>
                  </View>
                ) : null}
              </View>
              <Text numberOfLines={1} style={{ color, fontSize: 11, fontWeight: on ? '800' : '600', fontFamily: fonts.body }}>
                {it.label}
              </Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { position: 'absolute', left: 0, right: 0, bottom: 0, paddingHorizontal: 14, paddingBottom: 12, alignItems: 'center' },
  bar: {
    flexDirection: 'row',
    width: '100%',
    maxWidth: 560,
    borderRadius: 34,
    paddingHorizontal: 6,
    paddingVertical: 10,
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 1,
    shadowRadius: 24,
    elevation: 12,
  },
  item: { flex: 1, alignItems: 'center', gap: 4, paddingVertical: 2 },
  badge: { position: 'absolute', top: -6, right: -10, minWidth: 18, height: 18, borderRadius: 9, paddingHorizontal: 4, alignItems: 'center', justifyContent: 'center' },
});
