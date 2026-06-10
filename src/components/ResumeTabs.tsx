import React, { useState, useRef, useCallback, useEffect } from 'react';
import type { ResumeTab } from '../types';

interface ResumeTabsProps {
  tabs: ResumeTab[];
  activeTabId: string;
  onSwitch: (tabId: string) => void;
  onAdd: () => void;
  onClose: (tabId: string) => void;
  onRename: (tabId: string, name: string) => void;
}

export default function ResumeTabs({ tabs, activeTabId, onSwitch, onAdd, onClose, onRename }: ResumeTabsProps) {
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editValue, setEditValue] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (editingId && inputRef.current) {
      inputRef.current.focus();
      inputRef.current.select();
    }
  }, [editingId]);

  const handleDoubleClick = useCallback((tab: ResumeTab) => {
    setEditingId(tab.id);
    setEditValue(tab.name);
  }, []);

  const commitRename = useCallback(() => {
    if (editingId) {
      const trimmed = editValue.trim();
      if (trimmed && trimmed !== tabs.find((t) => t.id === editingId)?.name) {
        onRename(editingId, trimmed);
      }
      setEditingId(null);
    }
  }, [editingId, editValue, tabs, onRename]);

  const handleKeyDown = useCallback(
    (e: React.KeyboardEvent) => {
      if (e.key === 'Enter') {
        commitRename();
      } else if (e.key === 'Escape') {
        setEditingId(null);
      }
    },
    [commitRename],
  );

  return (
    <div className="flex items-end bg-gray-100 border-b border-gray-200 shrink-0 overflow-hidden">
      <div className="flex items-end flex-1 min-w-0 overflow-x-auto" style={{ scrollbarWidth: 'none' }}>
        {tabs.map((tab) => {
          const isActive = tab.id === activeTabId;
          return (
            <div
              key={tab.id}
              onClick={() => onSwitch(tab.id)}
              onDoubleClick={() => handleDoubleClick(tab)}
              title={tab.isDirty ? `${tab.name} (未保存)` : tab.name}
              className={`group flex items-center gap-0.5 min-w-0 max-w-[160px] px-3 py-1.5 text-xs cursor-pointer select-none border-r border-gray-200 transition-colors shrink-0 ${
                isActive
                  ? 'bg-white text-blue-700 border-t-2 border-t-blue-600 -mb-[1px] pb-[7px]'
                  : 'bg-gray-50 text-gray-500 hover:bg-gray-100 border-t-2 border-t-transparent pb-[7px]'
              }`}
            >
              {editingId === tab.id ? (
                <input
                  ref={inputRef}
                  value={editValue}
                  onChange={(e) => setEditValue(e.target.value)}
                  onBlur={commitRename}
                  onKeyDown={handleKeyDown}
                  onClick={(e) => e.stopPropagation()}
                  className="w-full bg-white border border-blue-400 rounded px-1 py-0 text-xs outline-none"
                  style={{ minWidth: '60px' }}
                />
              ) : (
                <>
                  <span className="truncate">{tab.name}</span>
                  {tab.isDirty && (
                    <span className="w-1.5 h-1.5 bg-blue-500 rounded-full shrink-0" />
                  )}
                </>
              )}
              {tabs.length > 1 && editingId !== tab.id && (
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    onClose(tab.id);
                  }}
                  className="shrink-0 w-4 h-4 flex items-center justify-center rounded text-gray-400 hover:text-gray-700 hover:bg-gray-200 opacity-0 group-hover:opacity-100 transition-opacity ml-0.5"
                >
                  ×
                </button>
              )}
            </div>
          );
        })}
      </div>
      <button
        onClick={onAdd}
        title="新建简历"
        className="shrink-0 w-7 h-7 flex items-center justify-center text-gray-500 hover:text-blue-600 hover:bg-gray-200 rounded m-0.5 transition-colors"
      >
        +
      </button>
    </div>
  );
}
