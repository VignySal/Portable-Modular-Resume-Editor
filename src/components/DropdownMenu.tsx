import React, { useEffect, useRef, type ReactNode } from 'react';

interface DropdownMenuProps {
  open: boolean;
  children: ReactNode;
  width?: string;
  align?: 'left' | 'right';
  onClose: () => void;
}

export default function DropdownMenu({ open, children, width = 'w-80', align = 'right', onClose }: DropdownMenuProps) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const handleMouseDown = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) {
        onClose();
      }
    };
    document.addEventListener('mousedown', handleMouseDown);
    return () => document.removeEventListener('mousedown', handleMouseDown);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div ref={ref} className={`absolute top-full mt-1 ${align === 'right' ? 'right-0' : 'left-0'} ${width} bg-white rounded-lg shadow-xl border border-gray-200 z-50`}>
      <div className={`absolute -top-1.5 ${align === 'right' ? 'right-3' : 'left-3'} w-3 h-3 bg-white border-t border-l border-gray-200 transform rotate-45`} />
      <div className="max-h-[480px] overflow-y-auto p-3">
        {children}
      </div>
    </div>
  );
}
