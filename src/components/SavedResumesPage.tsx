import React, { useState, useEffect, useCallback, useRef } from 'react';
import type { SavedResume, CanvasItem, PersonalInfo } from '../types';
import ConfirmDialog from './ConfirmDialog';

interface SavedResumesPageProps {
  onOpen: (resume: SavedResume) => void;
  onBack: () => void;
}

function buildContactLine(info: PersonalInfo): string {
  const parts: string[] = [];
  if (info.phone) parts.push(info.phone);
  if (info.email) parts.push(info.email);
  if (info.address) parts.push(info.address);
  return parts.join('  |  ');
}

function groupByCategory(items: CanvasItem[], order: string[]): Record<string, CanvasItem[]> {
  const grouped: Record<string, CanvasItem[]> = {};
  for (const cat of order) {
    grouped[cat] = items.filter((i) => i.category === cat);
  }
  return grouped;
}

const CARD_SCALE = 0.3;
const CARD_WIDTH = 500;
const CARD_CONTENT_HEIGHT = 450; // upper portion to show

const CATEGORY_ORDER = ['experience', 'project', 'education', 'skill'];

const CATEGORY_LABELS: Record<string, string> = {
  experience: '工作经历',
  project: '项目经验',
  education: '教育背景',
  skill: '专业技能',
};

function MiniPreview({ resume }: { resume: SavedResume }) {
  const { canvasItems, personalInfo, fontSettings } = resume;
  const contactLine = buildContactLine(personalInfo);
  const grouped = groupByCategory(canvasItems, CATEGORY_ORDER);

  return (
    <div
      className="bg-white overflow-hidden"
      style={{
        width: CARD_WIDTH * CARD_SCALE,
        height: CARD_CONTENT_HEIGHT * CARD_SCALE,
        fontFamily: fontSettings.family,
        fontSize: fontSettings.baseSize * CARD_SCALE,
        lineHeight: fontSettings.lineHeight,
        color: '#1e293b',
      }}
    >
      <div style={{ padding: `${28 * CARD_SCALE}px ${24 * CARD_SCALE}px` }}>
        {/* Header */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 16 * CARD_SCALE, marginBottom: 14 * CARD_SCALE }}>
          {personalInfo.photoDataUrl && (
            <div style={{
              width: 56 * CARD_SCALE, height: 72 * CARD_SCALE, borderRadius: 3 * CARD_SCALE,
              overflow: 'hidden', border: '1px solid #e2e8f0', flexShrink: 0,
            }}>
              <img src={personalInfo.photoDataUrl} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
            </div>
          )}
          <div style={{ flex: 1, minWidth: 0 }}>
            <div style={{
              fontSize: `${1.54}em`, fontWeight: 700, letterSpacing: '1.5px', marginBottom: 2 * CARD_SCALE,
            }}>
              {personalInfo.name || '姓名'}
            </div>
            {contactLine && (
              <div style={{ fontSize: `${0.77}em`, color: '#64748b' }}>{contactLine}</div>
            )}
          </div>
        </div>

        {/* Body - first two non-empty categories */}
        {CATEGORY_ORDER.map((cat) => {
          const catItems = grouped[cat] || [];
          if (catItems.length === 0) return null;
          return (
            <div key={cat}>
              <div style={{
                fontSize: `${1}em`, fontWeight: 700, color: '#1e40af',
                borderBottom: '1.5px solid #1e40af', paddingBottom: 3 * CARD_SCALE,
                margin: `${16 * CARD_SCALE}px 0 ${8 * CARD_SCALE}px`,
                textTransform: 'uppercase', letterSpacing: '1px',
              }}>
                {CATEGORY_LABELS[cat] || cat}
              </div>
              {catItems.slice(0, 2).map((item) => (
                <div key={item.instanceId} style={{ marginBottom: 10 * CARD_SCALE }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline' }}>
                    <div>
                      <div style={{ fontSize: `${0.92}em`, fontWeight: 600 }}>
                        {item.title || '(未命名)'}
                      </div>
                      {item.subtitle && (
                        <div style={{ fontSize: `${0.85}em`, color: '#475569' }}>{item.subtitle}</div>
                      )}
                    </div>
                    {item.date && (
                      <div style={{ fontSize: `${0.77}em`, color: '#94a3b8', whiteSpace: 'nowrap' }}>
                        {item.date}
                      </div>
                    )}
                  </div>
                  {item.description && (
                    <div style={{ marginTop: 2 * CARD_SCALE, fontSize: `${0.77}em`, color: '#475569' }}>
                      {item.description.length > 60
                        ? item.description.slice(0, 60) + '...'
                        : item.description}
                    </div>
                  )}
                </div>
              ))}
            </div>
          );
        })}
      </div>
    </div>
  );
}

