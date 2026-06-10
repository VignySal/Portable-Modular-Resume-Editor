import React, { useRef, useState, useEffect, useLayoutEffect, useCallback, type ReactNode } from 'react';
import type { CanvasItem, FontSettings, PersonalInfo, PageBreakConfig, BackgroundFit, CustomBackgroundDef, TemplateSettings } from '../types';
import { FONT_FAMILY_OPTIONS, FONT_SIZE_MIN, FONT_SIZE_MAX, LINE_HEIGHT_OPTIONS, lightenColor, BACKGROUND_PRESETS, MAX_CUSTOM_BACKGROUNDS, BACKGROUND_FIT_LABELS, BACKGROUND_PRESET_STYLES, getCustomBgStyle, resolveBackgroundStyle, DEFAULT_TEMPLATE_SETTINGS, SPACING_PRESETS, getSpacingVars } from '../types';
import { ResumeHeader, ResumeBody } from './ResumeContent';
import TemplateStylePanel from './TemplateStylePanel';
import DropdownMenu from './DropdownMenu';

interface PreviewProps {
  items: CanvasItem[];
  personalInfo: PersonalInfo;
  categoryLabels: Record<string, string>;
  categoryOrder: string[];
  fontSettings: FontSettings;
  onFontSettingsChange: (settings: FontSettings) => void;
  onPageConfigChange: (config: PageBreakConfig) => void;
  zoom: number;
  fitWidth: boolean;
  onZoomChange: (zoom: number) => void;
  onFitWidthChange: (fitWidth: boolean) => void;
  themeColor: string;
  onThemeColorChange: (color: string) => void;
  templateSettings: TemplateSettings;
  onTemplateSettingsChange: (settings: TemplateSettings) => void;
}

const ZOOM_STEP = 10;
const ZOOM_MIN = 25;
const ZOOM_MAX = 200;
const A4_BASE_WIDTH = 794;

type CustomBgEntry = CustomBackgroundDef & { dataUrl: string | null };

// A4 = 210x297mm = 794x1123px (@96dpi).
// Card padding: 28px top/bottom, 24px left/right.
// Content area per page: 794-48=746 px wide, 1123-56=1067 px tall.
const PDF_CARD_HEIGHT = 1123;
const PDF_CARD_RATIO = PDF_CARD_HEIGHT / 794;

function isAvoidBreak(el: Element): boolean {
  const style = window.getComputedStyle(el);
  return style.breakInside === 'avoid' || style.breakInside === 'avoid-page';
}

function computePageOffsets(
  containerEl: HTMLElement,
  contentHeightPerPage: number,
  paddingTop: number,
): number[] {
  const offsets = [0];
  const containerTop = containerEl.getBoundingClientRect().top;
  let currentPageEnd = contentHeightPerPage;

  const topChildren = Array.from(containerEl.children);

  for (const child of topChildren) {
    const relTop = child.getBoundingClientRect().top - containerTop - paddingTop;
    const relBottom = child.getBoundingClientRect().bottom - containerTop - paddingTop;

    if (relBottom <= currentPageEnd + 0.5) {
      continue;
    }

    const subChildren = Array.from(child.children);
    if (subChildren.length === 0) continue;

    let sectionPageEnd = currentPageEnd;
    let pushedBreak = false;

    for (const sub of subChildren) {
      const subRelTop = sub.getBoundingClientRect().top - containerTop - paddingTop;
      const subRelBottom = sub.getBoundingClientRect().bottom - containerTop - paddingTop;

      if (subRelBottom <= sectionPageEnd + 0.5) continue;

      if (isAvoidBreak(sub)) {
        const lastOffset = offsets[offsets.length - 1];
        if (subRelTop > lastOffset) {
          offsets.push(subRelTop);
        }
        sectionPageEnd = subRelTop + contentHeightPerPage;
        pushedBreak = true;
      }
    }

    if (pushedBreak) {
      currentPageEnd = sectionPageEnd;
    }
  }

  return offsets;
}

