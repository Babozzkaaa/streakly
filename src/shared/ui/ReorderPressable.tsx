import React, { useEffect, useRef, useState } from 'react';
import { Platform, Pressable, type PressableProps, type ViewStyle } from 'react-native';
import { colors } from '../theme';

export interface ReorderRowBounds {
  id: string;
  top: number;
  bottom: number;
}

export function nearestReorderTarget(
  rows: ReorderRowBounds[],
  id: string,
  center: number,
): string | undefined {
  const target = rows.reduce<ReorderRowBounds | undefined>((closest, row) => {
    if (!closest) return row;
    return Math.abs((row.top + row.bottom) / 2 - center) <
      Math.abs((closest.top + closest.bottom) / 2 - center)
      ? row
      : closest;
  }, undefined)?.id;
  return target === id ? undefined : target;
}

const holdDelay = 260;
const moveThreshold = 8;
const webStyle = { userSelect: 'none', cursor: 'auto' } as ViewStyle;
const webDragStyle = { outlineColor: colors.blue, outlineWidth: 1, outlineStyle: 'solid', outlineOffset: -1 } as ViewStyle;

interface ReorderPressableProps extends PressableProps {
  rowId: string;
  getRows?: () => Promise<ReorderRowBounds[]>;
  onMoveTo?: (sourceId: string, targetId: string) => void;
  onDragStateChange?: (dragging: boolean) => void;
  reorderDisabled?: boolean;
}

export default function ReorderPressable({
  rowId,
  getRows,
  onMoveTo,
  onDragStateChange,
  reorderDisabled,
  onPress,
  style,
  ...props
}: ReorderPressableProps) {
  const enabled = Boolean(getRows && onMoveTo && !reorderDisabled);
  const [holding, setHolding] = useState(false);
  const start = useRef<{ x: number; y: number; timer?: ReturnType<typeof setTimeout> } | null>(null);
  const positions = useRef<Promise<ReorderRowBounds[]> | null>(null);
  const suppressPress = useRef(false);

  useEffect(() => () => {
    clearTimeout(start.current?.timer);
    onDragStateChange?.(false);
  }, [onDragStateChange]);

  const cancel = () => {
    clearTimeout(start.current?.timer);
    start.current = null;
    positions.current = null;
    setHolding(false);
    onDragStateChange?.(false);
  };

  const activate = () => {
    if (!getRows) return;
    positions.current = getRows().catch(() => []);
    suppressPress.current = true;
    setHolding(true);
    onDragStateChange?.(true);
  };

  const finish = async (endY: number) => {
    const origin = start.current;
    const rowsPending = positions.current;
    cancel();
    if (!origin || !rowsPending || Math.abs(endY - origin.y) <= moveThreshold) return;
    const rows = await rowsPending;
    const source = rows.find((row) => row.id === rowId);
    if (!source) return;
    const center = (source.top + source.bottom) / 2 + endY - origin.y;
    const target = nearestReorderTarget(rows, rowId, center);
    if (target) onMoveTo?.(rowId, target);
  };

  const moveBy = async (offset: -1 | 1) => {
    const rows = await getRows?.().catch(() => []);
    if (!rows) return;
    const from = rows.findIndex((row) => row.id === rowId);
    const target = from >= 0 ? rows[from + offset] : undefined;
    if (target) onMoveTo?.(rowId, target.id);
  };

  const web = {
    onPointerDown: (event) => {
      const { isPrimary, button, clientX, clientY, pointerId } = event.nativeEvent;
      if (!isPrimary || button !== 0) return;
      cancel();
      const element = event.currentTarget as unknown as HTMLElement;
      const timer = setTimeout(() => {
        if (!element.isConnected) return;
        element.setPointerCapture(pointerId);
        activate();
      }, holdDelay);
      start.current = { x: clientX, y: clientY, timer };
    },
    onPointerMove: (event) => {
      if (!start.current || positions.current) return;
      const { clientX, clientY } = event.nativeEvent;
      if (Math.hypot(clientX - start.current.x, clientY - start.current.y) > moveThreshold) cancel();
    },
    onPointerUp: (event) => void finish(event.nativeEvent.clientY),
    onPointerLeave: () => {
      if (!positions.current) cancel();
    },
    onPointerCancel: cancel,
    onKeyDown: (event) => {
      const { key, altKey } = event.nativeEvent;
      if (!altKey || (key !== 'ArrowUp' && key !== 'ArrowDown')) return;
      event.preventDefault();
      void moveBy(key === 'ArrowUp' ? -1 : 1);
    },
  } satisfies Pick<PressableProps, 'onPointerDown' | 'onPointerMove' | 'onPointerUp' | 'onPointerLeave' |
    'onPointerCancel' | 'onKeyDown'>;

  const native = {
    delayLongPress: holdDelay,
    onLongPress: (event) => {
      const { pageX, pageY } = event.nativeEvent;
      start.current = { x: pageX, y: pageY };
      activate();
    },
    cancelable: !holding,
    onTouchEnd: (event) => void finish(event.nativeEvent.pageY),
    onTouchCancel: cancel,
  } satisfies PressableProps;

  return (
    <Pressable
      {...props}
      {...(enabled && (Platform.OS === 'web' ? web : native))}
      accessibilityActions={enabled ? [
        { name: 'decrement', label: 'Move up' },
        { name: 'increment', label: 'Move down' },
      ] : undefined}
      onAccessibilityAction={({ nativeEvent }) => {
        if (!enabled) return;
        if (nativeEvent.actionName === 'increment') void moveBy(1);
        if (nativeEvent.actionName === 'decrement') void moveBy(-1);
      }}
      onPressIn={() => { suppressPress.current = false; }}
      onPress={(event) => {
        if (!suppressPress.current) onPress?.(event);
      }}
      style={(state) => [
        typeof style === 'function' ? style(state) : style,
        Platform.OS === 'web' && enabled && webStyle,
        Platform.OS === 'web' && holding && webDragStyle,
        holding && { backgroundColor: colors.surface },
      ]}
    />
  );
}