function formatDate(iso: string): string {
  const d = new Date(iso);
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

export default function SavedResumesPage({ onOpen, onBack }: SavedResumesPageProps) {
  const [resumes, setResumes] = useState<SavedResume[]>([]);
  const [loading, setLoading] = useState(true);
  const [menuOpen, setMenuOpen] = useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<SavedResume | null>(null);
  const [selectedFileNames, setSelectedFileNames] = useState<Set<string>>(new Set());
  const [batchDeleting, setBatchDeleting] = useState(false);
  const [showBatchDeleteConfirm, setShowBatchDeleteConfirm] = useState(false);
  const [renamingFileName, setRenamingFileName] = useState<string | null>(null);
  const [renamingValue, setRenamingValue] = useState('');
  const renameInputRef = useRef<HTMLInputElement>(null);

  const allSelected = resumes.length > 0 && selectedFileNames.size === resumes.length;

  const toggleSelectAll = () => {
    if (allSelected) {
      setSelectedFileNames(new Set());
    } else {
      setSelectedFileNames(new Set(resumes.map((r) => r.fileName)));
    }
  };

  const toggleSelect = (fileName: string) => {
    setSelectedFileNames((prev) => {
      const next = new Set(prev);
      if (next.has(fileName)) {
        next.delete(fileName);
      } else {
        next.add(fileName);
      }
      return next;
    });
  };

  const handleBatchDelete = async () => {
    setBatchDeleting(true);
    const toDelete = [...selectedFileNames];
    for (const fileName of toDelete) {
      try {
        await window.electronAPI.deleteResume(fileName);
      } catch (err) {
        console.error('Failed to delete resume:', fileName, err);
      }
    }
    setResumes((prev) => prev.filter((r) => !selectedFileNames.has(r.fileName)));
    setSelectedFileNames(new Set());
    setBatchDeleting(false);
  };

  const loadResumes = useCallback(async () => {
    try {
      const data = await window.electronAPI.loadResumes();
      setResumes(data);
    } catch (err) {
      console.error('Failed to load resumes:', err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadResumes();
  }, [loadResumes]);

  const handleDelete = async () => {
    if (!deleteTarget) return;
    try {
      await window.electronAPI.deleteResume(deleteTarget.fileName);
      setResumes((prev) => prev.filter((r) => r.fileName !== deleteTarget.fileName));
    } catch (err) {
      console.error('Failed to delete resume:', err);
    } finally {
      setDeleteTarget(null);
    }
  };

  const startRename = (resume: SavedResume) => {
    setRenamingFileName(resume.fileName);
    setRenamingValue(resume.name);
    setTimeout(() => {
      renameInputRef.current?.focus();
      renameInputRef.current?.select();
    }, 0);
  };

  const commitRename = async () => {
    if (!renamingFileName) return;
    const trimmed = renamingValue.trim();
    if (!trimmed) {
      setRenamingFileName(null);
      return;
    }
    try {
      await window.electronAPI.renameResume(renamingFileName, trimmed);
      setResumes((prev) =>
        prev.map((r) =>
          r.fileName === renamingFileName ? { ...r, name: trimmed } : r,
        ),
      );
    } catch (err) {
      console.error('Failed to rename resume:', err);
    } finally {
      setRenamingFileName(null);
    }
  };

  const handleDoubleClick = (resume: SavedResume) => {
    onOpen(resume);
  };

  const toggleMenu = (fileName: string) => {
    setMenuOpen((prev) => (prev === fileName ? null : fileName));
  };

  return (
    <div className="h-screen w-screen bg-gray-100 flex flex-col select-none">
      {/* Top bar */}
      <div className="shrink-0 bg-white border-b border-gray-200 px-4 py-3 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <button
            onClick={onBack}
            className="text-xs px-3 py-1.5 border border-gray-300 rounded hover:bg-gray-50 text-gray-600"
          >
            ← 返回编辑
          </button>
          <h2 className="text-sm font-bold text-gray-700">已保存的简历</h2>
        </div>
        <div className="flex items-center gap-3">
          {selectedFileNames.size > 0 && (
            <button
              onClick={() => setShowBatchDeleteConfirm(true)}
              className="text-xs px-3 py-1.5 bg-red-600 text-white rounded hover:bg-red-700 transition-colors"
            >
              删除所选 ({selectedFileNames.size})
            </button>
          )}
          <label className="flex items-center gap-1.5 text-xs text-gray-500 cursor-pointer select-none">
            <input
              type="checkbox"
              checked={allSelected}
              onChange={toggleSelectAll}
              className="w-3.5 h-3.5 rounded border-gray-300 text-blue-600 focus:ring-blue-500"
            />
            全选
          </label>
          <span className="text-xs text-gray-400">{resumes.length} 份简历</span>
        </div>
      </div>

      {/* Content */}
      <div className="flex-1 overflow-auto p-6">
        {loading ? (
          <div className="flex items-center justify-center h-full text-gray-400 text-sm">加载中...</div>
        ) : resumes.length === 0 ? (
          <div className="flex items-center justify-center h-full text-gray-400 text-sm">
            暂无保存的简历，在编辑页面点击"保存"按钮保存简历
          </div>
        ) : (
          <div className="grid gap-4" style={{
            gridTemplateColumns: 'repeat(auto-fill, minmax(180px, 1fr))',
          }}>
            {resumes.map((resume) => (
              <div
                key={resume.fileName}
                className={`group relative bg-white rounded-lg shadow-sm border transition-all cursor-pointer ${
                  selectedFileNames.has(resume.fileName)
                    ? 'border-blue-500 shadow-md ring-1 ring-blue-200'
                    : 'border-gray-200 hover:shadow-md hover:border-blue-300'
                }`}
                onDoubleClick={() => handleDoubleClick(resume)}
              >
                {/* Selection checkbox */}
                <div className="absolute top-1.5 left-1.5 z-10">
                  <input
                    type="checkbox"
                    checked={selectedFileNames.has(resume.fileName)}
                    onChange={() => toggleSelect(resume.fileName)}
                    onClick={(e) => e.stopPropagation()}
                    className={`w-4 h-4 rounded border-gray-300 text-blue-600 focus:ring-blue-500 transition-opacity ${
                      selectedFileNames.has(resume.fileName) ? 'opacity-100' : 'opacity-0 group-hover:opacity-100'
                    }`}
                  />
                </div>

                {/* Mini preview */}
                <div className="flex items-center justify-center p-2 bg-gray-50 rounded-t-lg overflow-hidden"
                  style={{ height: CARD_CONTENT_HEIGHT * CARD_SCALE + 16 }}
                >
                  <div className="rounded-sm overflow-hidden border border-gray-200 shadow-sm">
                    <MiniPreview resume={resume} />
                  </div>
                </div>

                {/* Name */}
                <div className="px-2 py-1.5 border-t border-gray-100 flex items-center justify-between">
                  {renamingFileName === resume.fileName ? (
                    <input
                      ref={renameInputRef}
                      className="text-xs text-gray-700 flex-1 border border-blue-400 rounded px-1 py-0.5 focus:outline-none focus:border-blue-500"
                      value={renamingValue}
                      onChange={(e) => setRenamingValue(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') commitRename();
                        if (e.key === 'Escape') setRenamingFileName(null);
                      }}
                      onBlur={commitRename}
                      onClick={(e) => e.stopPropagation()}
                    />
                  ) : (
                    <span className="text-xs text-gray-700 truncate flex-1" title={resume.name}>
                      {resume.name}
                    </span>
                  )}

                  {/* Three-dot menu */}
                  <div className="relative">
                    <button
                      onClick={(e) => { e.stopPropagation(); toggleMenu(resume.fileName); }}
                      className="w-5 h-5 flex items-center justify-center rounded text-gray-400
                                 hover:bg-gray-100 hover:text-gray-600 opacity-0 group-hover:opacity-100
                                 transition-opacity text-xs leading-none"
                      title="更多操作"
                    >
                      •••
                    </button>
                    {menuOpen === resume.fileName && (
                      <>
                        <div
                          className="fixed inset-0 z-10"
                          onClick={(e) => { e.stopPropagation(); setMenuOpen(null); }}
                        />
                        <div className="absolute right-0 bottom-full mb-1 z-20 bg-white rounded shadow-lg
                                        border border-gray-200 py-1 min-w-[80px]">
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              setMenuOpen(null);
                              handleDoubleClick(resume);
                            }}
                            className="block w-full text-left px-3 py-1.5 text-xs text-gray-700 hover:bg-gray-50"
                          >
                            打开
                          </button>
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              setMenuOpen(null);
                              startRename(resume);
                            }}
                            className="block w-full text-left px-3 py-1.5 text-xs text-gray-700 hover:bg-gray-50"
                          >
                            重命名
                          </button>
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              setMenuOpen(null);
                              setDeleteTarget(resume);
                            }}
                            className="block w-full text-left px-3 py-1.5 text-xs text-red-600 hover:bg-red-50"
                          >
                            删除
                          </button>
                        </div>
                      </>
                    )}
                  </div>
                </div>

                {/* Date */}
                <div className="px-2 pb-1.5">
                  <span className="text-[10px] text-gray-400">{formatDate(resume.savedAt)}</span>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Delete confirmation */}
      {deleteTarget && (
        <ConfirmDialog
          message={`确定要删除"${deleteTarget.name}"吗？此操作不可撤销。`}
          confirmLabel="删除"
          onConfirm={handleDelete}
          onCancel={() => setDeleteTarget(null)}
        />
      )}

      {/* Batch delete confirmation */}
      {showBatchDeleteConfirm && (
        <ConfirmDialog
          message={`确定要删除选中的 ${selectedFileNames.size} 份简历吗？此操作不可撤销。`}
          confirmLabel="删除"
          cancelLabel="取消"
          onConfirm={() => {
            setShowBatchDeleteConfirm(false);
            handleBatchDelete();
          }}
          onCancel={() => setShowBatchDeleteConfirm(false)}
        />
      )}
    </div>
  );
}
