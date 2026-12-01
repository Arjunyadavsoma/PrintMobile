/**
 * Bottom sheet: modal surface sliding from the bottom, with drag-to-close
 * via the grab handle tap area. Keyboard-aware by design (children manage
 * their own KeyboardAvoidingView when needed).
 */
import React from 'react';
import {Modal, Pressable, StyleSheet, View, ScrollView} from 'react-native';
import {IconButton} from './IconButton';
import {Text} from './Text';
import {useTheme} from './theme';

export interface BottomSheetProps {
  visible: boolean;
  title?: string;
  onClose: () => void;
  children: React.ReactNode;
}

export function BottomSheet({visible, title, onClose, children}: BottomSheetProps) {
  const theme = useTheme();
  return (
    <Modal transparent visible={visible} animationType="slide" onRequestClose={onClose}>
      <Pressable style={styles.overlay} onPress={onClose} accessibilityLabel="Close sheet">
        <Pressable
          style={[
            styles.sheet,
            {
              backgroundColor: theme.palette.surface,
              borderTopLeftRadius: theme.radii.xl,
              borderTopRightRadius: theme.radii.xl,
            },
          ]}
          onPress={() => undefined}>
          <View style={styles.header}>
            <View style={[styles.handle, {backgroundColor: theme.palette.borderStrong}]} />
            {title ? (
              <View style={styles.titleRow}>
                <Text variant="heading" style={styles.title}>
                  {title}
                </Text>
                <IconButton icon="close" label="Close" onPress={onClose} />
              </View>
            ) : null}
          </View>
          <ScrollView bounces={false} style={styles.content}>
            {children}
          </ScrollView>
        </Pressable>
      </Pressable>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(15, 27, 51, 0.55)',
    justifyContent: 'flex-end',
  },
  sheet: {
    maxHeight: '85%',
    paddingBottom: 32,
  },
  header: {
    paddingTop: 8,
    paddingHorizontal: 16,
  },
  handle: {
    alignSelf: 'center',
    width: 36,
    height: 4,
    borderRadius: 2,
    marginTop: 8,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 8,
  },
  title: {
    flex: 1,
  },
  content: {
    paddingHorizontal: 16,
    paddingTop: 8,
  },
});
