import React, { useCallback, useEffect, useState } from 'react';
import { AppState, ScrollView, StyleSheet, View } from 'react-native';
import { Button } from '../components/Button';
import { Text } from '../components/Text';
import {
  getNotificationStatus,
  NotificationStatus,
  openSystemSettings,
  requestNotificationPermission,
  sendTestNotification,
} from '../notifications';
import { REMINDER_HOUR } from '../reminderLogic';
import { MAX_WIDTH, radius, useTheme } from '../theme';

interface Props {
  onBack: () => void;
}

export function RemindersScreen({ onBack }: Props) {
  const theme = useTheme();
  const [status, setStatus] = useState<NotificationStatus | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  const refresh = useCallback(() => {
    getNotificationStatus().then(setStatus).catch(() => setStatus(null));
  }, []);

  useEffect(() => {
    refresh();
    // Au retour des réglages du téléphone, on relit l'état.
    const sub = AppState.addEventListener('change', (s) => s === 'active' && refresh());
    return () => sub.remove();
  }, [refresh]);

  const allow = async () => {
    if (status && !status.canAskAgain && !status.granted) {
      openSystemSettings();
      return;
    }
    await requestNotificationPermission();
    refresh();
  };

  const test = async () => {
    setMessage(null);
    try {
      await sendTestNotification();
      setMessage('Test envoyé : la notification arrive dans 5 secondes. Vous pouvez quitter l’application.');
    } catch {
      setMessage('Impossible d’envoyer le test. Vérifiez l’autorisation ci-dessus.');
    }
  };

  const card = [styles.card, { backgroundColor: theme.card, borderColor: theme.border }];

  return (
    <ScrollView contentContainerStyle={styles.content}>
      <Text display style={{ color: theme.text, fontSize: 26, fontWeight: '800' }}>
        Rappels
      </Text>

      {status && !status.supported ? (
        <View style={card}>
          <Text style={{ color: theme.text, lineHeight: 21 }}>
            Le site ne peut pas envoyer de notification quand il est fermé. Dans la fiche d’un produit, choisissez une date
            de rappel puis ajoutez-la à votre agenda : c’est lui qui vous prévient, sur iPhone comme sur ordinateur.
          </Text>
        </View>
      ) : (
        <>
          <View style={card}>
            <Text display style={{ color: status?.granted ? theme.ok : theme.danger, fontSize: 17, fontWeight: '700' }}>
              {status == null ? 'Vérification…' : status.granted ? 'Notifications autorisées' : 'Notifications bloquées'}
            </Text>
            <Text style={{ color: theme.muted, lineHeight: 20 }}>
              {status?.granted
                ? `${status.scheduled} rappel${status.scheduled > 1 ? 's' : ''} programmé${status.scheduled > 1 ? 's' : ''} sur cet appareil, chaque fois à ${REMINDER_HOUR} h.`
                : 'Sans autorisation, aucun rappel ne s’affichera. Autorisez-les pour être prévenu avant la fin de vos produits.'}
            </Text>
            {status && !status.granted && (
              <Button
                title={status.canAskAgain ? 'Autoriser les notifications' : 'Ouvrir les réglages du téléphone'}
                onPress={() => void allow()}
              />
            )}
            {status?.granted && <Button title="Envoyer une notification de test" variant="secondary" onPress={() => void test()} />}
            {message ? <Text style={{ color: theme.muted, lineHeight: 20 }}>{message}</Text> : null}
          </View>

          <View style={card}>
            <Text display style={{ color: theme.text, fontSize: 17, fontWeight: '700' }}>
              Comment ça marche
            </Text>
            <Text style={{ color: theme.muted, lineHeight: 21 }}>
              Sans date de rappel choisie, vous êtes prévenu 3 jours avant et la veille pour un produit du frigo, 7 jours
              avant et la veille pour un produit hors frigo. Avec une date de rappel, seule celle-ci compte. Les rappels sont programmés sur chaque appareil : ils fonctionnent
              sans connexion internet.
            </Text>
          </View>

          <View style={card}>
            <Text display style={{ color: theme.text, fontSize: 17, fontWeight: '700' }}>
              Si rien n’apparaît sur Android
            </Text>
            <Text style={{ color: theme.muted, lineHeight: 21 }}>
              Ouvrez Réglages, Applications, Croqu’Vite, Batterie, puis choisissez « Sans restriction » : certains
              téléphones (Xiaomi, Samsung, Huawei, Oppo) arrêtent sinon l’application et ses rappels. Vérifiez aussi que
              la catégorie « Dates d’expiration » est activée dans Notifications.
            </Text>
            <Button title="Ouvrir les réglages de l’application" variant="secondary" onPress={openSystemSettings} />
          </View>
        </>
      )}

      <Button title="Retour" variant="secondary" onPress={onBack} />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: { padding: 20, gap: 12, paddingBottom: 56, width: '100%', maxWidth: MAX_WIDTH, alignSelf: 'center' },
  card: { borderWidth: 1, borderRadius: radius.sheet, padding: 16, gap: 10 },
});
