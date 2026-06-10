import React, { useEffect, useState, useRef } from 'react';
import ReactDOM from 'react-dom/client';
import './index.css';
import type { CanvasItem, FontSettings, PersonalInfo, CustomBackgroundDef, TemplateSettings } from './types';
import { lightenColor, resolveBackgroundStyle, DEFAULT_TEMPLATE_SETTINGS, getSpacingVars } from './types';
import { ResumeHeader, ResumeBody } from './components/ResumeContent';

interface ResumeData {
  personalInfo: PersonalInfo;
  items: CanvasItem[];
  categoryLabels: Record<string, string>;
  categoryOrder: string[];
  fontSettings: FontSettings;
  themeColor?: string;
  backgroundPreset?: string;
  customBackgrounds?: CustomBackgroundDef[];
  templateSettings?: TemplateSettings;
}

function PrintResume() {
  const [data, setData] = useState<ResumeData | null>(null);
  const [bgDataUrls, setBgDataUrls] = useState<Record<string, string>>({});
  const readySent = useRef(false);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const dataPath = params.get('data');
    if (!dataPath) {
      document.body.textContent = 'Missing data path';
      return;
    }
    window.electronAPI.getPrintData!(dataPath)
      .then((resumeData: unknown) => {
        setData(resumeData as ResumeData);
      })
      .catch((err: Error) => {
        document.body.textContent = 'Error: ' + (err.message || 'Failed to load data');
      });
  }, []);

  // Re-read custom background images
  useEffect(() => {
    if (!data?.customBackgrounds || data.customBackgrounds.length === 0) return;
    const urls: Record<string, string> = {};
    Promise.all(data.customBackgrounds.map(async (bg) => {
      const dataUrl = await window.electronAPI.readImageAsDataUrl!(bg.filePath);
      if (dataUrl) urls[bg.filePath] = dataUrl;
    })).then(() => setBgDataUrls({ ...urls }));
  }, [data]);

  useEffect(() => {
    if (!data || readySent.current) return;

    // Wait for custom bg images to load if any are expected
    const expectedCustoms = data.customBackgrounds?.length || 0;
    if (expectedCustoms > 0 && Object.keys(bgDataUrls).length < expectedCustoms) return;

    const signalReady = async () => {
      try { await document.fonts.ready; } catch (_) { /* */ }
      await new Promise(r => setTimeout(r, 200));
      if (!readySent.current) {
        readySent.current = true;
        window.electronAPI.printReady!();
      }
    };
    signalReady();
  }, [data, bgDataUrls]);

  if (!data) {
    return <div style={{ padding: 20, color: '#666' }}>Loading...</div>;
  }

  const { personalInfo, items, categoryLabels, categoryOrder, fontSettings, themeColor, backgroundPreset, customBackgrounds, templateSettings } = data;

  const bgStyle = resolveBackgroundStyle(
    backgroundPreset || 'blank',
    customBackgrounds || [],
    (filePath) => bgDataUrls[filePath] || null,
  );

  const cardStyle: React.CSSProperties = {
    fontFamily: fontSettings.family,
    fontSize: `${fontSettings.baseSize}px`,
    lineHeight: fontSettings.lineHeight,
    color: '#1e293b',
    '--theme-color': themeColor ?? '#1e40af',
    '--theme-color-light': lightenColor(themeColor ?? '#1e40af', 0.82),
    ...getSpacingVars(fontSettings.spacing ?? 2),
    minHeight: '1123px',
    ...bgStyle,
  } as React.CSSProperties;

  return (
    <div className="resume-card" style={cardStyle}>
      <ResumeHeader info={personalInfo} templateSettings={templateSettings ?? DEFAULT_TEMPLATE_SETTINGS} />
      <ResumeBody items={items} categoryLabels={categoryLabels} categoryOrder={categoryOrder} templateSettings={templateSettings ?? DEFAULT_TEMPLATE_SETTINGS} />
    </div>
  );
}

const root = ReactDOM.createRoot(document.getElementById('root')!);
root.render(<React.StrictMode><PrintResume /></React.StrictMode>);
