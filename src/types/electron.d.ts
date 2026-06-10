import type { Material, PersonalInfo, SavedResume, CanvasItem, FontSettings, PageBreakConfig, CustomCategoryDef, BinMaterial, PreviewSettings, CustomBackgroundDef, TemplateSettings, AppConfig } from './index';

export interface ResumeExportData {
  personalInfo: PersonalInfo;
  items: CanvasItem[];
  categoryLabels: Record<string, string>;
  categoryOrder: string[];
  fontSettings: FontSettings;
  themeColor?: string;
  pageBreakConfig?: PageBreakConfig;
  backgroundPreset?: string;
  customBackgrounds?: CustomBackgroundDef[];
  templateSettings?: TemplateSettings;
}

export interface ElectronAPI {
  loadMaterials: () => Promise<Material[]>;
  saveMaterial: (material: Material) => Promise<{ success: boolean; path?: string }>;
  deleteMaterial: (material: Material) => Promise<{ success: boolean }>;
  exportPDF: (data: ResumeExportData) => Promise<{ success: boolean; canceled?: boolean; path?: string }>;
  loadPersonalInfo: () => Promise<PersonalInfo | null>;
  savePersonalInfo: (info: PersonalInfo) => Promise<{ success: boolean }>;
  loadCustomCategories: () => Promise<CustomCategoryDef[]>;
  saveCustomCategories: (categories: CustomCategoryDef[]) => Promise<{ success: boolean }>;
  saveResume: (name: string, data: Omit<SavedResume, 'name' | 'fileName' | 'savedAt'>) => Promise<{ success: boolean; fileName: string }>;
  loadResumes: () => Promise<SavedResume[]>;
  deleteResume: (fileName: string) => Promise<{ success: boolean }>;
  renameResume: (fileName: string, newName: string) => Promise<{ success: boolean }>;
  getPrintData?: (dataPath: string) => Promise<unknown>;
  printReady?: () => void;
  openFile: (filePath: string) => Promise<string>;
  openFolder: (filePath: string) => Promise<void>;
  syncMaterialToResumes: (materialId: string, updates: Record<string, unknown>) => Promise<{ updated: number }>;
  loadBinMaterials: () => Promise<BinMaterial[]>;
  restoreMaterial: (material: BinMaterial) => Promise<{ success: boolean }>;
  clearBin: () => Promise<{ success: boolean }>;
  loadPreviewSettings: () => Promise<PreviewSettings | null>;
  savePreviewSettings: (settings: PreviewSettings) => Promise<{ success: boolean }>;
  pickImageFile: () => Promise<{ filePath: string; dataUrl: string } | null>;
  readImageAsDataUrl: (filePath: string) => Promise<string | null>;
  loadConfig: () => Promise<AppConfig>;
  saveConfig: (config: AppConfig) => Promise<{ success: boolean }>;
  pickDirectory: () => Promise<string | null>;
  onOpenSettings: (callback: () => void) => () => void;
}

declare global {
  interface Window {
    electronAPI: ElectronAPI;
  }
}
