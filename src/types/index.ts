import type React from 'react';

export type MaterialCategory = string;

export const BUILT_IN_CATEGORIES: MaterialCategory[] = ['education', 'experience', 'project', 'research', 'reward', 'skill'];

export const BUILT_IN_LABELS: Record<string, string> = {
  experience: '工作经历',
  project: '项目经验',
  research: '研究经历',
  education: '教育背景',
  reward: '获奖情况',
  skill: '专业技能',
};

export interface CustomCategoryDef {
  id: string;
  name: string;
  folderIndex: number;
}

export function createCustomCategory(name: string, folderIndex: number): CustomCategoryDef {
  return {
    id: `custom_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`,
    name: name.trim(),
    folderIndex,
  };
}

export interface Material {
  id: string;
  category: MaterialCategory;
  title: string;
  subtitle: string;
  date: string;
  description: string;
  details: string[];
}

export interface BinMaterial extends Material {
  deletedAt: string;
  originalDir: string;
  categoryName?: string;
  folderIndex?: number;
}

export interface CanvasItem {
  instanceId: string;
  materialId: string;
  category: MaterialCategory;
  title: string;
  subtitle: string;
  date: string;
  description: string;
  details: string[];
}

export interface CustomField {
  label: string;
  value: string;
}

export interface PersonalInfo {
  name: string;
  phone: string;
  email: string;
  address: string;
  photoDataUrl: string;
  customFields: CustomField[];
}

export const DEFAULT_PERSONAL_INFO: PersonalInfo = {
  name: '',
  phone: '',
  email: '',
  address: '',
  photoDataUrl: '',
  customFields: [],
};

export const MAX_CUSTOM_FIELDS = 4;

