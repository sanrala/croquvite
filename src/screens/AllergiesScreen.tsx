import React from 'react';
import { ScrollView, StyleSheet, Switch, View } from 'react-native';
import { ALLERGENS, AllergenKey } from '../allergens';
import { Button } from '../components/Button';
import { Text } from '../components/Text';
import { MAX_WIDTH, radius, useTheme } from '../theme';

interface Props {
  selected: AllergenKey[];
  onChange: (next: AllergenKey[]) => void;
  traces: boolean;
  onTraces: (on: boolean) => void;
  onBack: () => void;
}

export function AllergiesScreen({ selected, onChange, traces, onTraces, onBack }: Props) {
  const theme = useTheme();
  const toggle = (k: AllergenKey) => onChange(selected.includes(k) ? selected.filter((x) => x !== k) : [...selected, k]);

  return (
    <ScrollView contentContainerStyle={styles.content}>
      <Text display style={{ color: theme.text, fontSize: 26, fontWeight: '800' }}>
        Allergies et intolérances
      </Text>
      <Text style={{ color: theme.muted, lineHeight: 21 }}>
        Cochez ce qui vous concerne : l’appli vous alerte quand un produit scanné ou en stock en contient, ou peut en contenir des traces.
      </Text>

      <View style={[styles.card, { backgroundColor: theme.card, borderColor: theme.border }]}>
        {ALLERGENS.map((a, i) => (
          <View key={a.key} style={[styles.row, i > 0 && { borderTopWidth: 1, borderTopColor: theme.border }]}>
            <Text style={{ fontSize: 24 }}>{a.emoji}</Text>
            <View style={{ flex: 1, gap: 2 }}>
              <Text style={{ color: theme.text, fontWeight: '700', fontSize: 15 }}>{a.label}</Text>
              <Text style={{ color: theme.muted, fontSize: 12 }}>{a.hint}</Text>
            </View>
            <Switch
              value={selected.includes(a.key)}
              onValueChange={() => toggle(a.key)}
              accessibilityLabel={a.label}
              trackColor={{ true: theme.primary }}
            />
          </View>
        ))}
      </View>

      <View style={[styles.card, { backgroundColor: theme.card, borderColor: theme.border }]}>
        <View style={styles.row}>
          <View style={{ flex: 1, gap: 2 }}>
            <Text style={{ color: theme.text, fontWeight: '700', fontSize: 15 }}>Signaler aussi les traces</Text>
            <Text style={{ color: theme.muted, fontSize: 12, lineHeight: 17 }}>
              Mention « peut contenir… » déclarée par le fabricant. Désactivé : seuls les ingrédients comptent.
            </Text>
          </View>
          <Switch value={traces} onValueChange={onTraces} accessibilityLabel="Signaler aussi les traces" trackColor={{ true: theme.primary }} />
        </View>
      </View>

      <View style={[styles.card, styles.note, { backgroundColor: theme.warnSoft, borderColor: theme.warn }]}>
        <Text style={{ color: theme.text, fontWeight: '800' }}>À savoir</Text>
        <Text style={{ color: theme.text, fontSize: 13, lineHeight: 19 }}>
          Les alertes s’appuient sur Open Food Facts, une base collaborative qui peut être incomplète ou périmée, et sur la lecture
          des ingrédients. Elles ne remplacent pas l’étiquette : en cas d’allergie, relisez toujours l’emballage, surtout quand
          l’appli dit « non vérifié ». Ce réglage est enregistré sur cet appareil.
        </Text>
      </View>

      <Button title="Retour" variant="secondary" onPress={onBack} />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: { padding: 20, gap: 12, paddingBottom: 56, width: '100%', maxWidth: MAX_WIDTH, alignSelf: 'center' },
  card: { borderWidth: 1, borderRadius: radius.sheet, overflow: 'hidden' },
  note: { padding: 16, gap: 6 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 14 },
});
