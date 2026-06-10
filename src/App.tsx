import React, { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import {
  DndContext,
  DragOverlay,
  PointerSensor,
  KeyboardSensor,
  useSensor,
  useSensors,
  rectIntersection,
  type DragStartEvent,
  type DragEndEvent,
} from '@dnd-kit/core';
import { sortableKeyboardCoordinates, arrayMove } from '@dnd-kit/sortable';
import type { Material, MaterialCategory, CanvasItem as CanvasItemType, FontSettings, PersonalInfo, CustomCategoryDef, SavedResume, PageBreakConfig, ResumeTab, BinMaterial, TemplateSettings, AppConfig } from './types';
import { createCanvasItem, DEFAULT_FONT_SETTINGS, DEFAULT_PERSONAL_INFO, DEFAULT_PREVIEW_SETTINGS, DEFAULT_THEME_COLOR, DEFAULT_TEMPLATE_SETTINGS, BUILT_IN_CATEGORIES, BUILT_IN_LABELS } from './types';
import Sidebar from './components/Sidebar';
import Canvas from './components/Canvas';
import Preview from './components/Preview';
import ResizeHandle from './components/ResizeHandle';
import MaterialItem from './components/MaterialItem';
import SaveDialog from './components/SaveDialog';
import ConfirmDialog from './components/ConfirmDialog';
import SavedResumesPage from './components/SavedResumesPage';
import ResumeTabs from './components/ResumeTabs';
import BinPage from './components/BinPage';

function generateResumeId(): string {
  return 'res_' + Math.random().toString(36).slice(2, 10);
}

function createDefaultTab(name: string, personalInfo?: PersonalInfo, resumeId?: string, fontSettings?: FontSettings, themeColor?: string, templateSettings?: TemplateSettings): ResumeTab {
  return {
    id: crypto.randomUUID(),
    resumeId: resumeId ?? generateResumeId(),
    name,
    canvasItems: [],
    personalInfo: personalInfo ?? DEFAULT_PERSONAL_INFO,
    fontSettings: fontSettings ?? DEFAULT_FONT_SETTINGS,
    themeColor: themeColor ?? DEFAULT_THEME_COLOR,
    pageBreakConfig: { breaks: [{ type: 'header' }], pageCount: 1, computedAt: 0 },
    templateSettings: templateSettings ?? { ...DEFAULT_TEMPLATE_SETTINGS },
    isDirty: false,
  };
}

export default function App() {
  const [materials, setMaterials] = useState<Material[]>([]);
  const [binMaterials, setBinMaterials] = useState<BinMaterial[]>([]);
  const [tabs, setTabs] = useState<ResumeTab[]>([createDefaultTab('resume')]);
  const [activeTabId, setActiveTabId] = useState<string>(tabs[0].id);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [activeDragData, setActiveDragData] = useState<{ type: string; item: any } | null>(null);
  const [customCategories, setCustomCategories] = useState<CustomCategoryDef[]>([]);
  const containerRef = useRef<HTMLDivElement>(null);
  const saveIntentRef = useRef<'save-only' | 'save-and-go'>('save-only');
  const closeAfterSaveTabId = useRef<string | null>(null);
  const personalInfoLoaded = useRef(false);
  const customCategoriesLoaded = useRef(false);
  const tabCounterRef = useRef(1);
  const previewSettingsLoaded = useRef(false);
  const [previewZoom, setPreviewZoom] = useState(DEFAULT_PREVIEW_SETTINGS.zoom);
  const [previewFitWidth, setPreviewFitWidth] = useState(DEFAULT_PREVIEW_SETTINGS.fitWidth);
  const [defaultFontSettings, setDefaultFontSettings] = useState(DEFAULT_FONT_SETTINGS);
  const [defaultThemeColor, setDefaultThemeColor] = useState(DEFAULT_THEME_COLOR);
  const MIN_PCT = 18;
  const PREVIEW_PX = 530;

  // Derived active tab
  const activeTab = useMemo(
    () => tabs.find((t) => t.id === activeTabId) ?? tabs[0],
    [tabs, activeTabId],
  );
  const canvasItems = activeTab.canvasItems;
  const personalInfo = activeTab.personalInfo;
  const fontSettings = activeTab.fontSettings;
  const themeColor = activeTab.themeColor;
  const pageBreakConfig = activeTab.pageBreakConfig;
  const templateSettings = activeTab.templateSettings;

  // Update a single active tab property
  const updateActiveTab = useCallback(
    (updates: Partial<ResumeTab>, markDirty = true) => {
      setTabs((prev) =>
        prev.map((t) =>
          t.id === activeTabId ? { ...t, ...updates, ...(markDirty ? { isDirty: true } : {}) } : t,
        ),
      );
    },
    [activeTabId],
  );

  const [leftPct, setLeftPct] = useState(() => {
    const w = window.innerWidth;
    let rp = (PREVIEW_PX / w) * 100;
    if (rp > 100 / 3) rp = 100 / 3;
    return (100 - rp) / 2;
  });
  const [rightPct, setRightPct] = useState(() => {
    const w = window.innerWidth;
    let rp = (PREVIEW_PX / w) * 100;
    if (rp > 100 / 3) rp = 100 / 3;
    return rp;
  });

  // Page state
  const [page, setPage] = useState<'editor' | 'saved' | 'bin'>('editor');
  const [showSettings, setShowSettings] = useState(false);
  const [appConfig, setAppConfig] = useState<AppConfig>({});
  const [showSaveDialog, setShowSaveDialog] = useState(false);
  const [closingTabId, setClosingTabId] = useState<string | null>(null);
  const [savedResumeNames, setSavedResumeNames] = useState<string[]>([]);

  const categoryLabels = useMemo(() => {
    const labels: Record<string, string> = { ...BUILT_IN_LABELS };
    for (const c of customCategories) {
      labels[c.id] = c.name;
    }
    return labels;
  }, [customCategories]);

  const [categoryOrder, setCategoryOrder] = useState<string[]>(() => [
    ...BUILT_IN_CATEGORIES,
    ...customCategories.map((c) => c.id),
  ]);

  useEffect(() => {
    setCategoryOrder((prev) => {
      const customIds = customCategories.map((c) => c.id);
      const filtered = prev.filter((id) => BUILT_IN_CATEGORIES.includes(id as any) || customIds.includes(id));
      const newIds = customIds.filter((id) => !filtered.includes(id));
      return [...filtered, ...newIds];
    });
  }, [customCategories]);

  const handleReorderCategories = useCallback((fromIndex: number, toIndex: number) => {
    setCategoryOrder((prev) => {
      const next = [...prev];
      const [moved] = next.splice(fromIndex, 1);
      next.splice(toIndex, 0, moved);
      return next;
    });
  }, []);

  const isCustomCategory = useCallback((cat: MaterialCategory) => {
    return !BUILT_IN_CATEGORIES.includes(cat);
  }, []);

  const handleAddCustomCategory = useCallback((name: string) => {
    setCustomCategories((prev) => {
      const maxIdx = prev.reduce((max, c) => Math.max(max, c.folderIndex || 0), 0);
      const def = { id: `custom_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`, name: name.trim(), folderIndex: maxIdx + 1 };
      return [...prev, def];
    });
  }, []);

  const handleRenameCustomCategory = useCallback((id: string, name: string) => {
    setCustomCategories((prev) => prev.map((c) => (c.id === id ? { ...c, name: name.trim() } : c)));
  }, []);

  const handleDeleteCustomCategory = useCallback((id: string) => {
    setCustomCategories((prev) => prev.filter((c) => c.id !== id));
    // Also remove all materials belonging to this category
    setMaterials((prev) => prev.filter((m) => m.category !== id));
  }, []);

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 8 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates })
  );

  // Load materials and personal info from disk on mount
  useEffect(() => {
    window.electronAPI.loadMaterials().then((data) => {
      if (data.length > 0) setMaterials(data);
    }).catch((err) => {
      console.error('Failed to load materials:', err);
    });
    window.electronAPI.loadPersonalInfo().then((data) => {
      if (data) {
        const normalized = { ...data, customFields: data.customFields ?? [] };
        setTabs((prev) =>
          prev.map((t, i) => (i === 0 ? { ...t, personalInfo: normalized } : t)),
        );
      }
      personalInfoLoaded.current = true;
    }).catch((err) => {
      console.error('Failed to load personal info:', err);
      personalInfoLoaded.current = true;
    });
    window.electronAPI.loadCustomCategories().then((data) => {
      if (data.length > 0) setCustomCategories(data);
      customCategoriesLoaded.current = true;
    }).catch((err) => {
      console.error('Failed to load custom categories:', err);
      customCategoriesLoaded.current = true;
    });
  }, []);

  // Load preview settings on mount
  useEffect(() => {
    window.electronAPI.loadPreviewSettings().then((data) => {
      if (data) {
        setPreviewZoom(data.zoom ?? DEFAULT_PREVIEW_SETTINGS.zoom);
        setPreviewFitWidth(data.fitWidth ?? DEFAULT_PREVIEW_SETTINGS.fitWidth);
        if (data.leftPanelPct && data.rightPanelPct) {
          setLeftPct(data.leftPanelPct);
          setRightPct(data.rightPanelPct);
        }
        if (data.defaultFontSettings) {
          setDefaultFontSettings(data.defaultFontSettings);
        }
        if (data.themeColor) {
          setDefaultThemeColor(data.themeColor);
        }
      }
      previewSettingsLoaded.current = true;
    }).catch(() => {
      previewSettingsLoaded.current = true;
    });
  }, []);

  // Load app config on mount
  useEffect(() => {
    window.electronAPI.loadConfig().then((cfg) => {
      if (cfg) setAppConfig(cfg);
    }).catch(() => {});
  }, []);

  // Listen for native menu File > Settings
  useEffect(() => {
    return window.electronAPI.onOpenSettings(() => {
      setShowSettings(true);
    });
  }, []);

  // Save preview settings to disk on change (debounced)
  useEffect(() => {
    if (!previewSettingsLoaded.current) return;
    const timer = setTimeout(() => {
      window.electronAPI.savePreviewSettings({
        zoom: previewZoom,
        fitWidth: previewFitWidth,
        defaultFontSettings,
        themeColor: defaultThemeColor,
        leftPanelPct: leftPct,
        rightPanelPct: rightPct,
      }).catch(() => {});
    }, 400);
    return () => clearTimeout(timer);
  }, [previewZoom, previewFitWidth, defaultFontSettings, defaultThemeColor, leftPct, rightPct]);

  // Save personal info to disk on change (skip before initial load to avoid overwriting with defaults)
  useEffect(() => {
    if (!personalInfoLoaded.current) return;
    window.electronAPI.savePersonalInfo(personalInfo).catch((err) => {
      console.error('Failed to save personal info:', err);
    });
  }, [personalInfo]);

  // Save custom categories to disk on change
  useEffect(() => {
    if (!customCategoriesLoaded.current) return;
    window.electronAPI.saveCustomCategories(customCategories).catch((err) => {
      console.error('Failed to save custom categories:', err);
    });
  }, [customCategories]);

  // --- Material CRUD ---
  const handleSaveMaterial = useCallback(async (material: Material) => {
    if (!material.title.trim()) {
      alert('请填写标题');
      return;
    }
    setMaterials((prev) => {
      const idx = prev.findIndex((m) => m.id === material.id);
      if (idx >= 0) {
        const next = [...prev];
        next[idx] = material;
        return next;
      }
      return [...prev, material];
    });
    try {
      await window.electronAPI.saveMaterial(material);
    } catch (err) {
      console.error('Failed to save material:', err);
    }
  }, []);

  const handleDeleteMaterial = useCallback(async (material: Material) => {
    setMaterials((prev) => prev.filter((m) => m.id !== material.id));
    try {
      await window.electronAPI.deleteMaterial(material);
    } catch (err) {
      console.error('Failed to delete material:', err);
    }
  }, []);

  const handleRestoreMaterial = useCallback(async (material: BinMaterial) => {
    try {
      await window.electronAPI.restoreMaterial(material);
      const { deletedAt, originalDir, categoryName, folderIndex, ...rest } = material;

      // Re-create custom category if it was deleted after the material was binned
      if (!BUILT_IN_CATEGORIES.includes(material.category) && categoryName) {
        setCustomCategories((prev) => {
          if (prev.find(c => c.id === material.category)) return prev;
          const def: CustomCategoryDef = {
            id: material.category,
            name: categoryName,
            folderIndex: folderIndex || prev.reduce((max, c) => Math.max(max, c.folderIndex || 0), 0) + 1,
          };
          return [...prev, def];
        });
      }

      setMaterials((prev) => [...prev, rest]);
      setBinMaterials((prev) => prev.filter((m) => m.id !== material.id));
    } catch (err) {
      console.error('Failed to restore material:', err);
    }
  }, []);

  const handleClearBin = useCallback(async () => {
    try {
      await window.electronAPI.clearBin();
      setBinMaterials([]);
    } catch (err) {
      console.error('Failed to clear bin:', err);
    }
  }, []);

  const handleAddToCanvas = useCallback((material: Material) => {
    const exists = canvasItems.some((ci) => ci.materialId === material.id);
    if (exists) {
      updateActiveTab({
        canvasItems: canvasItems.map((ci) =>
          ci.materialId === material.id
            ? { ...ci, title: material.title, subtitle: material.subtitle, date: material.date, description: material.description, details: [...material.details] }
            : ci
        ),
      });
    } else {
      updateActiveTab({ canvasItems: [...canvasItems, createCanvasItem(material)] });
    }
  }, [canvasItems, updateActiveTab]);

  // --- Canvas actions ---
  const handleRemoveFromCanvas = useCallback((instanceId: string) => {
    updateActiveTab({ canvasItems: canvasItems.filter((i) => i.instanceId !== instanceId) });
  }, [canvasItems, updateActiveTab]);

  const handleUpdateCanvasItem = useCallback((instanceId: string, updates: Partial<CanvasItemType>) => {
    updateActiveTab({
      canvasItems: canvasItems.map((item) =>
        item.instanceId === instanceId ? { ...item, ...updates } : item
      ),
    });
  }, [canvasItems, updateActiveTab]);

  // --- Tab management ---
  const handleAddTab = useCallback(() => {
    const newName = `resume${tabCounterRef.current++}`;

    // Generate unique resumeId, skipping open tab ids
    const openIds = new Set(tabs.map((t) => t.resumeId));
    let resumeId: string;
    do {
      resumeId = generateResumeId();
    } while (openIds.has(resumeId));

    const newTab = createDefaultTab(newName, personalInfo, resumeId, defaultFontSettings, defaultThemeColor);
    setTabs((prev) => [...prev, newTab]);
    setActiveTabId(newTab.id);
  }, [tabs, personalInfo, defaultFontSettings, defaultThemeColor]);

  const handleCloseTab = useCallback(
    (tabId: string) => {
      const tab = tabs.find((t) => t.id === tabId);
      if (!tab) return;
      // Don't confirm for empty or clean tabs
      if (!tab.isDirty || tab.canvasItems.length === 0) {
        doCloseTab(tabId);
        return;
      }
      setClosingTabId(tabId);
    },
    [tabs],
  );

  const doCloseTab = useCallback(
    (tabId: string) => {
      setTabs((prev) => {
        if (prev.length <= 1) return prev;
        const idx = prev.findIndex((t) => t.id === tabId);
        const next = prev.filter((t) => t.id !== tabId);
        if (tabId === activeTabId) {
          const newIdx = Math.min(idx, next.length - 1);
          setActiveTabId(next[newIdx].id);
        }
        return next;
      });
    },
    [activeTabId],
  );

  const handleSwitchTab = useCallback((tabId: string) => {
    setActiveTabId(tabId);
  }, []);

  const handleRenameTab = useCallback(
    (tabId: string, name: string) => {
      // Prevent duplicate names across open tabs
      const conflict = tabs.find((t) => t.id !== tabId && t.name === name);
      if (conflict) return;
      setTabs((prev) =>
        prev.map((t) => (t.id === tabId ? { ...t, name, isDirty: true } : t)),
      );
    },
    [tabs],
  );
  const refreshSavedNames = useCallback(async () => {
    try {
      const data = await window.electronAPI.loadResumes();
      setSavedResumeNames(data.map((r) => r.name));
    } catch { /* ignore */ }
  }, []);

  const handleSaveResume = useCallback((name: string) => {
    setShowSaveDialog(false);
    const data = {
      resumeId: activeTab.resumeId,
      canvasItems,
      personalInfo,
      fontSettings,
      themeColor,
      pageBreakConfig,
    };
    window.electronAPI.saveResume(name, data).then(() => {
      setTabs((prev) =>
        prev.map((t) => (t.id === activeTabId ? { ...t, name, isDirty: false } : t)),
      );
      refreshSavedNames();
      if (saveIntentRef.current === 'save-and-go') {
        setPage('saved');
      }
      // Close tab after save if triggered from close flow
      if (closeAfterSaveTabId.current) {
        doCloseTab(closeAfterSaveTabId.current);
        closeAfterSaveTabId.current = null;
      }
    }).catch((err) => {
      console.error('Failed to save resume:', err);
      if (saveIntentRef.current === 'save-and-go') {
        setPage('saved');
      }
      closeAfterSaveTabId.current = null;
    });
  }, [canvasItems, personalInfo, fontSettings, themeColor, pageBreakConfig, activeTabId, activeTab.resumeId, refreshSavedNames, doCloseTab]);

  const handleSaveClick = useCallback(async () => {
    saveIntentRef.current = 'save-only';
    try {
      const data = await window.electronAPI.loadResumes();
      const existing = data.find((r: SavedResume) => r.resumeId === activeTab.resumeId);
      if (existing) {
        const saveData = {
          resumeId: activeTab.resumeId,
          canvasItems,
          personalInfo,
          fontSettings,
          themeColor,
          pageBreakConfig,
        };
        await window.electronAPI.saveResume(activeTab.name, saveData);
        setTabs((prev) =>
          prev.map((t) => (t.id === activeTabId ? { ...t, isDirty: false } : t)),
        );
        refreshSavedNames();
        return;
      }
    } catch { /* fall through to dialog */ }
    await refreshSavedNames();
    setShowSaveDialog(true);
  }, [activeTab.resumeId, activeTabId, activeTab.name, canvasItems, personalInfo, fontSettings, themeColor, pageBreakConfig, refreshSavedNames]);

  const handleOpenSavedClick = useCallback(() => {
    setPage('saved');
  }, []);

  const handleOpenSavedResume = useCallback((resume: SavedResume) => {
    // Check if the resume is already open in another tab
    const existingTab = tabs.find((t) => t.resumeId === resume.resumeId);
    if (existingTab) {
      alert('该简历已经打开');
      setActiveTabId(existingTab.id);
      setPage('editor');
      return;
    }

    const newTab: ResumeTab = {
      id: crypto.randomUUID(),
      resumeId: resume.resumeId,
      name: resume.name,
      canvasItems: resume.canvasItems,
      personalInfo: { ...resume.personalInfo, customFields: resume.personalInfo.customFields ?? [] },
      fontSettings: { ...resume.fontSettings, spacing: resume.fontSettings.spacing ?? 2 },
      themeColor: resume.themeColor ?? DEFAULT_THEME_COLOR,
      pageBreakConfig: resume.pageBreakConfig ?? { breaks: [{ type: 'header' }], pageCount: 1, computedAt: 0 },
      templateSettings: { ...DEFAULT_TEMPLATE_SETTINGS },
      isDirty: false,
    };
    setTabs((prev) => {
      const current = prev.find((t) => t.id === activeTabId);
      if (current && current.canvasItems.length === 0 && !current.isDirty) {
        return prev.map((t) => (t.id === activeTabId ? newTab : t));
      }
      return [...prev, newTab];
    });
    setActiveTabId(newTab.id);
    setPage('editor');
  }, [activeTabId, tabs]);

  // --- Drag & Drop ---
  const handleDragStart = useCallback((event: DragStartEvent) => {
    const { active } = event;
    setActiveId(active.id as string);
    setActiveDragData(active.data.current as { type: string; item: any } | null);
  }, []);

  const handleDragEnd = useCallback((event: DragEndEvent) => {
    const { active, over } = event;
    setActiveId(null);
    setActiveDragData(null);

    if (!over) return;

    const activeData = active.data.current as { type: string; item?: any; material?: Material } | undefined;
    if (!activeData) return;

    // Case 1: Dragging from sidebar (material) into canvas
    if (activeData.type === 'material' && activeData.material) {
      const material = activeData.material;
      const exists = canvasItems.some((ci) => ci.materialId === material.id);

      // If material already on canvas, update existing instances instead of duplicating
      if (exists) {
        updateActiveTab({
          canvasItems: canvasItems.map((ci) =>
            ci.materialId === material.id
              ? { ...ci, title: material.title, subtitle: material.subtitle, date: material.date, description: material.description, details: [...material.details] }
              : ci
          ),
        });
        return;
      }

      const newItem = createCanvasItem(material);
      const overId = over.id as string;

      // If dropped on the canvas droppable (empty zone)
      if (overId === 'canvas-droppable') {
        updateActiveTab({ canvasItems: [...canvasItems, newItem] });
        return;
      }

      // If dropped on a specific canvas item, insert after it
      const overIndex = canvasItems.findIndex((i) => i.instanceId === overId);
      if (overIndex >= 0) {
        const next = [...canvasItems];
        next.splice(overIndex + 1, 0, newItem);
        updateActiveTab({ canvasItems: next });
        return;
      }

      // Fallback: append to end
      updateActiveTab({ canvasItems: [...canvasItems, newItem] });
      return;
    }

    // Case 2: Reordering within canvas
    if (activeData.type === 'canvas-item') {
      const oldIndex = canvasItems.findIndex((i) => i.instanceId === active.id);
      const newIndex = canvasItems.findIndex((i) => i.instanceId === over.id);
      if (oldIndex >= 0 && newIndex >= 0 && oldIndex !== newIndex) {
        updateActiveTab({ canvasItems: arrayMove(canvasItems, oldIndex, newIndex) });
      }
    }
  }, [canvasItems, updateActiveTab]);

  const activeMaterial = activeDragData?.type === 'material'
    ? materials.find((m) => m.id === activeId)
    : null;

  const activeCanvasItem = activeDragData?.type === 'canvas-item'
    ? canvasItems.find((i) => i.instanceId === activeId)
    : null;

  const handleLeftResize = useCallback((deltaPx: number) => {
    const container = containerRef.current;
    if (!container) return;
    const deltaPct = (deltaPx / container.clientWidth) * 100;
    setLeftPct((prev) => {
      const next = prev + deltaPct;
      return Math.max(MIN_PCT, Math.min(100 - MIN_PCT - rightPct, next));
    });
  }, [rightPct, MIN_PCT]);

  const handleRightResize = useCallback((deltaPx: number) => {
    const container = containerRef.current;
    if (!container) return;
    const deltaPct = (deltaPx / container.clientWidth) * 100;
    setRightPct((prev) => {
      const next = prev - deltaPct;
      const maxRight = 100 - MIN_PCT - leftPct;
      return Math.max(MIN_PCT, Math.min(maxRight, next));
    });
  }, [leftPct, MIN_PCT]);

  const centerPct = 100 - leftPct - rightPct;

  const handleOpenBinClick = useCallback(async () => {
    try {
      const data = await window.electronAPI.loadBinMaterials();
      setBinMaterials(data);
    } catch (err) {
      console.error('Failed to load bin materials:', err);
    }
    setPage('bin');
  }, []);

  if (page === 'bin') {
    return (
      <BinPage
        binMaterials={binMaterials}
        categoryLabels={categoryLabels}
        onRestore={handleRestoreMaterial}
        onClear={handleClearBin}
        onBack={() => setPage('editor')}
      />
    );
  }

  if (page === 'saved') {
    return (
      <>
        <SavedResumesPage
          onOpen={handleOpenSavedResume}
          onBack={() => setPage('editor')}
        />
        {showSaveDialog && (
          <SaveDialog
            existingNames={savedResumeNames}
            defaultName={activeTab.name}
            onSave={handleSaveResume}
            onCancel={() => {
              setShowSaveDialog(false);
              closeAfterSaveTabId.current = null;
            }}
          />
        )}
      </>
    );
  }

  return (
    <>
      <DndContext
        sensors={sensors}
        collisionDetection={rectIntersection}
        onDragStart={handleDragStart}
        onDragEnd={handleDragEnd}
      >
        <div ref={containerRef} className="flex h-screen w-screen overflow-hidden select-none">
            <div style={{ width: `calc(${leftPct}% - 4px)` }} className="shrink-0">
              <Sidebar
                materials={materials}
                personalInfo={personalInfo}
                customCategories={customCategories}
                categoryLabels={categoryLabels}
                categoryOrder={categoryOrder}
                isCustomCategory={isCustomCategory}
                canvasItems={canvasItems}
                onPersonalInfoChange={(info) => updateActiveTab({ personalInfo: info })}
                onAddCustomCategory={handleAddCustomCategory}
                onRenameCustomCategory={handleRenameCustomCategory}
                onDeleteCustomCategory={handleDeleteCustomCategory}
                onSave={handleSaveMaterial}
                onDelete={handleDeleteMaterial}
                onAddToCanvas={handleAddToCanvas}
                onOpenBin={handleOpenBinClick}
              />
            </div>
            <ResizeHandle onDelta={handleLeftResize} />
            <div style={{ width: `calc(${centerPct}% - 4px)` }} className="shrink-0 flex flex-col">
              <ResumeTabs
                tabs={tabs}
                activeTabId={activeTabId}
                onSwitch={handleSwitchTab}
                onAdd={handleAddTab}
                onClose={handleCloseTab}
                onRename={handleRenameTab}
              />
              <div className="flex-1 min-h-0">
                <Canvas
                  items={canvasItems}
                  categoryLabels={categoryLabels}
                  categoryOrder={categoryOrder}
                  onReorderCategories={handleReorderCategories}
                  onRemove={handleRemoveFromCanvas}
                  onUpdateItem={handleUpdateCanvasItem}
                  onSave={handleSaveClick}
                  onOpenSaved={handleOpenSavedClick}
                />
              </div>
            </div>
            <ResizeHandle onDelta={handleRightResize} />
            <div style={{ width: `calc(${rightPct}% - 4px)` }} className="shrink-0">
              <Preview
                items={canvasItems}
                personalInfo={personalInfo}
                categoryLabels={categoryLabels}
                categoryOrder={categoryOrder}
                fontSettings={fontSettings}
                onFontSettingsChange={(fs) => { updateActiveTab({ fontSettings: fs }); setDefaultFontSettings(fs); }}
                onPageConfigChange={(cfg) => updateActiveTab({ pageBreakConfig: cfg }, false)}
                zoom={previewZoom}
                fitWidth={previewFitWidth}
                onZoomChange={setPreviewZoom}
                onFitWidthChange={setPreviewFitWidth}
                themeColor={themeColor}
                onThemeColorChange={(color) => { updateActiveTab({ themeColor: color }); setDefaultThemeColor(color); }}
                templateSettings={templateSettings}
                onTemplateSettingsChange={(ts) => updateActiveTab({ templateSettings: ts })}
              />
            </div>
          </div>

        <DragOverlay dropAnimation={null}>
          {activeMaterial && (
            <div className="w-64 opacity-90">
              <MaterialItem
                title={activeMaterial.title}
                subtitle={activeMaterial.subtitle}
                date={activeMaterial.date}
                description={activeMaterial.description}
                details={activeMaterial.details}
                category={activeMaterial.category}
                compact
              />
            </div>
          )}
          {activeCanvasItem && (
            <div className="w-64 opacity-90">
              <MaterialItem
                title={activeCanvasItem.title}
                subtitle={activeCanvasItem.subtitle}
                date={activeCanvasItem.date}
                description={activeCanvasItem.description}
                details={activeCanvasItem.details}
                category={activeCanvasItem.category}
                compact
              />
            </div>
          )}
        </DragOverlay>
      </DndContext>

      {showSaveDialog && (
        <SaveDialog
          existingNames={savedResumeNames}
          defaultName={activeTab.name}
          onSave={handleSaveResume}
          onCancel={() => {
            setShowSaveDialog(false);
            closeAfterSaveTabId.current = null;
          }}
        />
      )}
      {closingTabId && (
        <ConfirmDialog
          message={`是否保存 "${tabs.find((t) => t.id === closingTabId)?.name ?? ''}" 的更改？`}
          confirmLabel="保存"
          cancelLabel="不保存"
          dismissLabel="取消"
          onConfirm={() => {
            closeAfterSaveTabId.current = closingTabId;
            setClosingTabId(null);
            saveIntentRef.current = 'save-only';
            setShowSaveDialog(true);
          }}
          onCancel={() => {
            const tabId = closingTabId;
            setClosingTabId(null);
            doCloseTab(tabId);
          }}
          onDismiss={() => setClosingTabId(null)}
        />
      )}

      {showSettings && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40" onClick={() => setShowSettings(false)}>
          <div
            className="bg-white rounded-lg shadow-xl w-[480px] max-h-[90vh] overflow-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-5 py-3 border-b border-gray-200">
              <h3 className="text-sm font-bold text-gray-700">设置</h3>
            </div>
            <div className="p-5 space-y-4">
              <div>
                <label className="text-xs text-gray-500 block mb-1.5">默认保存位置</label>
                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    readOnly
                    value={appConfig.defaultSavePath || ''}
                    placeholder="未设置（使用默认位置）"
                    className="flex-1 text-xs border border-gray-200 rounded px-2 py-1.5 bg-gray-50 text-gray-600 focus:outline-none"
                  />
                  <button
                    onClick={async () => {
                      const dir = await window.electronAPI.pickDirectory();
                      if (dir) {
                        const next = { ...appConfig, defaultSavePath: dir };
                        setAppConfig(next);
                        window.electronAPI.saveConfig(next).catch(() => {});
                      }
                    }}
                    className="text-xs px-3 py-1.5 rounded border border-gray-200 text-gray-600 hover:bg-gray-50 transition-colors whitespace-nowrap"
                  >
                    浏览...
                  </button>
                </div>
                {appConfig.defaultSavePath && (
                  <button
                    onClick={() => {
                      const next = { ...appConfig };
                      delete next.defaultSavePath;
                      setAppConfig(next);
                      window.electronAPI.saveConfig(next).catch(() => {});
                    }}
                    className="text-xs mt-2 text-red-500 hover:text-red-600 transition-colors"
                  >
                    重置为默认位置
                  </button>
                )}
              </div>
            </div>
            <div className="px-5 py-3 border-t border-gray-200 flex justify-end">
              <button
                onClick={() => setShowSettings(false)}
                className="text-xs px-4 py-1.5 rounded bg-blue-600 text-white hover:bg-blue-700 transition-colors"
              >
                确定
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
