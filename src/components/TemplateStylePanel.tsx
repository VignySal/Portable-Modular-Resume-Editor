import React, { useState } from 'react';
import type { TemplateSettings, HeaderLayout, HeaderStylePreset, BasicInfoStylePreset, ModuleStylePreset } from '../types';
import {
  HEADER_COLOR_PRESETS,
  HEADER_STYLE_PRESETS,
  BASIC_INFO_STYLE_PRESETS,
  MODULE_STYLE_PRESETS,
  DEFAULT_TEMPLATE_SETTINGS,
} from '../types';

interface Props {
  settings: TemplateSettings;
  onChange: (settings: TemplateSettings) => void;
  onClose: () => void;
}

type TabKey = 'header' | 'basicInfo' | 'module';

const TABS: { key: TabKey; label: string }[] = [
  { key: 'header', label: '头部布局' },
  { key: 'basicInfo', label: '基本信息' },
  { key: 'module', label: '模块样式' },
];

const LAYOUT_OPTIONS: { value: HeaderLayout; label: string }[] = [
  { value: 'left', label: '居左' },
  { value: 'center', label: '居中' },
  { value: 'right', label: '居右' },
];

function ColorPresetPicker({ value, onChange, presets }: { value: string; onChange: (c: string) => void; presets: { label: string; value: string }[] }) {
  const [showCustom, setShowCustom] = useState(false);
  return (
    <div className="flex items-center gap-1.5 flex-wrap">
      {presets.map((p) => {
        const isActive = value === p.value;
        return (
          <button
            key={p.value}
            onClick={() => { onChange(p.value); setShowCustom(false); }}
            title={p.label}
            className={`w-6 h-6 rounded border-2 transition-all hover:scale-110 ${
              isActive ? 'border-gray-800 scale-110' : 'border-gray-300'
            }`}
            style={{ backgroundColor: p.value }}
          />
        );
      })}
      <div className="relative">
        <button
          onClick={() => setShowCustom(!showCustom)}
          className={`w-6 h-6 rounded border-2 transition-all hover:scale-110 ${
            !presets.some((p) => p.value === value) ? 'border-gray-800 scale-110' : 'border-gray-300'
          }`}
          style={{ background: 'conic-gradient(red, yellow, lime, cyan, blue, magenta, red)' }}
          title="自定义颜色"
        />
        {showCustom && (
          <div className="absolute top-8 left-0 z-20 bg-white rounded-lg shadow-lg border border-gray-200 p-2">
            <input
              type="color"
              value={value}
              onChange={(e) => { onChange(e.target.value); }}
              className="w-8 h-8 cursor-pointer"
            />
          </div>
        )}
      </div>
    </div>
  );
}

export default function TemplateStylePanel({ settings, onChange, onClose }: Props) {
  const [activeTab, setActiveTab] = useState<TabKey>('header');

  const update = (partial: Partial<TemplateSettings>) => {
    onChange({ ...settings, ...partial });
  };

  return (
    <div>
      {/* Tab navigation */}
      <div className="flex items-center border-b border-gray-200 mb-3">
        {TABS.map((tab) => (
          <button
            key={tab.key}
            onClick={() => setActiveTab(tab.key)}
            className={`text-xs px-3 py-1.5 -mb-px border-b-2 transition-colors ${
              activeTab === tab.key
                ? 'border-blue-500 text-blue-600 font-medium'
                : 'border-transparent text-gray-500 hover:text-gray-700'
            }`}
          >
            {tab.label}
          </button>
        ))}
        <div className="flex-1" />
        <button
          onClick={onClose}
          className="text-xs text-gray-400 hover:text-gray-600 px-2 py-1"
        >
          ✕
        </button>
      </div>

      {/* Tab content */}
      <div className="max-h-[420px] overflow-y-auto">
        {activeTab === 'header' && (
          <HeaderLayoutTab settings={settings} update={update} />
        )}
        {activeTab === 'basicInfo' && (
          <BasicInfoTab settings={settings} update={update} />
        )}
        {activeTab === 'module' && (
          <ModuleStyleTab settings={settings} update={update} />
        )}
      </div>
    </div>
  );
}

/* ====== Header Layout Tab ====== */

