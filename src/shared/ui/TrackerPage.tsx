import React, { type ReactNode } from 'react';
import { Feather } from '@expo/vector-icons';
import { Pressable, ScrollView, StyleSheet, View, useWindowDimensions } from 'react-native';
import TrackerText from './TrackerText';
import { colors } from '../theme';

export default function TrackerPage({
  title,
  subtitle,
  backLabel = 'Back',
  onBack,
  children,
}: {
  title: string;
  subtitle?: string;
  backLabel?: string;
  onBack: () => void;
  children: ReactNode;
}) {
  const { width } = useWindowDimensions();
  const horizontal = Math.min(18, Math.max(12, Math.round(width * 0.04)));
  return (
    <View style={styles.page}>
      <ScrollView
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
        contentContainerStyle={[styles.content, { paddingHorizontal: horizontal }]}
      >
        <View style={styles.header}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={backLabel}
            onPress={onBack}
            style={styles.back}
          >
            <Feather name="chevron-left" size={16} color={colors.ink} />
            <TrackerText style={styles.backLabel}>{backLabel}</TrackerText>
          </Pressable>
          <View style={styles.fill}>
            <TrackerText
              face="display"
              accessibilityRole="header"
              style={[styles.heading, styles.right]}
            >
              {title}
            </TrackerText>
            {subtitle ? (
              <TrackerText style={[styles.subtitle, styles.right]}>
                {subtitle}
              </TrackerText>
            ) : null}
          </View>
        </View>
        {children}
      </ScrollView>
    </View>
  );
}

export function TrackerAction({
  title,
  detail,
  glyph,
  onPress,
  danger,
  children,
  disabled,
}: {
  title: string;
  detail?: string;
  glyph?: React.ComponentProps<typeof Feather>['name'];
  onPress?: () => void;
  danger?: boolean;
  children?: ReactNode;
  disabled?: boolean;
}) {
  const contents = (
    <>
      {glyph ? (
        <Feather name={glyph} size={17} color={danger ? colors.dangerText : colors.muted} />
      ) : null}
      <View style={styles.actionCopy}>
        <TrackerText style={[styles.label, danger && styles.danger]}>{title}</TrackerText>
        {detail ? <TrackerText style={styles.meta}>{detail}</TrackerText> : null}
      </View>
      {children ?? (onPress ? <Feather name="chevron-right" size={17} color={colors.muted} /> : null)}
    </>
  );
  return onPress ? (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={title}
      accessibilityHint={detail}
      accessibilityState={{ disabled }}
      onPress={onPress}
      disabled={disabled}
      style={({ pressed }) => [styles.row, (pressed || disabled) && styles.dim]}
    >
      {contents}
    </Pressable>
  ) : (
    <View style={styles.row}>{contents}</View>
  );
}

export const trackerPageStyles = StyleSheet.create({
  group: { gap: 8 },
  section: {
    fontSize: 17,
    fontWeight: '700',
    lineHeight: 21,
    color: colors.ink,
  },
  card: {
    borderRadius: 20,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.card,
    overflow: 'hidden',
  },
  padded: { padding: 14, gap: 10 },
  divider: { height: 1, backgroundColor: colors.border },
  body: { color: colors.muted, fontSize: 13, lineHeight: 19 },
  title: { color: colors.ink, fontSize: 15, fontWeight: '700' },
  error: { color: colors.dangerText, fontSize: 12, fontWeight: '600', lineHeight: 16 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 8, flexWrap: 'wrap' },
  input: {
    color: colors.ink,
    backgroundColor: colors.inset,
    borderWidth: 1,
    borderColor: colors.outline,
    borderRadius: 14,
    paddingHorizontal: 12,
    paddingVertical: 10,
    minHeight: 44,
    fontSize: 14,
  },
  pill: {
    backgroundColor: colors.card,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: colors.border,
    minHeight: 44,
    paddingHorizontal: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  pillSelected: { borderColor: colors.blueRing, backgroundColor: colors.blueSoft },
});

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: colors.bg },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10, paddingBottom: 2 },
  back: {
    minHeight: 44,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    borderRadius: 999,
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.border,
    paddingLeft: 10,
    paddingRight: 14,
  },
  content: {
    paddingTop: 16,
    paddingBottom: 20,
    gap: 20,
    width: '100%',
  },
  heading: { color: colors.ink, fontSize: 17, fontWeight: '700', lineHeight: 21 },
  subtitle: { color: colors.muted, fontSize: 13, lineHeight: 17 },
  right: { textAlign: 'right' },
  backLabel: { color: colors.ink, fontSize: 13, fontWeight: '600' },
  fill: { flex: 1, gap: 1 },
  actionCopy: { flex: 1, gap: 2 },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 12,
    paddingHorizontal: 14,
    minHeight: 54,
    gap: 12,
  },
  label: { color: colors.ink, fontSize: 14, fontWeight: '600', lineHeight: 18 },
  meta: { color: colors.muted, fontSize: 12, lineHeight: 17 },
  danger: { color: colors.dangerText },
  dim: { opacity: 0.65 },
});