export function createCanvasItem(material: Material): CanvasItem {
  return {
    instanceId: `${material.id}_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
    materialId: material.id,
    category: material.category,
    title: material.title,
    subtitle: material.subtitle,
    date: material.date,
    description: material.description,
    details: [...material.details],
  };
}

export type SpacingLevel = 0 | 1 | 2 | 3 | 4;

export interface SpacingPreset {
  level: SpacingLevel;
  label: string;
  itemGap: number;
  sectionTop: number;
  sectionBottom: number;
  descTop: number;
  detailsTop: number;
  detailsLi: number;
}

export const SPACING_PRESETS: SpacingPreset[] = [
  { level: 0, label: '紧凑', itemGap: 6, sectionTop: 12, sectionBottom: 4, descTop: 0, detailsTop: 1, detailsLi: 0 },
  { level: 1, label: '略窄', itemGap: 8, sectionTop: 14, sectionBottom: 6, descTop: 1, detailsTop: 2, detailsLi: 1 },
  { level: 2, label: '适中', itemGap: 10, sectionTop: 16, sectionBottom: 8, descTop: 2, detailsTop: 3, detailsLi: 1 },
  { level: 3, label: '略宽', itemGap: 12, sectionTop: 18, sectionBottom: 10, descTop: 3, detailsTop: 4, detailsLi: 1 },
  { level: 4, label: '宽敞', itemGap: 14, sectionTop: 20, sectionBottom: 12, descTop: 4, detailsTop: 5, detailsLi: 2 },
];

export function getSpacingPreset(level: number): SpacingPreset {
  return SPACING_PRESETS[Math.max(0, Math.min(4, level))] ?? SPACING_PRESETS[2];
}

export function getSpacingVars(level: number): Record<string, string> {
  const s = getSpacingPreset(level);
  return {
    '--spacing-item': `${s.itemGap}px`,
    '--spacing-section-top': `${s.sectionTop}px`,
    '--spacing-section-bottom': `${s.sectionBottom}px`,
    '--spacing-desc-top': `${s.descTop}px`,
    '--spacing-details-top': `${s.detailsTop}px`,
    '--spacing-details-li': `${s.detailsLi}px`,
    // derived for module styles
    '--spacing-block-pad': `${Math.round(s.itemGap * 0.8)}px`,
    '--spacing-block-pad-h': `${Math.round(s.itemGap * 1.2)}px`,
  };
}

export interface FontSettings {
  family: string;
  baseSize: number;
  lineHeight: number;
  spacing: number;
}

export const FONT_SIZE_MIN = 8;
export const FONT_SIZE_MAX = 20;

export const FONT_FAMILY_OPTIONS = [
  { label: '微软雅黑', value: '"Microsoft YaHei", "PingFang SC", sans-serif' },
  { label: '宋体', value: '"SimSun", "STSong", serif' },
  { label: '黑体', value: '"SimHei", "STHeiti", sans-serif' },
  { label: '楷体', value: '"KaiTi", "STKaiti", serif' },
  { label: 'Arial', value: 'Arial, Helvetica, sans-serif' },
  { label: 'Times', value: '"Times New Roman", Times, serif' },
];

export const LINE_HEIGHT_OPTIONS = [
  { label: '紧凑', value: 1.0 },
  { label: '较窄', value: 1.11 },
  { label: '略窄', value: 1.25 },
  { label: '中等', value: 1.42 },
  { label: '略宽', value: 1.66 },
  { label: '宽', value: 2.0 },
];

// === Background Styles ===

export type BackgroundFit = 'fill' | 'fit' | 'stretch' | 'center' | 'tile';

export interface BackgroundPreset {
  id: string;
  label: string;
  cssClass?: string;
}

export interface CustomBackgroundDef {
  filePath: string;
  fit: BackgroundFit;
  opacity: number;
}

export const BACKGROUND_PRESETS: BackgroundPreset[] = [
  { id: 'blank', label: '空白' },
  { id: 'grid', label: '网格', cssClass: 'bg-preset-grid' },
  { id: 'dots', label: '点阵', cssClass: 'bg-preset-dots' },
  { id: 'lines', label: '横线', cssClass: 'bg-preset-lines' },
  { id: 'checker', label: '小方格', cssClass: 'bg-preset-checker' },
];

export const MAX_CUSTOM_BACKGROUNDS = 3;

export const BACKGROUND_FIT_LABELS: { value: BackgroundFit; label: string }[] = [
  { value: 'fill', label: '填充' },
  { value: 'fit', label: '适应' },
  { value: 'stretch', label: '拉伸' },
  { value: 'center', label: '居中' },
  { value: 'tile', label: '平铺' },
];

// Background CSS style generators (used by Preview and Print)
export const BACKGROUND_PRESET_STYLES: Record<string, React.CSSProperties> = {
  blank: { backgroundColor: '#ffffff' },
  grid: {
    backgroundColor: '#ffffff',
    backgroundImage: 'linear-gradient(rgba(0,0,0,0.06) 1px, transparent 1px), linear-gradient(90deg, rgba(0,0,0,0.06) 1px, transparent 1px)',
    backgroundSize: '20px 20px',
  },
  dots: {
    backgroundColor: '#ffffff',
    backgroundImage: 'radial-gradient(rgba(0,0,0,0.12) 1px, transparent 1px)',
    backgroundSize: '16px 16px',
  },
  lines: {
    backgroundColor: '#ffffff',
    backgroundImage: 'linear-gradient(rgba(0,0,0,0.08) 1px, transparent 1px)',
    backgroundSize: '100% 28px',
  },
  checker: {
    backgroundColor: '#ffffff',
    backgroundImage: 'linear-gradient(45deg, rgba(0,0,0,0.04) 25%, transparent 25%), linear-gradient(-45deg, rgba(0,0,0,0.04) 25%, transparent 25%), linear-gradient(45deg, transparent 75%, rgba(0,0,0,0.04) 75%), linear-gradient(-45deg, transparent 75%, rgba(0,0,0,0.04) 75%)',
    backgroundSize: '20px 20px',
    backgroundPosition: '0 0, 0 10px, 10px -10px, -10px 0px',
  },
};

export function getCustomBgStyle(dataUrl: string | null, fit: BackgroundFit, opacity: number = 1): React.CSSProperties {
  if (!dataUrl) return { backgroundColor: '#ffffff' };
  const hasOverlay = opacity < 1;
  const layers: string[] = [];
  const sizes: string[] = [];
  const repeats: string[] = [];
  const positions: string[] = [];

  if (hasOverlay) {
    layers.push(`linear-gradient(rgba(255,255,255,${1 - opacity}), rgba(255,255,255,${1 - opacity}))`);
    sizes.push('cover');
    repeats.push('no-repeat');
    positions.push('0 0');
  }

  layers.push(`url(${dataUrl})`);

  switch (fit) {
    case 'fill':
      sizes.push('cover');
      repeats.push('no-repeat');
      positions.push('center');
      break;
    case 'fit':
      sizes.push('contain');
      repeats.push('no-repeat');
      positions.push('center');
      break;
    case 'stretch':
      sizes.push('100% 100%');
      repeats.push('no-repeat');
      positions.push('0 0');
      break;
    case 'center':
      sizes.push('auto');
      repeats.push('no-repeat');
      positions.push('center');
      break;
    case 'tile':
      sizes.push('auto');
      repeats.push('repeat');
      positions.push('0 0');
      break;
    default:
      sizes.push('auto');
      repeats.push('no-repeat');
      positions.push('center');
      break;
  }

  return {
    backgroundImage: layers.join(', '),
    backgroundSize: sizes.join(', '),
    backgroundRepeat: repeats.join(', '),
    backgroundPosition: positions.join(', '),
    backgroundOrigin: 'border-box',
  };
}

export function resolveBackgroundStyle(active: string, customs: CustomBackgroundDef[], getDataUrl: (filePath: string) => string | null): React.CSSProperties {
  if (active.startsWith('custom-')) {
    const idx = parseInt(active.slice(7), 10);
    const entry = customs[idx];
    if (entry) {
      const dataUrl = getDataUrl(entry.filePath);
      return getCustomBgStyle(dataUrl, entry.fit, entry.opacity ?? 1);
    }
  }
  return BACKGROUND_PRESET_STYLES[active] || BACKGROUND_PRESET_STYLES.blank;
}

export const THEME_COLOR_PRESETS = [
  { label: '经典蓝', value: '#1e40af' },
  { label: '墨黑', value: '#1e293b' },
  { label: '深灰', value: '#64748b' },
  { label: '深红', value: '#dc2626' },
  { label: '墨绿', value: '#0d9488' },
];

export const DEFAULT_THEME_COLOR = '#1e40af';

export function lightenColor(hex: string, amount: number): string {
  const r = parseInt(hex.slice(1, 3), 16);
  const g = parseInt(hex.slice(3, 5), 16);
  const b = parseInt(hex.slice(5, 7), 16);
  const lighten = (c: number) => Math.round(c + (255 - c) * amount);
  return `rgb(${lighten(r)}, ${lighten(g)}, ${lighten(b)})`;
}

export const DEFAULT_FONT_SETTINGS: FontSettings = {
  family: '"Microsoft YaHei", "PingFang SC", sans-serif',
  baseSize: 13,
  lineHeight: 1.42,
  spacing: 2,
};

// === Template Style Settings ===

export type HeaderLayout = 'left' | 'center' | 'right';
export type HeaderStylePreset = 'business' | 'prominent' | 'clear' | 'basic';
export type BasicInfoStylePreset = 'simple' | 'text' | 'icon' | 'dot';
export type ModuleStylePreset = 'stereoscopic' | 'table' | 'avant-garde' | 'flat';

export interface TemplateSettings {
  headerLayout: HeaderLayout;
  headerColor: string;
  headerStyle: HeaderStylePreset;
  basicInfoColor: string;
  basicInfoStyle: BasicInfoStylePreset;
  moduleTitleColor: string;
  moduleStyle: ModuleStylePreset;
  tableColumnRatio: number;
}

export const HEADER_COLOR_PRESETS = [
  { label: '默认', value: '#1e293b' },
  { label: '红色', value: '#dc2626' },
  { label: '橙色', value: '#ea580c' },
  { label: '蓝色', value: '#2563eb' },
  { label: '紫色', value: '#7c3aed' },
  { label: '绿色', value: '#16a34a' },
];

export const HEADER_STYLE_PRESETS: { value: HeaderStylePreset; label: string; desc: string }[] = [
  { value: 'business', label: '商务', desc: '经典左右分栏，稳重正式' },
  { value: 'prominent', label: '突出', desc: '高饱和背景色块，视觉冲击强' },
  { value: 'clear', label: '清晰', desc: '极简线条，排版留白区分层级' },
  { value: 'basic', label: '基础', desc: '标准上下结构，兼容性最强' },
];

export const BASIC_INFO_STYLE_PRESETS: { value: BasicInfoStylePreset; label: string }[] = [
  { value: 'simple', label: '简洁' },
  { value: 'text', label: '文字' },
  { value: 'icon', label: '图标' },
  { value: 'dot', label: '圆点' },
];

export const MODULE_STYLE_PRESETS: { value: ModuleStylePreset; label: string; desc: string }[] = [
  { value: 'stereoscopic', label: '通用-立体', desc: '卡片阴影，层次分明' },
  { value: 'table', label: '通用-表格', desc: '横竖线条，严谨规整' },
  { value: 'avant-garde', label: '通用-前卫', desc: '非对称布局，展示个性' },
  { value: 'flat', label: '专业-扁平', desc: '纯排版层级，节省空间' },
];

export const DEFAULT_TEMPLATE_SETTINGS: TemplateSettings = {
  headerLayout: 'left',
  headerColor: '#1e293b',
  headerStyle: 'basic',
  basicInfoColor: '#1e293b',
  basicInfoStyle: 'simple',
  moduleTitleColor: '#1e40af',
  moduleStyle: 'flat',
  tableColumnRatio: 0.5,
};

export interface AppConfig {
  defaultSavePath?: string;
}

export interface PreviewSettings {
  zoom: number;
  fitWidth: boolean;
  defaultFontSettings: FontSettings;
  themeColor: string;
  leftPanelPct: number;
  rightPanelPct: number;
  backgroundPreset?: string;
  customBackgrounds?: CustomBackgroundDef[];
}

export const DEFAULT_PREVIEW_SETTINGS: PreviewSettings = {
  zoom: 100,
  fitWidth: false,
  defaultFontSettings: DEFAULT_FONT_SETTINGS,
  themeColor: DEFAULT_THEME_COLOR,
  leftPanelPct: 0,
  rightPanelPct: 0,
};

export interface SavedResume {
  resumeId: string;
  name: string;
  fileName: string;
  savedAt: string;
  canvasItems: CanvasItem[];
  personalInfo: PersonalInfo;
  fontSettings: FontSettings;
  themeColor?: string;
  pageBreakConfig?: PageBreakConfig;
}

export interface ResumeTab {
  id: string;
  resumeId: string;
  name: string;
  canvasItems: CanvasItem[];
  personalInfo: PersonalInfo;
  fontSettings: FontSettings;
  themeColor: string;
  pageBreakConfig: PageBreakConfig;
  templateSettings: TemplateSettings;
  isDirty: boolean;
}


export function createEmptyMaterial(category: MaterialCategory): Material {
  return {
    id: `${category}_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
    category,
    title: '',
    subtitle: '',
    date: '',
    description: '',
    details: [''],
  };
}

