import React from 'react';
import { StyleSheet, View } from 'react-native';
import { Alerts } from '../allergens';
import { radius, useTheme } from '../theme';
import { Text } from './Text';

const list = (items: { short: string }[]) =>
  items.length > 1 ? `${items.slice(0, -1).map((a) => a.short).join(', ')} et ${items[items.length - 1].short}` : items[0]?.short ?? '';

/** Alerte allergène : « Contient du lactose », « Peut contenir des traces de l’œuf », ou « non vérifié ». */
export function AllergenAlert({ alerts, unverified }: { alerts: Alerts; unverified?: boolean }) {
  const theme = useTheme();
  if (alerts.contains.length === 0 && alerts.traces.length === 0) {
    if (!unverified) return null;
    return (
      <View style={[styles.box, { backgroundColor: theme.warnSoft, borderColor: theme.warn }]}>
        <Text style={{ color: theme.text, fontWeight: '800' }}>Allergènes non vérifiés</Text>
        <Text style={{ color: theme.text, fontSize: 13, lineHeight: 18 }}>
          Aucun ingrédient connu pour ce produit : lisez l’emballage.
        </Text>
      </View>
    );
  }
  const danger = alerts.contains.length > 0;
  return (
    <View
      accessibilityRole="alert"
      style={[styles.box, { backgroundColor: danger ? theme.dangerSoft : theme.warnSoft, borderColor: danger ? theme.danger : theme.warn }]}
    >
      {alerts.contains.length > 0 && (
        <Text style={{ color: theme.text, fontWeight: '800', fontSize: 16 }}>
          ⚠️ Contient {list(alerts.contains)}
        </Text>
      )}
      {alerts.traces.length > 0 && (
        <Text style={{ color: theme.text, fontWeight: '700' }}>Peut contenir des traces {list(alerts.traces).replace(/^du /, 'de ').replace(/^de l’/, 'd’')}</Text>
      )}
      <Text style={{ color: theme.muted, fontSize: 12, lineHeight: 17 }}>
        D’après Open Food Facts et la liste d’ingrédients : vérifiez toujours l’emballage.
      </Text>
    </View>
  );
}

/** Pastille compacte pour la liste du stock. */
export function AllergenTag({ alerts }: { alerts: Alerts }) {
  const theme = useTheme();
  if (alerts.contains.length === 0 && alerts.traces.length === 0) return null;
  const danger = alerts.contains.length > 0;
  const shown = danger ? alerts.contains : alerts.traces;
  return (
    <Text style={{ color: danger ? theme.danger : theme.warn, fontSize: 12, fontWeight: '800' }}>
      {danger ? '⚠️' : '⚠'} {shown.map((a) => a.emoji).join(' ')} {danger ? 'Contient' : 'Traces'} {shown.map((a) => a.short.replace(/^(du|de la|de l’|des|de) /, '')).join(', ')}
    </Text>
  );
}

const styles = StyleSheet.create({
  box: { borderWidth: 1.5, borderRadius: radius.control, padding: 14, gap: 4 },
});
