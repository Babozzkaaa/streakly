import React, { useMemo } from 'react';
import {
  Pressable,
  StyleSheet,
  Text,
  ViewStyle,
  StyleProp,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Colors, radius, useColors } from '../theme';

interface ButtonProps {
  title: string;
  onPress: () => void;
  variant?: 'primary' | 'secondary';
  icon?: React.ComponentProps<typeof Ionicons>['name'];
  disabled?: boolean;
  style?: StyleProp<ViewStyle>;
}

export default function Button({
  title,
  onPress,
  variant = 'primary',
  icon,
  disabled = false,
  style,
}: ButtonProps) {
  const c = useColors();
  const styles = useMemo(() => makeStyles(c), [c]);
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled }}
      onPress={onPress}
      disabled={disabled}
      style={({ pressed }) => [
        styles.base,
        variant === 'primary' ? styles.primary : styles.secondary,
        disabled && styles.disabled,
        pressed && !disabled && styles.pressed,
        style,
      ]}
    >
      {icon !== undefined ? (
        <Ionicons
          name={icon}
          size={18}
          color={variant === 'primary' ? c.onInk : c.ink}
          style={styles.icon}
        />
      ) : null}
      <Text style={[styles.label, variant === 'primary' && styles.labelPrimary]}>
        {title}
      </Text>
    </Pressable>
  );
}

const makeStyles = (c: Colors) =>
  StyleSheet.create({
    base: {
      minHeight: 48,
      paddingHorizontal: 24,
      borderRadius: radius.pill,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
    },
    icon: {
      marginRight: 8,
    },
    primary: {
      backgroundColor: c.ink,
    },
    secondary: {
      backgroundColor: c.surface,
      borderWidth: 1.5,
      borderColor: c.ink,
    },
    disabled: {
      opacity: 0.4,
    },
    pressed: {
      opacity: 0.85,
    },
    label: {
      color: c.ink,
      fontSize: 16,
      fontWeight: '700',
      letterSpacing: 0.2,
    },
    labelPrimary: {
      color: c.onInk,
    },
  });
