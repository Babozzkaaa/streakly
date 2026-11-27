import React, { useMemo } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Colors, useColors } from '../theme';

interface StatCardProps {
  label: string;
  value: string;
}

export default function StatCard({ label, value }: StatCardProps) {
  const c = useColors();
  const styles = useMemo(() => makeStyles(c), [c]);
  return (
    <View style={styles.row}>
      <Text style={styles.label}>{label}</Text>
      <Text style={styles.value}>{value}</Text>
    </View>
  );
}

const makeStyles = (c: Colors) =>
  StyleSheet.create({
    row: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      paddingVertical: 12,
    },
    label: {
      color: c.gray,
      fontSize: 13,
      fontWeight: '400',
    },
    value: {
      color: c.ink,
      fontSize: 13,
      fontWeight: '600',
    },
  });