function HeaderLayoutTab({ settings, update }: { settings: TemplateSettings; update: (p: Partial<TemplateSettings>) => void }) {
  return (
    <div className="space-y-4">
      {/* 1. Info Layout */}
      <div>
        <h4 className="text-xs font-medium text-gray-600 mb-2">信息布局</h4>
        <div className="flex gap-2">
          {LAYOUT_OPTIONS.map((opt) => (
            <button
              key={opt.value}
              onClick={() => update({ headerLayout: opt.value })}
              className={`text-xs px-3 py-1.5 rounded border transition-colors ${
                settings.headerLayout === opt.value
                  ? 'border-blue-500 bg-blue-50 text-blue-700'
                  : 'border-gray-200 text-gray-600 hover:border-gray-300'
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </div>

      {/* 2. Color Selection */}
      <div>
        <h4 className="text-xs font-medium text-gray-600 mb-2">选择颜色</h4>
        <ColorPresetPicker
          value={settings.headerColor}
          onChange={(c) => update({ headerColor: c })}
          presets={HEADER_COLOR_PRESETS}
        />
      </div>

      {/* 3. Layout Style Presets */}
      <div>
        <h4 className="text-xs font-medium text-gray-600 mb-2">布局样式</h4>
        <div className="grid grid-cols-2 gap-2">
          {HEADER_STYLE_PRESETS.map((preset) => {
            const isActive = settings.headerStyle === preset.value;
            return (
              <button
                key={preset.value}
                onClick={() => update({ headerStyle: preset.value })}
                className={`text-left p-2.5 rounded border-2 transition-all ${
                  isActive
                    ? 'border-blue-500 bg-blue-50'
                    : 'border-gray-200 hover:border-gray-300'
                }`}
              >
                <HeaderStylePreview style={preset.value} color={settings.headerColor} />
                <div className="text-xs font-medium text-gray-700 mt-1.5">{preset.label}</div>
                <div className="text-[10px] text-gray-400 mt-0.5">{preset.desc}</div>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}

function HeaderStylePreview({ style, color }: { style: HeaderStylePreset; color: string }) {
  const baseClasses = "w-full h-10 rounded overflow-hidden flex items-center";
  if (style === 'business') {
    return (
      <div className={`${baseClasses} bg-white border border-gray-200 justify-between px-2`}>
        <div className="w-5 h-7 bg-gray-300 rounded-sm" />
        <div className="text-right">
          <div className="h-1.5 w-12 rounded-sm ml-auto" style={{ backgroundColor: color }} />
          <div className="h-1 w-14 bg-gray-300 rounded-sm mt-0.5 ml-auto" />
        </div>
      </div>
    );
  }
  if (style === 'prominent') {
    return (
      <div className={`${baseClasses}`} style={{ backgroundColor: color }}>
        <div className="flex items-center justify-center w-full gap-1.5">
          <div className="w-4 h-5 bg-white/60 rounded-full" />
          <div>
            <div className="h-1.5 w-12 bg-white rounded-sm" />
            <div className="h-1 w-10 bg-white/60 rounded-sm mt-0.5" />
          </div>
        </div>
      </div>
    );
  }
  if (style === 'clear') {
    return (
      <div className={`${baseClasses} bg-white flex-col pt-1`}>
        <div className="grid grid-cols-3 w-full px-1.5 gap-1 flex-1">
          {/* Col 1: photo */}
          <div className="flex items-start justify-center">
            <div className="w-4 h-6 bg-gray-300 rounded-sm" />
          </div>
          {/* Col 2: name + phone stacked */}
          <div className="flex flex-col gap-0.5">
            <div>
              <div className="h-0.5 w-4 bg-gray-400 rounded-sm mb-px" />
              <div className="h-1 w-7 rounded-sm" style={{ backgroundColor: color }} />
            </div>
            <div>
              <div className="h-0.5 w-4 bg-gray-400 rounded-sm mb-px" />
              <div className="h-1 w-6 bg-gray-300 rounded-sm" />
            </div>
          </div>
          {/* Col 3: email + address stacked */}
          <div className="flex flex-col gap-0.5">
            <div>
              <div className="h-0.5 w-4 bg-gray-400 rounded-sm mb-px" />
              <div className="h-1 w-8 bg-gray-300 rounded-sm" />
            </div>
            <div>
              <div className="h-0.5 w-4 bg-gray-400 rounded-sm mb-px" />
              <div className="h-1 w-6 bg-gray-300 rounded-sm" />
            </div>
          </div>
        </div>
        <div className="w-full px-1.5 pb-0.5">
          <div className="h-px w-full rounded-sm" style={{ backgroundColor: color, opacity: 0.3 }} />
        </div>
      </div>
    );
  }
  // basic
  return (
    <div className={`${baseClasses} bg-white border border-gray-200`}>
      <div className="w-5 h-7 bg-gray-300 rounded-sm ml-2 mr-2" />
      <div>
        <div className="h-1.5 w-12 rounded-sm" style={{ backgroundColor: color }} />
        <div className="h-1 w-16 bg-gray-300 rounded-sm mt-0.5" />
      </div>
    </div>
  );
}

/* ====== Basic Info Tab ====== */

function BasicInfoTab({ settings, update }: { settings: TemplateSettings; update: (p: Partial<TemplateSettings>) => void }) {
  return (
    <div className="space-y-4">
      {/* 1. Color Selection */}
      <div>
        <h4 className="text-xs font-medium text-gray-600 mb-2">选择颜色</h4>
        <ColorPresetPicker
          value={settings.basicInfoColor}
          onChange={(c) => update({ basicInfoColor: c })}
          presets={HEADER_COLOR_PRESETS}
        />
      </div>

      {/* 2. Layout Style */}
      <div>
        <h4 className="text-xs font-medium text-gray-600 mb-2">布局样式</h4>
        <div className="grid grid-cols-2 gap-2">
          {BASIC_INFO_STYLE_PRESETS.map((preset) => {
            const isActive = settings.basicInfoStyle === preset.value;
            return (
              <button
                key={preset.value}
                onClick={() => update({ basicInfoStyle: preset.value })}
                className={`text-left p-2.5 rounded border-2 transition-all ${
                  isActive
                    ? 'border-blue-500 bg-blue-50'
                    : 'border-gray-200 hover:border-gray-300'
                }`}
              >
                <BasicInfoStylePreview style={preset.value} color={settings.basicInfoColor} />
                <div className="text-xs font-medium text-gray-700 mt-1.5">{preset.label}</div>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}

function BasicInfoStylePreview({ style, color }: { style: BasicInfoStylePreset; color: string }) {
  const baseClasses = "w-full h-12 rounded bg-white border border-gray-100 p-1.5 flex flex-col justify-center";
  if (style === 'simple') {
    return (
      <div className={baseClasses}>
        <div className="h-1.5 w-10 rounded-sm mx-auto mb-1" style={{ backgroundColor: color }} />
        <div className="h-1 w-16 bg-gray-300 rounded-sm mx-auto" />
      </div>
    );
  }
  if (style === 'text') {
    return (
      <div className={baseClasses}>
        <div className="flex items-center gap-1 mb-0.5">
          <div className="h-1.5 w-8 rounded-sm" style={{ backgroundColor: color }} />
          <div className="h-0.5 w-1 bg-green-400 rounded-full" />
        </div>
        <div className="h-1 w-20 bg-gray-300 rounded-sm" />
      </div>
    );
  }
  if (style === 'icon') {
    return (
      <div className={baseClasses}>
        <div className="h-1.5 w-10 rounded-sm mb-1" style={{ backgroundColor: color }} />
        <div className="flex gap-1">
          <div className="w-1.5 h-1.5 bg-gray-400 rounded-sm" />
          <div className="h-1 w-8 bg-gray-300 rounded-sm" />
          <div className="w-1.5 h-1.5 bg-gray-400 rounded-sm" />
          <div className="h-1 w-6 bg-gray-300 rounded-sm" />
        </div>
      </div>
    );
  }
  // dot
  return (
    <div className={baseClasses}>
      <div className="h-1.5 w-10 rounded-sm mb-1" style={{ backgroundColor: color }} />
      <div className="flex items-center gap-0.5">
        <div className="w-1 h-1 bg-gray-400 rounded-full" />
        <div className="h-1 w-7 bg-gray-300 rounded-sm" />
        <div className="w-1 h-1 bg-gray-400 rounded-full" />
        <div className="h-1 w-6 bg-gray-300 rounded-sm" />
      </div>
    </div>
  );
}

/* ====== Module Style Tab ====== */

function TableColumnRatioControl({ value, onChange }: { value: number; onChange: (v: number) => void }) {
  const [inputValue, setInputValue] = useState<string | null>(null);

  const handleSliderChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const v = parseFloat(e.target.value);
    if (!isNaN(v)) {
      setInputValue(null);
      onChange(v);
    }
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setInputValue(e.target.value);
  };

  const handleInputBlur = () => {
    if (inputValue !== null) {
      const v = parseFloat(inputValue);
      if (!isNaN(v) && v >= 0.1 && v <= 0.5) {
        onChange(Math.round(v * 100) / 100);
      }
      setInputValue(null);
    }
  };

  const handleInputKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') {
      (e.target as HTMLInputElement).blur();
    }
  };

  const displayValue = inputValue ?? value.toFixed(2);
  const descPct = Math.round(value * 100);
  const detailsPct = 100 - descPct;

  return (
    <div>
      <div className="flex items-center justify-between mb-1.5">
        <h4 className="text-xs font-medium text-gray-600">宽度比</h4>
        <div className="flex items-center gap-1">
          <span className="text-[10px] text-gray-400">简要描述</span>
          <input
            type="text"
            value={displayValue}
            onChange={handleInputChange}
            onBlur={handleInputBlur}
            onKeyDown={handleInputKeyDown}
            className="w-10 text-center text-xs border border-gray-200 rounded px-1 py-0.5 bg-white focus:outline-none focus:border-blue-400"
          />
          <span className="text-[10px] text-gray-400">:</span>
          <span className="text-[10px] text-gray-400">要点列表</span>
        </div>
      </div>
      <div className="flex items-center gap-2">
        <span className="text-[10px] text-gray-400 w-5 text-right">0.1</span>
        <input
          type="range"
          min="0.1"
          max="0.5"
          step="0.01"
          value={value}
          onChange={handleSliderChange}
          className="flex-1 h-1.5 bg-gray-200 rounded-full appearance-none cursor-pointer accent-blue-600"
        />
        <span className="text-[10px] text-gray-400 w-5">0.5</span>
      </div>
      <div className="flex justify-between mt-0.5">
        <span className="text-[10px] text-gray-400">{descPct}%</span>
        <span className="text-[10px] text-gray-400">{detailsPct}%</span>
      </div>
    </div>
  );
}

function ModuleStyleTab({ settings, update }: { settings: TemplateSettings; update: (p: Partial<TemplateSettings>) => void }) {
  return (
    <div className="space-y-4">
      {/* 1. Title Color */}
      <div>
        <h4 className="text-xs font-medium text-gray-600 mb-2">标题颜色</h4>
        <ColorPresetPicker
          value={settings.moduleTitleColor}
          onChange={(c) => update({ moduleTitleColor: c })}
          presets={HEADER_COLOR_PRESETS}
        />
      </div>

      {/* 2. Module Style Grid */}
      <div>
        <h4 className="text-xs font-medium text-gray-600 mb-2">模块样式</h4>
        <div className="grid grid-cols-2 gap-2">
          {MODULE_STYLE_PRESETS.map((preset) => {
            const isActive = settings.moduleStyle === preset.value;
            return (
              <button
                key={preset.value}
                onClick={() => update({ moduleStyle: preset.value })}
                className={`text-left p-2.5 rounded border-2 transition-all ${
                  isActive
                    ? 'border-blue-500 bg-blue-50'
                    : 'border-gray-200 hover:border-gray-300'
                }`}
              >
                <ModuleStylePreview style={preset.value} color={settings.moduleTitleColor} />
                <div className="text-xs font-medium text-gray-700 mt-1.5">{preset.label}</div>
                <div className="text-[10px] text-gray-400 mt-0.5">{preset.desc}</div>
              </button>
            );
          })}
        </div>
      </div>

      {/* 3. Table Column Ratio (only when table style is selected) */}
      {settings.moduleStyle === 'table' && (
        <TableColumnRatioControl
          value={settings.tableColumnRatio}
          onChange={(v) => update({ tableColumnRatio: v })}
        />
      )}
    </div>
  );
}

function ModuleStylePreview({ style, color }: { style: ModuleStylePreset; color: string }) {
  const baseClasses = "w-full h-12 rounded bg-white p-1.5 flex flex-col";
  const titleBar = <div className="h-1 w-10 rounded-sm mb-1" style={{ backgroundColor: color }} />;

  if (style === 'stereoscopic') {
    return (
      <div className={`${baseClasses} shadow-md border border-gray-200`}>
        {titleBar}
        <div className="flex justify-between">
          <div className="h-1 w-8 bg-gray-300 rounded-sm" />
          <div className="h-1 w-5 bg-gray-200 rounded-sm" />
        </div>
        <div className="h-0.5 w-16 bg-gray-200 rounded-sm mt-1" />
      </div>
    );
  }
  if (style === 'table') {
    return (
      <div className={`${baseClasses} border border-gray-300`}>
        {titleBar}
        <div className="flex border-b border-gray-200 pb-0.5 mb-0.5">
          <div className="h-1 w-8 bg-gray-300 rounded-sm" />
          <div className="h-1 w-6 bg-gray-300 rounded-sm ml-2" />
          <div className="h-1 w-5 bg-gray-200 rounded-sm ml-2" />
        </div>
        <div className="h-0.5 w-16 bg-gray-200 rounded-sm" />
      </div>
    );
  }
  if (style === 'avant-garde') {
    return (
      <div className={`${baseClasses} border-l-2`} style={{ borderLeftColor: color }}>
        <div className="flex gap-1.5">
          <div className="h-1 w-2 rounded-sm mt-0.5" style={{ backgroundColor: color }} />
          <div>
            {titleBar}
            <div className="flex justify-between">
              <div className="h-1 w-8 bg-gray-300 rounded-sm" />
              <div className="h-1 w-4 bg-gray-200 rounded-sm" />
            </div>
          </div>
        </div>
      </div>
    );
  }
  // flat
  return (
    <div className={baseClasses}>
      {titleBar}
      <div className="flex justify-between">
        <div className="h-1 w-10 bg-gray-700 rounded-sm font-bold" />
        <div className="h-1 w-5 bg-gray-300 rounded-sm" />
      </div>
      <div className="h-0.5 w-20 bg-gray-200 rounded-sm mt-1" />
    </div>
  );
}
