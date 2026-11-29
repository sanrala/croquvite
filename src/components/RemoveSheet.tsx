import React, { useEffect, useState } from 'react';
import { Modal, Pressable, StyleSheet, View } from 'react-native';
import { radius, useTheme } from '../theme';
import type { FoodItem } from '../types';
import type { Reason } from '../wasteLogic';
import { Button } from './Button';
import { Text } from './Text';

interface Props {
  item: FoodItem | null;
  /** Raison proposée au départ (« jeté » pour un produit périmé). */
  defaultReason: Reason;
  onClose: () => void;
  onConfirm: (item: FoodItem, qty: number, reason: Reason) => void;
}

/** Retrait partiel : « j'ai utilisé 2 pommes sur 5 ». */
export function RemoveSheet({ item, defaultReason, onClose, onConfirm }: Props) {
  const theme = useTheme();
  const [qty, setQty] = useState(1);
  const [reason, setReason] = useState<Reason>(defaultReason);

  useEffect(() => {
    if (item) {
      setQty(1);
      setReason(defaultReason);
    }
  }, [item, defaultReason]);

  if (!item) return null;
  const left = item.quantity - qty;
  const verb = reason === 'used' ? 'utilisé' : 'jeté';

  return (
    <Modal transparent animationType="fade" visible onRequestClose={onClose}>
      <Pressable style={styles.backdrop} onPress={onClose} accessibilityLabel="Fermer" />
      <View style={styles.wrap} pointerEvents="box-none">
        <View style={[styles.sheet, { backgroundColor: theme.card }]}>
          <Text display style={{ color: theme.text, fontSize: 19, fontWeight: '700' }} numberOfLines={2}>
            {item.name}
          </Text>
          <Text style={{ color: theme.muted, fontSize: 14 }}>
            Vous en avez {item.quantity}. Combien en avez-vous {verb} ?
          </Text>

          <View style={[styles.seg, { backgroundColor: theme.fill }]}>
            {(['used', 'thrown'] as Reason[]).map((r) => {
              const on = r === reason;
              return (
                <Pressable
                  key={r}
                  onPress={() => setReason(r)}
                  accessibilityRole="tab"
                  accessibilityState={{ selected: on }}
                  style={[styles.segBtn, on && { backgroundColor: theme.card }]}
                >
                  <Text style={{ color: on ? theme.text : theme.muted, fontWeight: '700', fontSize: 14 }}>
                    {r === 'used' ? 'Utilisé / mangé' : 'Jeté'}
                  </Text>
                </Pressable>
              );
            })}
          </View>

          <View style={styles.stepper}>
            <Pressable
              onPress={() => setQty((q) => Math.max(1, q - 1))}
              accessibilityLabel="Moins"
              style={[styles.stepBtn, { backgroundColor: theme.fill }]}
            >
              <Text style={{ color: theme.text, fontSize: 24, fontWeight: '800' }}>−</Text>
            </Pressable>
            <Text display style={{ color: theme.text, fontSize: 40, fontWeight: '800', minWidth: 64, textAlign: 'center' }}>
              {qty}
            </Text>
            <Pressable
              onPress={() => setQty((q) => Math.min(item.quantity, q + 1))}
              accessibilityLabel="Plus"
              style={[styles.stepBtn, { backgroundColor: theme.primary }]}
            >
              <Text style={{ color: theme.onPrimary, fontSize: 24, fontWeight: '800' }}>+</Text>
            </Pressable>
          </View>

          <Text style={{ color: theme.muted, fontSize: 14, textAlign: 'center' }}>
            {left > 0 ? `Il en restera ${left}.` : 'Le produit sera retiré de la liste.'}
          </Text>

          <Button title={`Valider (${qty} ${verb}${qty > 1 ? 's' : ''})`} onPress={() => onConfirm(item, qty, reason)} />
          {item.quantity > 1 && qty < item.quantity ? (
            <Button
              title={`Tout est ${reason === 'used' ? 'fini' : 'jeté'} (${item.quantity})`}
              variant="secondary"
              onPress={() => onConfirm(item, item.quantity, reason)}
            />
          ) : null}
          <Button title="Annuler" variant="ghost" onPress={onClose} />
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: { ...StyleSheet.absoluteFillObject, backgroundColor: 'rgba(0,0,0,0.45)' },
  wrap: { flex: 1, justifyContent: 'flex-end', alignItems: 'center' },
  sheet: {
    width: '100%',
    maxWidth: 480,
    borderTopLeftRadius: radius.sheet,
    borderTopRightRadius: radius.sheet,
    padding: 20,
    paddingBottom: 28,
    gap: 12,
  },
  seg: { flexDirection: 'row', borderRadius: radius.control, padding: 4 },
  segBtn: { flex: 1, alignItems: 'center', paddingVertical: 9, borderRadius: radius.control - 4 },
  stepper: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 16 },
  stepBtn: { width: 52, height: 52, borderRadius: 26, alignItems: 'center', justifyContent: 'center' },
});
