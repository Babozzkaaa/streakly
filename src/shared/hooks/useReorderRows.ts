import { useCallback, useRef } from 'react';
import type { ElementRef } from 'react';
import { View } from 'react-native';
import type { ReorderRowBounds } from '../ui/ReorderPressable';

export function useReorderRows() {
  const nodes = useRef(new Map<string, ElementRef<typeof View>>());
  const register = useCallback((id: string, node: ElementRef<typeof View> | null) => {
    if (node) nodes.current.set(id, node);
    else nodes.current.delete(id);
  }, []);
  const getRows = useCallback(
    () =>
      Promise.all(
        [...nodes.current].map(
          ([id, node]) =>
            new Promise<ReorderRowBounds | undefined>((resolve) => {
              node.measureInWindow((_x, top, _width, height) =>
                resolve(
                  Number.isFinite(top) && height > 0 ? { id, top, bottom: top + height } : undefined,
                ),
              );
            }),
        ),
      ).then((rows) =>
        rows.filter((row): row is ReorderRowBounds => row !== undefined).sort((a, b) => a.top - b.top),
      ),
    [],
  );

  return { register, getRows };
}
