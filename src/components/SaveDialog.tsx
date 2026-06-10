import React, { useState, useRef, useEffect } from 'react';

interface SaveDialogProps {
  existingNames: string[];
  defaultName?: string;
  onSave: (name: string) => void;
  onCancel: () => void;
}

export default function SaveDialog({ existingNames, defaultName, onSave, onCancel }: SaveDialogProps) {
  const [name, setName] = useState(() => {
    if (defaultName) return defaultName;
    let n = 1;
    let candidate = `resume${n}`;
    while (existingNames.includes(candidate)) {
      n++;
      candidate = `resume${n}`;
    }
    return candidate;
  });
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    inputRef.current?.focus();
    inputRef.current?.select();
  }, []);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = name.trim();
    if (!trimmed) return;
    onSave(trimmed);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40">
      <div className="bg-white rounded-lg shadow-xl w-80 p-5">
        <h3 className="text-sm font-bold text-gray-700 mb-3">保存简历</h3>
        <form onSubmit={handleSubmit}>
          <input
            ref={inputRef}
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="w-full border border-gray-300 rounded px-3 py-2 text-sm focus:outline-none focus:border-blue-400"
            placeholder="请输入简历名称"
          />
          <div className="flex justify-end gap-2 mt-4">
            <button
              type="button"
              onClick={onCancel}
              className="px-4 py-1.5 text-xs text-gray-600 border border-gray-300 rounded hover:bg-gray-50"
            >
              取消
            </button>
            <button
              type="submit"
              className="px-4 py-1.5 text-xs text-white bg-blue-600 rounded hover:bg-blue-700"
            >
              保存
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
