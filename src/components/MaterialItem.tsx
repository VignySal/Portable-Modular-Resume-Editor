import React, { useState, useRef, useEffect } from 'react';

interface MaterialItemProps {
  title: string;
  subtitle: string;
  date: string;
  description: string;
  details: string[];
  category: string;
  categoryLabel?: string;
  compact?: boolean;
  showActions?: boolean;
  onEdit?: () => void;
  onDelete?: () => void;
  onAddToCanvas?: () => void;
  isOnCanvas?: boolean;
  onDoubleClick?: () => void;
  dragHandleProps?: React.HTMLAttributes<HTMLElement>;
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

export default function MaterialItem({
  title,
  subtitle,
  date,
  description,
  details,
  category,
  categoryLabel,
  compact = false,
  showActions = false,
  onEdit,
  onDelete,
  onAddToCanvas,
  isOnCanvas = false,
  onDoubleClick,
  dragHandleProps,
}: MaterialItemProps) {
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!menuOpen) return;
    const handleClickOutside = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [menuOpen]);
  return (
    <div
      className={`rounded-lg bg-white border border-gray-200 shadow-sm transition-shadow hover:shadow-md ${
        compact ? 'p-3' : 'p-3'
      }`}
      onDoubleClick={onDoubleClick}
    >
      <div className="flex items-start justify-between gap-2">
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 flex-wrap">
            <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${getCategoryStyle(category)}`}>
              {categoryLabel || category}
            </span>
            {dragHandleProps && (
              <span
                {...dragHandleProps}
                className="text-gray-400 cursor-grab active:cursor-grabbing select-none text-sm"
                title="拖拽排序"
              >
                ⠿
              </span>
            )}
          </div>
          <h4 className="font-semibold text-sm text-gray-800 mt-1 truncate">{title || '(未命名)'}</h4>
          {subtitle && (
            <p className="text-xs text-gray-500 truncate">{subtitle}</p>
          )}
          {date && (
            <p className="text-xs text-gray-400">{date}</p>
          )}
          {!compact && description && (
            <p className="text-xs text-gray-600 mt-1 line-clamp-2">{description}</p>
          )}
          {!compact && details.length > 0 && details[0] && (
            <ul className="text-xs text-gray-600 mt-1 pl-3 list-disc">
              {details.filter(Boolean).slice(0, 2).map((d, i) => (
                <li key={i} className="line-clamp-1">{d}</li>
              ))}
              {details.filter(Boolean).length > 2 && (
                <li className="text-gray-400">+{details.filter(Boolean).length - 2} 条</li>
              )}
            </ul>
          )}
        </div>

        {showActions && (
          <div className="flex flex-col gap-1 shrink-0">
            {onAddToCanvas && (
              <button
                onClick={(e) => { e.stopPropagation(); onAddToCanvas(); }}
                className={`text-lg font-extrabold px-2 py-1 rounded transition-colors leading-none ${
                  isOnCanvas
                    ? 'text-blue-600 hover:bg-blue-50'
                    : 'text-gray-800 hover:bg-gray-100'
                }`}
                title={isOnCanvas ? '更新到画布' : '添加到画布'}
              >
                {isOnCanvas ? '↻' : '+'}
              </button>
            )}
            {onEdit && (
              <button
                onClick={(e) => { e.stopPropagation(); onEdit(); }}
                className="text-xs px-2 py-1 text-blue-600 hover:bg-blue-50 rounded transition-colors"
              >
                编辑
              </button>
            )}
            {onDelete && (
              <div className="relative flex justify-end" ref={menuRef}>
                <button
                  onClick={(e) => { e.stopPropagation(); setMenuOpen(!menuOpen); }}
                  className="text-lg font-bold px-1.5 py-0.5 text-gray-400 hover:bg-gray-100 rounded transition-colors leading-none"
                  title="更多操作"
                >
                  ⋯
                </button>
                {menuOpen && (
                  <div className="absolute right-0 top-full mt-1 bg-white border border-gray-200 rounded shadow-lg z-50 py-1 min-w-[80px]">
                    <button
                      onClick={(e) => { e.stopPropagation(); setMenuOpen(false); onDelete(); }}
                      className="w-full text-left text-xs px-3 py-1.5 text-red-500 hover:bg-red-50 transition-colors"
                    >
                      删除
                    </button>
                  </div>
                )}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
