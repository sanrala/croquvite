import React, { useMemo, useState } from 'react';
import { Platform, Pressable, ScrollView, Share, StyleSheet, TextInput, View } from 'react-native';
import { Button } from '../components/Button';
import { Text } from '../components/Text';
import { Backup, backupFileName, ParsedBackup, parseBackup } from '../backupLogic';
import { confirmAction } from '../dialog';
import { fonts, MAX_WIDTH, radius, useTheme } from '../theme';
import { LogEntry, summarize } from '../wasteLogic';

interface Props {
  log: LogEntry[];
  getBackup: () => Backup;
  onImport: (data: Extract<ParsedBackup, { ok: true }>) => Promise<{ items: number; shopping: number }>;
  onClearLog: () => void;
  onBack: () => void;
}

const PERIODS = [
  { days: 7, label: '7 jours' },
  { days: 30, label: '30 jours' },
  { days: 365, label: '1 an' },
];

export function DataScreen({ log, getBackup, onImport, onClearLog, onBack }: Props) {
  const theme = useTheme();
  const [days, setDays] = useState(30);
  const [message, setMessage] = useState<string | null>(null);
  const [pasted, setPasted] = useState('');
  const stats = useMemo(() => summarize(log, days), [log, days]);

  const exportBackup = async () => {
    const json = JSON.stringify(getBackup(), null, 2);
    try {
      if (Platform.OS === 'web') {
        const blob = new Blob([json], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = backupFileName();
        document.body.appendChild(a);
        a.click();
        a.remove();
        setTimeout(() => URL.revokeObjectURL(url), 2000);
        setMessage('Sauvegarde téléchargée.');
      } else {
        // Ouvre le menu de partage : « Enregistrer dans Drive », e-mail, Notes, messagerie…
        await Share.share({ title: backupFileName(), message: json });
        setMessage('Sauvegarde prête : choisissez où la garder (Drive, e-mail, Notes…).');
      }
    } catch {
      setMessage('Impossible de créer la sauvegarde.');
    }
  };

  const runImport = async (text: string) => {
    const parsed = parseBackup(text);
    if (!parsed.ok) {
      setMessage(parsed.error);
      return;
    }
    const r = await onImport(parsed);
    setPasted('');
    setMessage(
      r.items + r.shopping === 0
        ? 'Rien de nouveau : tout était déjà dans l’application.'
        : `Importé : ${r.items} produit${r.items > 1 ? 's' : ''}, ${r.shopping} article${r.shopping > 1 ? 's' : ''} de courses.`,
    );
  };

  const pickFile = () => {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = 'application/json,.json';
    input.onchange = () => {
      const file = input.files?.[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = () => void runImport(String(reader.result ?? ''));
      reader.readAsText(file);
    };
    input.click();
  };

  const card = [styles.card, { backgroundColor: theme.card }];

  return (
    <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
      <Pressable onPress={onBack} hitSlop={10} accessibilityRole="button" accessibilityLabel="Retour">
        <Text style={{ color: theme.primary, fontWeight: '700', fontSize: 15 }}>‹ Retour</Text>
      </Pressable>
      <Text display style={{ color: theme.text, fontSize: 26, fontWeight: '800' }}>
        Gaspillage et sauvegarde
      </Text>

      <View style={card}>
        <Text display style={[styles.h, { color: theme.text }]}>Ce que vous jetez</Text>
        <View style={[styles.seg, { backgroundColor: theme.fill }]}>
          {PERIODS.map((p) => {
            const on = p.days === days;
            return (
              <Pressable
                key={p.days}
                onPress={() => setDays(p.days)}
                accessibilityRole="tab"
                accessibilityState={{ selected: on }}
                style={[styles.segBtn, on && { backgroundColor: theme.card }]}
              >
                <Text style={{ color: on ? theme.text : theme.muted, fontWeight: '700', fontSize: 13 }}>{p.label}</Text>
              </Pressable>
            );
          })}
        </View>

        {stats.used + stats.thrown === 0 ? (
          <Text style={{ color: theme.muted, fontSize: 14, lineHeight: 20 }}>
            Rien d’enregistré sur cette période. Quand vous retirez un produit (« Terminé », « Retirer… » ou « Jeter »), il est compté ici.
          </Text>
        ) : (
          <>
            <View style={styles.numbers}>
              <View style={styles.num}>
                <Text display style={{ color: theme.ok, fontSize: 34, fontWeight: '800' }}>{stats.used}</Text>
                <Text style={{ color: theme.muted, fontSize: 13 }}>utilisés</Text>
              </View>
              <View style={styles.num}>
                <Text display style={{ color: stats.thrown > 0 ? theme.danger : theme.ok, fontSize: 34, fontWeight: '800' }}>{stats.thrown}</Text>
                <Text style={{ color: theme.muted, fontSize: 13 }}>jetés</Text>
              </View>
              <View style={styles.num}>
                <Text display style={{ color: theme.text, fontSize: 34, fontWeight: '800' }}>{stats.thrownPercent} %</Text>
                <Text style={{ color: theme.muted, fontSize: 13 }}>gaspillé</Text>
              </View>
            </View>

            {stats.top.length > 0 ? (
              <View style={{ gap: 6 }}>
                <Text style={{ color: theme.text, fontWeight: '700', fontSize: 14 }}>Les plus jetés</Text>
                {stats.top.map((t) => (
                  <View key={t.name} style={styles.topRow}>
                    <Text style={{ color: theme.text, flex: 1, fontSize: 14 }} numberOfLines={1}>{t.name}</Text>
                    <Text style={{ color: theme.danger, fontWeight: '700', fontSize: 14 }}>×{t.qty}</Text>
                  </View>
                ))}
              </View>
            ) : (
              <Text style={{ color: theme.ok, fontSize: 14, fontWeight: '600' }}>Rien jeté sur cette période, bravo.</Text>
            )}
            <Button
              title="Effacer l’historique"
              variant="ghost"
              onPress={() => confirmAction('Effacer l’historique ?', 'Les statistiques repartent de zéro. Vos produits ne sont pas touchés.', 'Effacer', onClearLog, true)}
            />
          </>
        )}
        <Text style={{ color: theme.muted, fontSize: 12 }}>
          Ces statistiques restent sur cet appareil.
        </Text>
      </View>

      <View style={card}>
        <Text display style={[styles.h, { color: theme.text }]}>Sauvegarde</Text>
        <Text style={{ color: theme.muted, fontSize: 14, lineHeight: 20 }}>
          Un fichier avec vos produits, votre liste de courses et l’historique. Utile avant de changer de téléphone ou pour garder une copie.
        </Text>
        <Button title={Platform.OS === 'web' ? 'Télécharger la sauvegarde' : 'Exporter la sauvegarde'} onPress={() => void exportBackup()} />

        <Text style={{ color: theme.text, fontWeight: '700', fontSize: 14, marginTop: 6 }}>Restaurer</Text>
        <Text style={{ color: theme.muted, fontSize: 13, lineHeight: 19 }}>
          Les produits de la sauvegarde sont ajoutés à ceux d’aujourd’hui. Rien n’est supprimé ni remplacé.
        </Text>
        {Platform.OS === 'web' ? (
          <Button title="Choisir un fichier…" variant="secondary" onPress={pickFile} />
        ) : (
          <>
            <TextInput
              value={pasted}
              onChangeText={setPasted}
              placeholder="Collez ici le contenu de la sauvegarde"
              placeholderTextColor={theme.muted}
              multiline
              autoCapitalize="none"
              autoCorrect={false}
              style={[styles.paste, { backgroundColor: theme.bg, borderColor: theme.border, color: theme.text, fontFamily: fonts.body }]}
            />
            <Button title="Importer" variant="secondary" disabled={!pasted.trim()} onPress={() => void runImport(pasted)} />
          </>
        )}
        {message ? (
          <Text style={{ color: theme.primary, fontSize: 14, fontWeight: '600' }} accessibilityLiveRegion="polite">
            {message}
          </Text>
        ) : null}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: { padding: 20, gap: 14, paddingBottom: 56, width: '100%', maxWidth: MAX_WIDTH, alignSelf: 'center' },
  card: { borderRadius: radius.sheet, padding: 16, gap: 12 },
  h: { fontSize: 18, fontWeight: '700' },
  seg: { flexDirection: 'row', borderRadius: radius.control, padding: 4 },
  segBtn: { flex: 1, alignItems: 'center', paddingVertical: 9, borderRadius: radius.control - 4 },
  numbers: { flexDirection: 'row', justifyContent: 'space-around' },
  num: { alignItems: 'center' },
  topRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  paste: { borderWidth: 1, borderRadius: radius.control, padding: 12, minHeight: 90, fontSize: 13, textAlignVertical: 'top' },
});
