/**
 * Dialog and ConfirmationDialog with destructive-action tone.
 */
import React from 'react';
import {Modal, Pressable, StyleSheet, View} from 'react-native';
import {Button} from './Button';
import {Text} from './Text';
import {useTheme} from './theme';

export interface DialogProps {
  visible: boolean;
  title: string;
  message?: string;
  onClose: () => void;
  children?: React.ReactNode;
}

export function Dialog({visible, title, message, onClose, children}: DialogProps) {
  const theme = useTheme();
  return (
    <Modal transparent visible={visible} animationType="fade" onRequestClose={onClose}>
      <Pressable style={styles.overlay} onPress={onClose} accessibilityLabel="Close dialog">
        <Pressable
          style={[styles.card, {backgroundColor: theme.palette.surface, borderRadius: theme.radii.lg}]}
          onPress={() => undefined}>
          <Text variant="heading">{title}</Text>
          {message ? (
            <Text variant="body" color="secondary" style={styles.message}>
              {message}
            </Text>
          ) : null}
          {children}
        </Pressable>
      </Pressable>
    </Modal>
  );
}

export interface ConfirmationDialogProps {
  visible: boolean;
  title: string;
  message: string;
  confirmLabel: string;
  onConfirm: () => void;
  onDismiss: () => void;
  destructive?: boolean;
  loading?: boolean;
}

export function ConfirmationDialog({
  visible,
  title,
  message,
  confirmLabel,
  onConfirm,
  onDismiss,
  destructive,
  loading,
}: ConfirmationDialogProps) {
  return (
    <Dialog visible={visible} title={title} message={message} onClose={onDismiss}>
      <View style={styles.actions}>
        <Button label="Cancel" variant="secondary" onPress={onDismiss} style={{flex: 1}} />
        <Button
          label={confirmLabel}
          variant={destructive ? 'destructive' : 'primary'}
          onPress={onConfirm}
          loading={loading}
          style={{flex: 1}}
        />
      </View>
    </Dialog>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(15, 27, 51, 0.55)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
  },
  card: {
    width: '100%',
    maxWidth: 420,
    padding: 24,
    borderWidth: 1,
  },
  message: {
    marginTop: 8,
  },
  actions: {
    flexDirection: 'row',
    gap: 12,
    marginTop: 24,
  },
});
