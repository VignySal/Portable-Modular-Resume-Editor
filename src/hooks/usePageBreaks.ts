import { useRef, useLayoutEffect, useState, useCallback } from 'react';
import type { FormatConfig, PageBreakConfig, CanvasItem } from '../types';
import { computePageBreaks } from '../utils/pageBreakEngine';

export function usePageBreaks(
  formatConfig: FormatConfig,
  items: CanvasItem[],
) {
  const measureRef = useRef<HTMLDivElement>(null);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const [pageConfig, setPageConfig] = useState<PageBreakConfig>({
    breaks: [{ type: 'header' }],
    pageCount: 1,
    computedAt: 0,
  });

  const recompute = useCallback(() => {
    const el = measureRef.current;
    if (!el) return;
    const config = computePageBreaks(el, formatConfig);
    setPageConfig(config);
  }, [formatConfig]);

  useLayoutEffect(() => {
    if (timerRef.current) clearTimeout(timerRef.current);
    timerRef.current = setTimeout(recompute, 50);
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, [recompute, items]);

  return { measureRef, pageConfig };
}
