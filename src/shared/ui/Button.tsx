import TrackerText from './TrackerText';
import React from 'react';
import { Pressable, StyleSheet, ViewStyle, StyleProp } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { colors, radius } from '../theme';

interface ButtonProps {
  title: string;
  onPress: () => void;
  variant?: 'primary' | 'secondary';
  icon?: React.ComponentProps<typeof Feather>['name'];
  disabled?: boolean;
  style?: StyleProp<ViewStyle>;
  textColor?: string;
}

export default function Button({
  title,
  onPress,
  variant = 'primary',
  icon,
  disabled = false,
  style,
  textColor,
}: ButtonProps) {
  const iconColor = textColor ?? (variant === 'primary' ? colors.white : colors.ink);
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={title}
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
        <Feather name={icon} size={15} color={iconColor} style={styles.icon} />
      ) : null}
      <TrackerText
        style={[
          styles.label,
          variant === 'primary' && styles.labelPrimary,
          textColor ? { color: textColor } : null,
        ]}
      >
        {title}
      </TrackerText>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: {
    minHeight: 44,
    paddingHorizontal: 16,
    borderRadius: radius.pill,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  icon: {
    marginRight: 6,
  },
  primary: {
    backgroundColor: colors.blue,
    paddingHorizontal: 18,
  },
  secondary: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
  },
  disabled: {
    opacity: 0.4,
  },
  pressed: {
    opacity: 0.85,
  },
  label: {
    color: colors.ink,
    fontSize: 14,
    fontWeight: '600',
  },
  labelPrimary: {
    color: colors.white,
    fontWeight: '700',
  },
});
