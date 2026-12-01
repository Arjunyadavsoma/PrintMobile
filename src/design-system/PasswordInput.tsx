/**
 * Password input with a show/hide toggle. Never logs or stores the value.
 */
import React, {useState} from 'react';
import {Pressable, StyleSheet, View} from 'react-native';
import MaterialIcons from 'react-native-vector-icons/MaterialIcons';
import {TextInput, TextInputProps} from './TextInput';
import {useTheme} from './theme';

export function PasswordInput(props: Omit<TextInputProps, 'secureTextEntry'>) {
  const [hidden, setHidden] = useState(true);
  const theme = useTheme();
  const toggleLabel = hidden ? 'Show password' : 'Hide password';
  return (
    <View>
      <TextInput
        {...props}
        secureTextEntry={hidden}
        autoCapitalize="none"
        autoCorrect={false}
        textContentType="password"
      />
      <Pressable
        onPress={() => setHidden(prev => !prev)}
        accessibilityRole="button"
        accessibilityLabel={toggleLabel}
        hitSlop={8}
        style={styles.toggle}>
        <MaterialIcons name={hidden ? 'visibility-off' : 'visibility'} size={20} color={theme.palette.inkMuted} />
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  toggle: {
    position: 'absolute',
    right: 8,
    bottom: 28,
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