function A4Pages({ children, cardStyle }: { children: ReactNode; cardStyle: React.CSSProperties }) {
  const measureRef = useRef<HTMLDivElement>(null);
  const [pageHeight, setPageHeight] = useState(0);
  const [contentHeightPerPage, setContentHeightPerPage] = useState(0);
  const [pageOffsets, setPageOffsets] = useState<number[]>([0]);

  useLayoutEffect(() => {
    const el = measureRef.current;
    if (!el) return;
    const computed = window.getComputedStyle(el);
    const padTop = parseFloat(computed.paddingTop) || 0;
    const padBottom = parseFloat(computed.paddingBottom) || 0;
    const w = el.clientWidth;
    const h = Math.round(w * PDF_CARD_RATIO);
    const ch = h - padTop - padBottom;
    setPageHeight(h);
    setContentHeightPerPage(ch);
    const offsets = computePageOffsets(el, ch, padTop);
    setPageOffsets(offsets.length > 0 ? offsets : [0]);
  }, [children, cardStyle]);

  return (
    <div>
      {/* Hidden measurement layer — in normal flow so layout matches visible pages */}
      <div style={{ height: 0, overflow: 'hidden' }} aria-hidden="true">
        <div
          ref={measureRef}
          className="resume-card"
          style={cardStyle}
        >
          {children}
        </div>
      </div>

      {/* A4 pages */}
      <div className="a4-pages">
      {pageHeight > 0 && pageOffsets.map((offset, i) => (
        <div key={i} className="a4-page">
          <div
            className="resume-card"
            style={{ ...cardStyle, height: pageHeight, overflow: 'hidden' }}
          >
            <div style={{ transform: `translateY(-${offset}px)` }}>
              {children}
            </div>
          </div>
        </div>
      ))}
      </div>
    </div>
  );
}

