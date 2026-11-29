import React, { useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, TextInput, useWindowDimensions, View } from 'react-native';
import { Button } from '../components/Button';
import { Text } from '../components/Text';
import { Produce, PRODUCE, ProduceEntry } from '../produce';
import { normalize } from '../text';
import { fonts, MAX_WIDTH, radius, useTheme } from '../theme';
import { LOCATION_LABEL } from '../types';

interface Props {
  onAdd: (entries: ProduceEntry[]) => void;
  onClose: () => void;
}

type Group = Produce['group'];

const GROUPS: { key: Group; label: string }[] = [
  { key: 'fruits', label: 'Fruits' },
  { key: 'legumes', label: 'Légumes' },
  { key: 'frais', label: 'Viandes, œufs' },
  { key: 'boulangerie', label: 'Pain' },
];

export function ProduceScreen({ onAdd, onClose }: Props) {
  const theme = useTheme();
  const { width } = useWindowDimensions();
  const [group, setGroup] = useState<Group>('fruits');
  const [query, setQuery] = useState('');
  const [counts, setCounts] = useState<Record<string, number>>({});

  const cols = width >= 900 ? 6 : width >= 600 ? 5 : width >= 400 ? 4 : 3;

  const list = useMemo(() => {
    const q = normalize(query).trim();
    return PRODUCE.filter((p) => (q ? normalize(p.name).includes(q) : p.group === group));
  }, [group, query]);

  const total = Object.values(counts).reduce((a, b) => a + b, 0);
  const kinds = Object.values(counts).filter((n) => n > 0).length;

  const bump = (name: string, delta: number) =>
    setCounts((c) => {
      const n = Math.max(0, Math.min(99, (c[name] ?? 0) + delta));
      const next = { ...c };
      if (n === 0) delete next[name];
      else next[name] = n;
      return next;
    });

  const submit = () => {
    const entries: ProduceEntry[] = PRODUCE.filter((p) => counts[p.name] > 0).map((p) => ({
      name: p.name,
      location: p.location,
      days: p.days,
      quantity: counts[p.name],
      category: p.category,
    }));
    if (entries.length > 0) onAdd(entries);
  };

  const tile = (p: Produce) => {
    const n = counts[p.name] ?? 0;
    return (
      <View key={p.name} style={{ width: `${100 / cols}%`, padding: 4 }}>
        <Pressable
          onPress={() => bump(p.name, 1)}
          accessibilityRole="button"
          accessibilityLabel={`Ajouter ${p.name}`}
          style={[
            styles.tile,
            {
              backgroundColor: n > 0 ? theme.primarySoft : theme.card,
              borderColor: n > 0 ? theme.primary : theme.border,
            },
          ]}
        >
          <Text style={{ fontSize: 30 }}>{p.emoji}</Text>
          <Text numberOfLines={2} style={{ color: theme.text, fontSize: 13, fontWeight: '600', textAlign: 'center' }}>
            {p.name}
          </Text>
          {n > 0 ? (
            <View style={styles.stepper}>
              <Pressable onPress={() => bump(p.name, -1)} hitSlop={8} accessibilityLabel={`Retirer un ${p.name}`} style={[styles.stepBtn, { backgroundColor: theme.fill }]}>
                <Text style={{ color: theme.text, fontWeight: '800', fontSize: 16 }}>−</Text>
              </Pressable>
              <Text style={{ color: theme.text, fontWeight: '800', fontSize: 15, minWidth: 18, textAlign: 'center' }}>{n}</Text>
              <Pressable onPress={() => bump(p.name, 1)} hitSlop={8} accessibilityLabel={`Ajouter un ${p.name}`} style={[styles.stepBtn, { backgroundColor: theme.primary }]}>
                <Text style={{ color: theme.onPrimary, fontWeight: '800', fontSize: 16 }}>+</Text>
              </Pressable>
            </View>
          ) : (
            <Text style={{ color: theme.muted, fontSize: 11 }}>{LOCATION_LABEL[p.location]}</Text>
          )}
        </Pressable>
      </View>
    );
  };

  return (
    <View style={{ flex: 1 }}>
      <View style={styles.top}>
        <Pressable onPress={onClose} hitSlop={10} accessibilityRole="button" accessibilityLabel="Retour">
          <Text style={{ color: theme.primary, fontWeight: '700', fontSize: 15 }}>‹ Retour</Text>
        </Pressable>
        <Text display style={{ color: theme.text, fontSize: 26, fontWeight: '800', marginTop: 6 }}>
          Produits à l’unité
        </Text>
        <Text style={{ color: theme.muted, fontSize: 14, marginTop: 2 }}>
          Fruits, légumes, viandes, œufs, pain : touchez pour ajouter à l’unité. La date est estimée ; vous pourrez la corriger ensuite.
        </Text>
        <TextInput
          value={query}
          onChangeText={setQuery}
          placeholder="Rechercher (pomme, œufs, baguette…)"
          placeholderTextColor={theme.muted}
          style={[styles.search, { backgroundColor: theme.card, borderColor: theme.border, color: theme.text, fontFamily: fonts.body }]}
        />
        {!query && (
          <View style={[styles.seg, { backgroundColor: theme.fill }]}>
            {GROUPS.map(({ key: g, label }) => {
              const on = g === group;
              return (
                <Pressable
                  key={g}
                  onPress={() => setGroup(g)}
                  accessibilityRole="tab"
                  accessibilityState={{ selected: on }}
                  style={[styles.segBtn, on && { backgroundColor: theme.card }]}
                >
                  <Text numberOfLines={1} style={{ color: on ? theme.text : theme.muted, fontWeight: '700', fontSize: 13 }}>
                    {label}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        )}
      </View>

      <ScrollView contentContainerStyle={styles.grid} keyboardShouldPersistTaps="handled">
        {list.length === 0 ? (
          <Text style={{ color: theme.muted, padding: 20 }}>Aucun résultat. Utilisez « Saisir » pour un autre produit.</Text>
        ) : (
          list.map(tile)
        )}
      </ScrollView>

      <View style={[styles.footer, { backgroundColor: theme.bg }]}>
        <Button
          title={total > 0 ? `Ajouter ${total} article${total > 1 ? 's' : ''} (${kinds} produit${kinds > 1 ? 's' : ''})` : 'Choisissez des produits'}
          onPress={submit}
          disabled={total === 0}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  top: { paddingHorizontal: 20, paddingTop: 14, gap: 8, width: '100%', maxWidth: MAX_WIDTH + 200, alignSelf: 'center' },
  search: { borderWidth: 1, borderRadius: radius.control, paddingHorizontal: 14, paddingVertical: 12, fontSize: 16, marginTop: 6 },
  seg: { flexDirection: 'row', borderRadius: radius.control, padding: 4 },
  segBtn: { flex: 1, alignItems: 'center', paddingVertical: 9, borderRadius: radius.control - 4 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', paddingHorizontal: 16, paddingTop: 8, paddingBottom: 24, width: '100%', maxWidth: MAX_WIDTH + 200, alignSelf: 'center' },
  tile: { borderWidth: 1.5, borderRadius: radius.control, alignItems: 'center', justifyContent: 'center', paddingVertical: 12, paddingHorizontal: 4, gap: 4, minHeight: 112 },
  stepper: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 2 },
  stepBtn: { width: 26, height: 26, borderRadius: 13, alignItems: 'center', justifyContent: 'center' },
  footer: { padding: 16, width: '100%', maxWidth: MAX_WIDTH + 200, alignSelf: 'center' },
});