// === Unified Format Configuration (format_info) ===

export interface FormatConfig {
  pageWidth: number;
  pageHeight: number;
  paddingTop: number;
  paddingBottom: number;
  paddingLeft: number;
  paddingRight: number;
  contentWidth: number;
  contentHeight: number;
  fontFamily: string;
  fontSize: number;
  lineHeight: number;
  themeColor: string;
  textColor: string;
}

export const DEFAULT_FORMAT_CONFIG: FormatConfig = {
  pageWidth: 794,
  pageHeight: 1123,
  paddingTop: 28,
  paddingBottom: 28,
  paddingLeft: 24,
  paddingRight: 24,
  contentWidth: 746,
  contentHeight: 1067,
  fontFamily: DEFAULT_FONT_SETTINGS.family,
  fontSize: DEFAULT_FONT_SETTINGS.baseSize,
  lineHeight: DEFAULT_FONT_SETTINGS.lineHeight,
  themeColor: '#1e40af',
  textColor: '#1e293b',
};

export function buildFormatConfig(fontSettings: FontSettings): FormatConfig {
  return {
    ...DEFAULT_FORMAT_CONFIG,
    fontFamily: fontSettings.family,
    fontSize: fontSettings.baseSize,
    lineHeight: fontSettings.lineHeight,
  };
}

// === Cross-cutting Page Break Configuration (cv_page_cross_config) ===

export type BreakAnchor =
  | { type: 'instanceId'; instanceId: string }
  | { type: 'categorySection'; category: string }
  | { type: 'header' };

export interface PageBreakConfig {
  breaks: BreakAnchor[];
  pageCount: number;
  computedAt: number;
}