export default function Preview({ items, personalInfo, categoryLabels, categoryOrder, fontSettings, onFontSettingsChange, onPageConfigChange, zoom, fitWidth, onZoomChange, onFitWidthChange, themeColor, onThemeColorChange, templateSettings, onTemplateSettingsChange }: PreviewProps) {
  const [exporting, setExporting] = useState(false);
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error'; filePath?: string } | null>(null);
  const toastTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [showSettings, setShowSettings] = useState(false);
  const [showTemplateStyle, setShowTemplateStyle] = useState(false);

  // Background state
  const [showBackgrounds, setShowBackgrounds] = useState(false);
  const [activeBackground, setActiveBackground] = useState('blank');
  const [customBackgrounds, setCustomBackgrounds] = useState<CustomBgEntry[]>([]);
  const [showCustomBgModal, setShowCustomBgModal] = useState(false);
  const [customBgForm, setCustomBgForm] = useState<{ filePath: string; fit: BackgroundFit; dataUrl: string; opacity: number } | null>(null);
  const bgLoaded = useRef(false);

  const containerRef = useRef<HTMLDivElement>(null);
  const contentRef = useRef<HTMLDivElement>(null);
  const [containerWidth, setContainerWidth] = useState(0);
  const [contentHeight, setContentHeight] = useState(0);
  const [isPanning, setIsPanning] = useState(false);
  const panStart = useRef({ x: 0, y: 0, scrollLeft: 0, scrollTop: 0 });

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const ro = new ResizeObserver((entries) => {
      for (const entry of entries) {
        // Use offsetWidth (includes scrollbar) so scrollbar visibility changes
        // don't cause width fluctuations that trigger zoom oscillation.
        setContainerWidth((entry.target as HTMLElement).offsetWidth);
      }
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  useEffect(() => {
    return () => {
      if (toastTimer.current) clearTimeout(toastTimer.current);
    };
  }, []);

  // Load background settings from localStorage on mount
  useEffect(() => {
    try {
      const saved = localStorage.getItem('resumeBgActive');
      if (saved) setActiveBackground(saved);
      const customsStr = localStorage.getItem('resumeBgCustom');
      if (customsStr) {
        const customs: CustomBgEntry[] = JSON.parse(customsStr);
        // Try to re-read image files to refresh data URLs
        Promise.all(customs.map(async (c) => {
          const dataUrl = await window.electronAPI.readImageAsDataUrl(c.filePath);
          return { ...c, dataUrl };
        })).then((refreshed) => {
          setCustomBackgrounds(refreshed.filter((c) => c.dataUrl !== null));
        }).catch(() => {
          setCustomBackgrounds(customs);
        });
      }
    } catch { /* ignore */ }
    bgLoaded.current = true;
  }, []);

  // Save background settings to localStorage on change
  useEffect(() => {
    if (!bgLoaded.current) return;
    try {
      localStorage.setItem('resumeBgActive', activeBackground);
      localStorage.setItem('resumeBgCustom', JSON.stringify(customBackgrounds));
    } catch { /* ignore */ }
  }, [activeBackground, customBackgrounds]);

  const effectiveZoom = fitWidth && containerWidth > 0
    ? Math.floor(Math.min(ZOOM_MAX, Math.max(ZOOM_MIN, containerWidth / A4_BASE_WIDTH * 100)))
    : zoom;

  const effectiveZoomRef = useRef(effectiveZoom);
  effectiveZoomRef.current = effectiveZoom;

  const scale = effectiveZoom / 100;

  useLayoutEffect(() => {
    const el = contentRef.current;
    if (!el) return;
    setContentHeight(el.scrollHeight);
  }, [effectiveZoom, items, personalInfo, fontSettings, categoryLabels, categoryOrder]);

  const marginBottom = contentHeight > 0 && scale < 1 ? -(contentHeight * (1 - scale)) : 0;

  const bgStyle = (() => {
    if (activeBackground.startsWith('custom-')) {
      const idx = parseInt(activeBackground.slice(7), 10);
      const entry = customBackgrounds[idx];
      if (entry) return getCustomBgStyle(entry.dataUrl, entry.fit, entry.opacity ?? 1);
    }
    return BACKGROUND_PRESET_STYLES[activeBackground] || BACKGROUND_PRESET_STYLES.blank;
  })();

  const cardStyle: React.CSSProperties = {
    fontFamily: fontSettings.family,
    fontSize: `${fontSettings.baseSize}px`,
    lineHeight: fontSettings.lineHeight,
    '--theme-color': themeColor,
    '--theme-color-light': lightenColor(themeColor, 0.82),
    ...getSpacingVars(fontSettings.spacing ?? 2),
    ...bgStyle,
  } as React.CSSProperties;

  const showToast = useCallback((message: string, type: 'success' | 'error', filePath?: string) => {
    if (toastTimer.current) clearTimeout(toastTimer.current);
    setToast({ message, type, filePath });
    toastTimer.current = setTimeout(() => setToast(null), 5000);
  }, []);

  // Sync page config (simple estimate based on item count) for cv_page_cross_config
  useEffect(() => {
    const config: PageBreakConfig = {
      breaks: [{ type: 'header' }],
      pageCount: 1,
      computedAt: Date.now(),
    };
    onPageConfigChange(config);
  }, [items.length, onPageConfigChange]);

  const handleExport = async () => {
    setExporting(true);
    try {
      const result = await window.electronAPI.exportPDF({
        personalInfo,
        items,
        categoryLabels,
        categoryOrder,
        fontSettings,
        themeColor,
        pageBreakConfig: { breaks: [{ type: 'header' }], pageCount: 1, computedAt: 0 },
        backgroundPreset: activeBackground,
        customBackgrounds: customBackgrounds.map(({ filePath, fit, opacity }) => ({ filePath, fit, opacity })),
        templateSettings,
      });
      if (result.success) {
        showToast('PDF 导出成功', 'success', result.path);
      } else if (!result.canceled) {
        showToast('导出失败，请重试', 'error');
      }
    } catch (err) {
      console.error('Export error:', err);
      showToast('导出失败：' + (err instanceof Error ? err.message : '未知错误'), 'error');
    } finally {
      setExporting(false);
    }
  };

  const zoomIn = useCallback(() => {
    onFitWidthChange(false);
    onZoomChange(Math.min(ZOOM_MAX, zoom + ZOOM_STEP));
  }, [zoom, onZoomChange, onFitWidthChange]);

  const zoomOut = useCallback(() => {
    onFitWidthChange(false);
    onZoomChange(Math.max(ZOOM_MIN, zoom - ZOOM_STEP));
  }, [zoom, onZoomChange, onFitWidthChange]);

  const handleFitWidth = useCallback(() => {
    if (fitWidth) {
      onZoomChange(effectiveZoomRef.current);
    }
    onFitWidthChange(!fitWidth);
  }, [fitWidth, onZoomChange, onFitWidthChange]);

  const handleResetZoom = useCallback(() => {
    onFitWidthChange(false);
    onZoomChange(100);
  }, [onZoomChange, onFitWidthChange]);

  const handlePickImage = useCallback(async () => {
    const result = await window.electronAPI.pickImageFile();
    if (result) {
      setCustomBgForm({ filePath: result.filePath, fit: 'fill', dataUrl: result.dataUrl, opacity: 1 });
    }
  }, []);

  const handleConfirmCustomBg = useCallback(() => {
    if (!customBgForm) return;
    setCustomBackgrounds((prev) => {
      const entry: CustomBgEntry = { filePath: customBgForm.filePath, fit: customBgForm.fit, dataUrl: customBgForm.dataUrl, opacity: customBgForm.opacity };
      const next = [...prev, entry];
      return next.slice(0, MAX_CUSTOM_BACKGROUNDS);
    });
    const newIdx = Math.min(customBackgrounds.length, MAX_CUSTOM_BACKGROUNDS - 1);
    setActiveBackground(`custom-${newIdx}`);
    setCustomBgForm(null);
    setShowCustomBgModal(false);
  }, [customBgForm, customBackgrounds.length]);

  const handleCancelCustomBg = useCallback(() => {
    setCustomBgForm(null);
    setShowCustomBgModal(false);
  }, []);

  const handlePanStart = useCallback((e: React.MouseEvent) => {
    const el = containerRef.current;
    if (!el) return;
    panStart.current = { x: e.clientX, y: e.clientY, scrollLeft: el.scrollLeft, scrollTop: el.scrollTop };
    setIsPanning(true);
  }, []);

  useEffect(() => {
    if (!isPanning) return;
    const el = containerRef.current;
    if (!el) return;

    const handleMouseMove = (e: MouseEvent) => {
      el.scrollLeft = panStart.current.scrollLeft - (e.clientX - panStart.current.x);
      el.scrollTop = panStart.current.scrollTop - (e.clientY - panStart.current.y);
    };

    const handleMouseUp = () => setIsPanning(false);

    document.addEventListener('mousemove', handleMouseMove);
    document.addEventListener('mouseup', handleMouseUp);
    return () => {
      document.removeEventListener('mousemove', handleMouseMove);
      document.removeEventListener('mouseup', handleMouseUp);
    };
  }, [isPanning]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (!e.ctrlKey && !e.metaKey) return;

      if (e.key === '=' || e.key === '+') {
        e.preventDefault();
        zoomIn();
      } else if (e.key === '-') {
        e.preventDefault();
        zoomOut();
      } else if (e.key === '0') {
        e.preventDefault();
        onFitWidthChange(false);
        onZoomChange(100);
      }
    };

    const handleWheel = (e: WheelEvent) => {
      if (!e.ctrlKey && !e.metaKey) return;
      e.preventDefault();
      onFitWidthChange(false);
      onZoomChange(Math.max(ZOOM_MIN, Math.min(ZOOM_MAX, zoom - Math.sign(e.deltaY) * ZOOM_STEP)));
    };

    document.addEventListener('keydown', handleKeyDown);
    document.addEventListener('wheel', handleWheel, { passive: false });
    return () => {
      document.removeEventListener('keydown', handleKeyDown);
      document.removeEventListener('wheel', handleWheel);
    };
  }, [zoomIn, zoomOut, onFitWidthChange, onZoomChange, zoom]);

  return (
    <aside className="w-full bg-panel-right flex flex-col h-full">
      <div className="p-3 border-b border-gray-200 shrink-0">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-sm font-bold text-gray-700">实时预览</h2>
          </div>
          <div className="flex items-center gap-1.5">
            <div className="flex items-center gap-0.5 border border-gray-200 rounded bg-white mr-2">
              <button
                onClick={zoomOut}
                disabled={effectiveZoom <= ZOOM_MIN}
                title="缩小 (Ctrl+-)"
                className="text-xs w-6 h-6 flex items-center justify-center text-gray-500 hover:bg-gray-100 rounded disabled:opacity-30 disabled:cursor-not-allowed"
              >
                −
              </button>
              <span className="text-xs text-gray-600 min-w-[2.5rem] text-center select-none">
                {effectiveZoom}%
              </span>
              <button
                onClick={zoomIn}
                disabled={effectiveZoom >= ZOOM_MAX}
                title="放大 (Ctrl++)"
                className="text-xs w-6 h-6 flex items-center justify-center text-gray-500 hover:bg-gray-100 rounded disabled:opacity-30 disabled:cursor-not-allowed"
              >
                +
              </button>
              <button
                onClick={handleResetZoom}
                disabled={effectiveZoom === 100 && !fitWidth}
                title="重置缩放 (Ctrl+0)"
                className="text-xs w-6 h-6 flex items-center justify-center text-gray-500 hover:bg-gray-100 rounded disabled:opacity-30 disabled:cursor-not-allowed"
              >
                1:1
              </button>
              <button
                onClick={handleFitWidth}
                title="适应宽度"
                className={`text-xs px-1.5 h-6 flex items-center justify-center rounded transition-colors ${
                  fitWidth ? 'bg-blue-100 text-blue-700' : 'text-gray-500 hover:bg-gray-100'
                }`}
              >
                ⊡
              </button>
            </div>

            <div className="relative">
              <button
                onClick={() => setShowSettings(!showSettings)}
                className={`text-xs px-2 py-1 rounded transition-colors whitespace-nowrap ${
                  showSettings ? 'bg-blue-100 text-blue-700' : 'text-gray-500 hover:bg-gray-100'
                }`}
              >
                字体设置 ▾
              </button>
              <DropdownMenu open={showSettings} onClose={() => setShowSettings(false)}>
                <div className="flex items-center gap-4 flex-wrap">
                  <div className="flex items-center gap-1.5">
                    <span className="text-xs text-gray-500">字号</span>
                    <input
                      type="number"
                      min={FONT_SIZE_MIN}
                      max={FONT_SIZE_MAX}
                      value={fontSettings.baseSize}
                      onChange={(e) => {
                        const v = parseInt(e.target.value, 10);
                        if (!isNaN(v) && v >= FONT_SIZE_MIN && v <= FONT_SIZE_MAX) {
                          onFontSettingsChange({ ...fontSettings, baseSize: v });
                        }
                      }}
                      className="w-14 text-xs text-center border border-gray-200 rounded px-1 py-1 bg-white focus:outline-none focus:border-blue-400"
                    />
                    <span className="text-xs text-gray-400">px</span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <span className="text-xs text-gray-500">行距</span>
                    <select
                      value={fontSettings.lineHeight}
                      onChange={(e) => onFontSettingsChange({ ...fontSettings, lineHeight: parseFloat(e.target.value) })}
                      className="text-xs border border-gray-200 rounded px-2 py-1 bg-white focus:outline-none focus:border-blue-400"
                    >
                      {LINE_HEIGHT_OPTIONS.map((opt) => (
                        <option key={opt.value} value={opt.value}>{opt.label}</option>
                      ))}
                    </select>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <span className="text-xs text-gray-500">字体</span>
                    <select
                      value={fontSettings.family}
                      onChange={(e) => onFontSettingsChange({ ...fontSettings, family: e.target.value })}
                      className="text-xs border border-gray-200 rounded px-2 py-1 bg-white focus:outline-none focus:border-blue-400"
                    >
                      {FONT_FAMILY_OPTIONS.map((opt) => (
                        <option key={opt.value} value={opt.value}>{opt.label}</option>
                      ))}
                    </select>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <span className="text-xs text-gray-500">段间距</span>
                    <select
                      value={fontSettings.spacing ?? 2}
                      onChange={(e) => onFontSettingsChange({ ...fontSettings, spacing: parseInt(e.target.value, 10) })}
                      className="text-xs border border-gray-200 rounded px-2 py-1 bg-white focus:outline-none focus:border-blue-400"
                    >
                      {SPACING_PRESETS.map((opt) => (
                        <option key={opt.level} value={opt.level}>{opt.label}</option>
                      ))}
                    </select>
                  </div>
                </div>
              </DropdownMenu>
            </div>
            <div className="relative">
              <button
                onClick={() => setShowBackgrounds(!showBackgrounds)}
                className={`text-xs px-2 py-1 rounded transition-colors whitespace-nowrap ${
                  showBackgrounds ? 'bg-blue-100 text-blue-700' : 'text-gray-500 hover:bg-gray-100'
                }`}
              >
                背景 ▾
              </button>
              <DropdownMenu open={showBackgrounds} width="w-[340px]" onClose={() => setShowBackgrounds(false)}>
                <div>
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="text-xs text-gray-500">预设</span>
                    {BACKGROUND_PRESETS.map((preset) => {
                      const isActive = activeBackground === preset.id;
                      const thumbStyle = BACKGROUND_PRESET_STYLES[preset.id] || BACKGROUND_PRESET_STYLES.blank;
                      return (
                        <button
                          key={preset.id}
                          onClick={() => setActiveBackground(preset.id)}
                          title={preset.label}
                          className={`w-8 h-8 rounded border-2 transition-all hover:scale-105 ${
                            isActive ? 'border-blue-500 scale-105' : 'border-gray-300'
                          }`}
                          style={thumbStyle}
                        />
                      );
                    })}
                  </div>
                  <div className="flex items-center gap-2 flex-wrap mt-2">
                    <span className="text-xs text-gray-500">自定义</span>
                    {customBackgrounds.map((entry, idx) => {
                      const bgId = `custom-${idx}`;
                      const isActive = activeBackground === bgId;
                      const thumbStyle: React.CSSProperties = entry.dataUrl
                        ? { backgroundImage: `url(${entry.dataUrl})`, backgroundSize: 'cover', backgroundPosition: 'center' }
                        : { backgroundColor: '#e2e8f0' };
                      return (
                        <button
                          key={idx}
                          onClick={() => setActiveBackground(bgId)}
                          title={entry.filePath.split(/[/\\]/).pop() || `自定义 ${idx + 1}`}
                          className={`w-8 h-8 rounded border-2 transition-all hover:scale-105 overflow-hidden ${
                            isActive ? 'border-blue-500 scale-105' : 'border-gray-300'
                          }`}
                          style={thumbStyle}
                        />
                      );
                    })}
                    {customBackgrounds.length < MAX_CUSTOM_BACKGROUNDS && (
                      <button
                        onClick={() => setShowCustomBgModal(true)}
                        title="添加自定义背景"
                        className="w-8 h-8 rounded border-2 border-dashed border-gray-300 flex items-center justify-center text-gray-400 hover:border-blue-400 hover:text-blue-500 transition-colors"
                      >
                        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>
                      </button>
                    )}
                    {customBackgrounds.length > 0 && (
                      <button
                        onClick={() => {
                          const newCustoms = [...customBackgrounds];
                          newCustoms.pop();
                          setCustomBackgrounds(newCustoms);
                          if (activeBackground === `custom-${customBackgrounds.length - 1}`) {
                            setActiveBackground('blank');
                          }
                        }}
                        title="移除最后一个自定义背景"
                        className="w-8 h-8 rounded border border-gray-200 flex items-center justify-center text-gray-400 hover:text-red-500 hover:border-red-300 transition-colors"
                      >
                        <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round"><line x1="5" y1="12" x2="19" y2="12"/></svg>
                      </button>
                    )}
                  </div>
                </div>
              </DropdownMenu>
            </div>
            <div className="relative">
              <button
                onClick={() => setShowTemplateStyle(!showTemplateStyle)}
                className={`text-xs px-2 py-1 rounded transition-colors whitespace-nowrap ${
                  showTemplateStyle ? 'bg-blue-100 text-blue-700' : 'text-gray-500 hover:bg-gray-100'
                }`}
              >
                模板样式 ▾
              </button>
              <DropdownMenu open={showTemplateStyle} width="w-96" onClose={() => setShowTemplateStyle(false)}>
                <TemplateStylePanel
                  settings={templateSettings}
                  onChange={onTemplateSettingsChange}
                  onClose={() => setShowTemplateStyle(false)}
                />
              </DropdownMenu>
            </div>
            <button
              onClick={handleExport}
              disabled={exporting}
              className="text-xs px-3 py-1.5 bg-blue-600 text-white rounded hover:bg-blue-700
                         disabled:opacity-50 disabled:cursor-not-allowed transition-colors whitespace-nowrap"
            >
              {exporting ? '导出中...' : '导出 PDF'}
            </button>
          </div>
        </div>

      </div>

      <div
        ref={containerRef}
        className={`flex-1 overflow-auto bg-gray-200 p-3 ${isPanning ? 'cursor-grabbing' : 'cursor-grab'}`}
        onMouseDown={handlePanStart}
      >
        <div
          style={{
            width: `${A4_BASE_WIDTH * scale}px`,
            margin: '0 auto',
            overflow: scale < 1 ? 'hidden' : 'visible',
          }}
        >
          <div
            style={{
              transform: `scale(${scale})`,
              transformOrigin: 'top left',
              width: A4_BASE_WIDTH,
              marginBottom,
            }}
          >
            <div ref={contentRef}>
              <A4Pages cardStyle={cardStyle}>
                <ResumeHeader info={personalInfo} templateSettings={templateSettings} />
                <ResumeBody items={items} categoryLabels={categoryLabels} categoryOrder={categoryOrder} templateSettings={templateSettings} />
              </A4Pages>
            </div>
          </div>
        </div>
      </div>

      {toast && (
        <div
          className={`fixed bottom-4 right-4 z-50 px-4 py-2.5 rounded-lg shadow-lg text-sm text-white transition-all duration-300 ${
            toast.type === 'success' ? 'bg-green-600' : 'bg-red-600'
          }`}
        >
          <div>{toast.message}</div>
          {toast.filePath && (
            <div className="flex gap-2 mt-1.5">
              <button
                onClick={async () => {
                  const err = await window.electronAPI.openFile(toast.filePath!);
                  if (err) console.error('打开文件失败:', err);
                }}
                className="text-xs px-2 py-0.5 rounded bg-white/20 hover:bg-white/30 transition-colors"
              >
                打开文件
              </button>
              <button
                onClick={() => {
                  window.electronAPI.openFolder(toast.filePath!);
                }}
                className="text-xs px-2 py-0.5 rounded bg-white/20 hover:bg-white/30 transition-colors"
              >
                打开文件夹
              </button>
            </div>
          )}
        </div>
      )}

      {/* Custom Background Modal */}
      {showCustomBgModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40" onClick={handleCancelCustomBg}>
          <div
            className="bg-white rounded-lg shadow-xl w-[420px] max-h-[90vh] overflow-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-5 py-3 border-b border-gray-200">
              <h3 className="text-sm font-bold text-gray-700">自定义背景</h3>
            </div>
            <div className="p-5 space-y-4">
              {/* Image preview / pick area */}
              <div
                onClick={() => { if (!customBgForm) handlePickImage(); }}
                className={`w-full h-40 rounded-lg border-2 border-dashed flex items-center justify-center cursor-pointer transition-colors ${
                  customBgForm
                    ? 'border-blue-300 bg-gray-50'
                    : 'border-gray-300 hover:border-blue-400 hover:bg-blue-50'
                }`}
                style={customBgForm ? {
                  backgroundImage: `url(${customBgForm.dataUrl})`,
                  backgroundSize: 'contain',
                  backgroundPosition: 'center',
                  backgroundRepeat: 'no-repeat',
                } : {}}
              >
                {!customBgForm && (
                  <div className="text-center text-gray-400">
                    <svg className="mx-auto mb-1" width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round">
                      <rect x="3" y="3" width="18" height="18" rx="2"/>
                      <circle cx="8.5" cy="8.5" r="1.5"/>
                      <polyline points="21,15 16,10 5,21"/>
                    </svg>
                    <span className="text-xs">点击选择图片</span>
                  </div>
                )}
              </div>

              {/* File path display */}
              {customBgForm && (
                <div className="flex items-center gap-2">
                  <span className="text-xs text-gray-500">文件:</span>
                  <span className="text-xs text-gray-700 truncate flex-1" title={customBgForm.filePath}>
                    {customBgForm.filePath.split(/[/\\]/).pop() || customBgForm.filePath}
                  </span>
                  <button
                    onClick={handlePickImage}
                    className="text-xs px-2 py-0.5 text-blue-600 hover:bg-blue-50 rounded transition-colors"
                  >
                    更换
                  </button>
                </div>
              )}

              {/* Fit mode selector */}
              <div>
                <span className="text-xs text-gray-500 block mb-2">契合度</span>
                <div className="flex gap-2 flex-wrap">
                  {BACKGROUND_FIT_LABELS.map((opt) => {
                    const isSel = customBgForm?.fit === opt.value;
                    return (
                      <button
                        key={opt.value}
                        onClick={() => {
                          if (customBgForm) {
                            setCustomBgForm({ ...customBgForm, fit: opt.value });
                          }
                        }}
                        className={`text-xs px-3 py-1.5 rounded border transition-colors ${
                          isSel
                            ? 'border-blue-500 bg-blue-50 text-blue-700'
                            : 'border-gray-200 text-gray-600 hover:border-gray-300'
                        }`}
                      >
                        {opt.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Opacity slider */}
              {customBgForm && (
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <span className="text-xs text-gray-500">不透明度</span>
                    <span className="text-xs text-gray-400">{customBgForm.opacity.toFixed(2)}</span>
                  </div>
                  <input
                    type="range"
                    min="0"
                    max="1"
                    step="0.01"
                    value={customBgForm.opacity}
                    onChange={(e) => setCustomBgForm({ ...customBgForm, opacity: parseFloat(e.target.value) })}
                    className="w-full h-1.5 bg-gray-200 rounded-full appearance-none cursor-pointer accent-blue-600"
                  />
                  <div className="flex justify-between mt-0.5">
                    <span className="text-[10px] text-gray-400">0</span>
                    <span className="text-[10px] text-gray-400">1</span>
                  </div>
                </div>
              )}
            </div>

            <div className="px-5 py-3 border-t border-gray-200 flex justify-end gap-2">
              <button
                onClick={handleCancelCustomBg}
                className="text-xs px-4 py-1.5 rounded border border-gray-200 text-gray-600 hover:bg-gray-50 transition-colors"
              >
                取消
              </button>
              <button
                onClick={handleConfirmCustomBg}
                disabled={!customBgForm}
                className="text-xs px-4 py-1.5 rounded bg-blue-600 text-white hover:bg-blue-700 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
              >
                确定
              </button>
            </div>
          </div>
        </div>
      )}
    </aside>
  );
}
