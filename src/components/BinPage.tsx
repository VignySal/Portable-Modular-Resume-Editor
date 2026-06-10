import React, { useState } from 'react';
import type { BinMaterial } from '../types';

interface BinPageProps {
  binMaterials: BinMaterial[];
  categoryLabels: Record<string, string>;
  onRestore: (material: BinMaterial) => void;
  onClear: () => void;
  onBack: () => void;
}

const categoryColors: Record<string, string> = {
  experience: 'bg-blue-100 text-blue-700',
  project: 'bg-green-100 text-green-700',
  education: 'bg-purple-100 text-purple-700',
  skill: 'bg-amber-100 text-amber-700',
};

function getCategoryStyle(cat: string): string {
  return categoryColors[cat] || 'bg-gray-100 text-gray-600';
}

function formatDate(isoStr: string): string {
  try {
    const d = new Date(isoStr);
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')} ${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
  } catch {
    return isoStr;
  }
}

export default function BinPage({ binMaterials, categoryLabels, onRestore, onClear, onBack }: BinPageProps) {
  const [showConfirm, setShowConfirm] = useState(false);

  const grouped = binMaterials.reduce((acc, m) => {
    const cat = m.category;
    if (!acc[cat]) acc[cat] = [];
    acc[cat].push(m);
    return acc;
  }, {} as Record<string, BinMaterial[]>);

  const categories = Object.keys(grouped);

  return (
    <div className="h-screen w-screen flex flex-col bg-gray-50 select-none">
      {/* Header */}
      <header className="bg-white border-b border-gray-200 px-4 py-3 flex items-center justify-between shrink-0">
        <div className="flex items-center gap-3">
          <button
            onClick={onBack}
            className="text-sm text-gray-500 hover:text-gray-700 px-2 py-1 rounded hover:bg-gray-100 transition-colors"
          >
            ← 返回
          </button>
          <h1 className="text-lg font-bold text-gray-700">回收站</h1>
          <span className="text-xs text-gray-400">({binMaterials.length} 项)</span>
        </div>
        {binMaterials.length > 0 && (
          <button
            onClick={() => setShowConfirm(true)}
            className="text-sm px-4 py-1.5 bg-red-500 text-white rounded hover:bg-red-600 transition-colors"
          >
            清空回收站
          </button>
        )}
      </header>

      {/* Content */}
      <div className="flex-1 overflow-y-auto p-4">
        {binMaterials.length === 0 ? (
          <div className="flex items-center justify-center h-full">
            <div className="text-center">
              <svg className="w-12 h-12 text-gray-300 mx-auto mb-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
              </svg>
              <p className="text-gray-400 text-sm">回收站为空</p>
              <p className="text-gray-300 text-xs mt-1">从素材库删除的经历会出现在这里</p>
            </div>
          </div>
        ) : (
          <div className="max-w-2xl mx-auto space-y-6">
            {categories.map((cat) => {
              const catLabel = categoryLabels[cat] || cat;
              return (
                <div key={cat}>
                  <h3 className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-2 px-1">
                    {catLabel}
                  </h3>
                  <div className="space-y-2">
                    {grouped[cat].map((m) => (
                      <div
                        key={m.id}
                        className="bg-white border border-gray-200 rounded-lg p-3 shadow-sm flex items-start justify-between gap-3"
                      >
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2 flex-wrap mb-1">
                            <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${getCategoryStyle(cat)}`}>
                              {catLabel}
                            </span>
                            <span className="text-xs text-gray-400">
                              删除于 {formatDate(m.deletedAt)}
                            </span>
                          </div>
                          <h4 className="font-semibold text-sm text-gray-800 truncate">
                            {m.title || '(未命名)'}
                          </h4>
                          {m.subtitle && (
                            <p className="text-xs text-gray-500 truncate">{m.subtitle}</p>
                          )}
                          {m.date && (
                            <p className="text-xs text-gray-400">{m.date}</p>
                          )}
                        </div>
                        <button
                          onClick={() => onRestore(m)}
                          className="text-xs px-3 py-1 text-blue-600 hover:bg-blue-50 border border-blue-200 rounded transition-colors shrink-0"
                        >
                          恢复
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Confirm dialog */}
      {showConfirm && (
        <div className="fixed inset-0 bg-black/30 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg shadow-xl p-6 max-w-sm w-full mx-4">
            <h3 className="text-base font-semibold text-gray-800 mb-2">确认清空回收站</h3>
            <p className="text-sm text-gray-500 mb-4">
              此操作将永久删除回收站中的 {binMaterials.length} 项素材，无法恢复。
            </p>
            <div className="flex justify-end gap-2">
              <button
                onClick={() => setShowConfirm(false)}
                className="text-sm px-4 py-1.5 bg-gray-200 text-gray-700 rounded hover:bg-gray-300 transition-colors"
              >
                取消
              </button>
              <button
                onClick={() => { setShowConfirm(false); onClear(); }}
                className="text-sm px-4 py-1.5 bg-red-500 text-white rounded hover:bg-red-600 transition-colors"
              >
                确认清空
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
