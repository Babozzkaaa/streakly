import React from 'react';
import { Feather, Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { View } from 'react-native';
import type { TrackerIcon, TrackerTab } from '../tracker';

export function HabitGlyph({
  icon,
  size = 17,
  color,
}: {
  icon: TrackerIcon;
  size?: number;
  color: string;
}) {
  if (icon === 'dumbbell') {
    return <MaterialCommunityIcons name="dumbbell" size={size} color={color} />;
  }
  const map: Record<Exclude<TrackerIcon, 'dumbbell'>, React.ComponentProps<typeof Feather>['name']> = {
    target: 'target',
    sun: 'sun',
    book: 'book-open',
    droplet: 'droplet',
    shield: 'smartphone',
    pen: 'edit-3',
  };
  return <Feather name={map[icon]} size={size} color={color} />;
}

export function TabGlyph({ tab, color }: { tab: TrackerTab; color: string }) {
  if (tab === 'today') {
    return <Feather name="sun" size={19} color={color} />;
  }
  if (tab === 'tasks') {
    return <Feather name="check-square" size={18} color={color} />;
  }
  if (tab === 'habits') {
    return (
      <View
        style={{
          width: 17,
          height: 17,
          borderRadius: 3,
          borderWidth: 1.7,
          borderColor: color,
          overflow: 'hidden',
        }}
      >
        <View
          style={{
            height: 5,
            borderBottomWidth: 1.5,
            borderColor: color,
          }}
        />
        <View style={{ flex: 1, flexDirection: 'row' }}>
          <View style={{ width: 5, borderRightWidth: 1.5, borderColor: color }} />
          <View
            style={{
              flex: 1,
              flexDirection: 'row',
              alignItems: 'center',
              justifyContent: 'space-evenly',
              paddingHorizontal: 1,
            }}
          >
            <View style={{ width: 2.5, height: 2.5, borderRadius: 1.25, backgroundColor: color }} />
            <View style={{ width: 2.5, height: 2.5, borderRadius: 1.25, backgroundColor: color }} />
          </View>
        </View>
      </View>
    );
  }
  return (
    <View
      style={{
        width: 17,
        height: 17,
        borderLeftWidth: 1.7,
        borderBottomWidth: 1.7,
        borderColor: color,
        flexDirection: 'row',
        alignItems: 'flex-end',
        justifyContent: 'space-around',
        paddingLeft: 2,
        paddingBottom: 2,
      }}
    >
      <View style={{ width: 2, height: 4, borderRadius: 1, backgroundColor: color }} />
      <View style={{ width: 2, height: 8, borderRadius: 1, backgroundColor: color }} />
      <View style={{ width: 2, height: 6, borderRadius: 1, backgroundColor: color }} />
    </View>
  );
}

export function FlameGlyph({ size = 13, color }: { size?: number; color: string }) {
  return <Ionicons name="flame" size={size} color={color} />;
}

export function TrophyGlyph({ size = 17, color }: { size?: number; color: string }) {
  return <MaterialCommunityIcons name="trophy-outline" size={size} color={color} />;
}
