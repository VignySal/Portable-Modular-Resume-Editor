import React, { useState, useCallback, useRef, useEffect } from 'react';
import { useDroppable } from '@dnd-kit/core';
import {
  DndContext,
  PointerSensor,
  KeyboardSensor,
  useSensor,
  useSensors,
  type DragEndEvent,
} from '@dnd-kit/core';
import {
  SortableContext,
  verticalListSortingStrategy,
  useSortable,
  sortableKeyboardCoordinates,
} from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import type { CanvasItem as CanvasItemType } from '../types';
import { BUILT_IN_CATEGORIES } from '../types';
import MaterialItem from './MaterialItem';
import MaterialEditor from './MaterialEditor';
import type { MaterialEditorHandle } from './MaterialEditor';
import type { EditableFields } from './MaterialEditor';

interface CanvasProps {
  items: CanvasItemType[];
  categoryLabels: Record<string, string>;
  categoryOrder: string[];
  onReorderCategories: (fromIndex: number, toIndex: number) => void;
  onRemove: (instanceId: string) => void;
  onUpdateItem: (instanceId: string, updates: Partial<CanvasItemType>) => void;
  onSave: () => void;
  onOpenSaved: () => void;
}

function SortableCanvasItem({ item, onRemove, onDoubleClick, categoryLabel }: {
  item: CanvasItemType;
  onRemove: (id: string) => void;
  onDoubleClick: (item: CanvasItemType) => void;
  categoryLabel: string;
}) {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({
    id: item.instanceId,
    data: { type: 'canvas-item', item },
  });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.4 : 1,
  };

  return (
    <div ref={setNodeRef} style={style} {...attributes} onDoubleClick={() => onDoubleClick(item)}>
      <div className="relative group">
        <MaterialItem
          title={item.title}
          subtitle={item.subtitle}
          date={item.date}
          description={item.description}
          details={item.details}
          category={item.category}
          categoryLabel={categoryLabel}
          compact
          dragHandleProps={listeners}
        />
        <button
          onClick={() => onRemove(item.instanceId)}
          className="absolute -top-1.5 -right-1.5 w-5 h-5 bg-red-500 text-white rounded-full text-xs
                     flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity
                     hover:bg-red-600 shadow"
          title="从画布移除"
        >
          ✕
        </button>
      </div>
    </div>
  );
}

function DroppableCanvas({ children, isEmpty }: { children: React.ReactNode; isEmpty: boolean }) {
  const { setNodeRef, isOver } = useDroppable({ id: 'canvas-droppable' });

  return (
    <div
      ref={setNodeRef}
      className={`flex-1 overflow-y-auto p-3 transition-colors min-h-0 ${
        isOver ? 'bg-blue-50' : 'bg-panel-center'
      } ${isEmpty ? 'flex items-center justify-center' : ''}`}
    >
      {isEmpty ? (
        <div className={`text-center pointer-events-none ${isOver ? 'text-blue-500' : 'text-gray-400'}`}>
          <div className="text-4xl mb-2">⬇</div>
          <p className="text-sm">从左侧拖拽素材到这里</p>
          <p className="text-xs mt-1">或在素材上编辑不同版本</p>
        </div>
      ) : (
        <div className="space-y-2">{children}</div>
      )}
    </div>
  );
}

function SortableCategoryItem({ id, label }: { id: string; label: string }) {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id, data: { type: 'category-order' } });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.4 : 1,
  };

  return (
    <div
      ref={setNodeRef}
      style={style}
      className="flex items-center gap-2 px-3 py-2 bg-white hover:bg-gray-50 rounded border border-gray-100"
    >
      <span {...attributes} {...listeners} className="text-gray-400 cursor-grab active:cursor-grabbing select-none text-sm">
        ⠿
      </span>
      <span className="text-sm text-gray-700">{label}</span>
    </div>
  );
}

function CategoryOrderDropdown({
  categoryOrder,
  categoryLabels,
  onReorder,
  onClose,
}: {
  categoryOrder: string[];
  categoryLabels: Record<string, string>;
  onReorder: (fromIndex: number, toIndex: number) => void;
  onClose: () => void;
}) {
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 8 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates })
  );

  const handleDragEnd = useCallback(
    (event: DragEndEvent) => {
      const { active, over } = event;
      if (over && active.id !== over.id) {
        const oldIndex = categoryOrder.indexOf(active.id as string);
        const newIndex = categoryOrder.indexOf(over.id as string);
        if (oldIndex !== -1 && newIndex !== -1) {
          onReorder(oldIndex, newIndex);
        }
      }
    },
    [categoryOrder, onReorder]
  );

  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) {
        onClose();
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [onClose]);

  return (
    <div
      ref={ref}
      className="absolute top-full right-0 mt-1 w-48 bg-white rounded-lg shadow-lg border border-gray-200 z-50 py-1"
    >
      <div className="px-3 py-1.5 text-xs text-gray-400 border-b border-gray-100">
        拖拽调整模块顺序
      </div>
      <DndContext sensors={sensors} collisionDetection={undefined} onDragEnd={handleDragEnd}>
        <SortableContext items={categoryOrder} strategy={verticalListSortingStrategy}>
          <div className="space-y-0.5 p-1">
            {categoryOrder.map((catId) => (
              <SortableCategoryItem
                key={catId}
                id={catId}
                label={categoryLabels[catId] || catId}
              />
            ))}
          </div>
        </SortableContext>
      </DndContext>
    </div>
  );
}

export default function Canvas({ items, categoryLabels, categoryOrder, onReorderCategories, onRemove, onUpdateItem, onSave, onOpenSaved }: CanvasProps) {
  const itemIds = items.map((i) => i.instanceId);
  const [showCategoryOrder, setShowCategoryOrder] = useState(false);
  const [editingInstanceId, setEditingInstanceId] = useState<string | null>(null);
  const editorRef = useRef<MaterialEditorHandle | null>(null);

  const dismissEditor = () => {
    if (editorRef.current && editingItem) {
      const fields = editorRef.current.getFields();
      onUpdateItem(editingItem.instanceId, fields);
    }
    setEditingInstanceId(null);
  };

  const editingItem = editingInstanceId ? items.find((i) => i.instanceId === editingInstanceId) : null;

  return (
    <main className="w-full flex flex-col bg-panel-center h-full">
      <div className="p-3 border-b border-gray-200 shrink-0">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-sm font-bold text-gray-700">画布编排</h2>
            <p className="text-xs text-gray-400 mt-0.5">
              {items.length > 0
                ? `已添加 ${items.length} 个模块，可拖拽排序`
                : '拖入素材并排序'}
            </p>
          </div>
          <div className="flex items-center gap-1.5 relative">
            <div className="relative">
              <button
                onClick={() => setShowCategoryOrder((v) => !v)}
                className={`text-xs px-2.5 py-1.5 border rounded transition-colors whitespace-nowrap ${
                  showCategoryOrder
                    ? 'border-blue-400 bg-blue-50 text-blue-700'
                    : 'border-gray-300 text-gray-600 hover:bg-gray-50'
                }`}
                title="调整模块显示顺序"
              >
                模块排序
              </button>
              {showCategoryOrder && (
                <CategoryOrderDropdown
                  categoryOrder={categoryOrder}
                  categoryLabels={categoryLabels}
                  onReorder={onReorderCategories}
                  onClose={() => setShowCategoryOrder(false)}
                />
              )}
            </div>
            <button
              onClick={onSave}
              className="text-xs px-2.5 py-1.5 bg-blue-600 text-white rounded hover:bg-blue-700 transition-colors whitespace-nowrap"
              title="保存当前简历"
            >
              保存
            </button>
            <button
              onClick={onOpenSaved}
              className="text-xs px-2.5 py-1.5 border border-gray-300 text-gray-600 rounded hover:bg-gray-50 transition-colors whitespace-nowrap"
              title="查看已保存的简历"
            >
              简历库
            </button>
          </div>
        </div>
      </div>

      <DroppableCanvas isEmpty={items.length === 0}>
        <SortableContext items={itemIds} strategy={verticalListSortingStrategy}>
          {items.map((item) => (
            <SortableCanvasItem
              key={item.instanceId}
              item={item}
              categoryLabel={categoryLabels[item.category] || item.category}
              onRemove={onRemove}
              onDoubleClick={(it) => setEditingInstanceId(it.instanceId)}
            />
          ))}
        </SortableContext>
      </DroppableCanvas>

      {editingItem && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/40"
          onMouseDown={(e) => { if (e.target === e.currentTarget) dismissEditor(); }}
        >
          <div className="bg-white rounded-lg shadow-xl p-5 w-[420px] max-h-[80vh] overflow-y-auto">
            <h3 className="text-sm font-bold text-gray-700 mb-3">
              编辑 - {categoryLabels[editingItem.category] || editingItem.category}
            </h3>
            <MaterialEditor
              ref={editorRef}
              fields={editingItem}
              category={editingItem.category}
              isCustom={!BUILT_IN_CATEGORIES.includes(editingItem.category)}
              onSave={(fields: EditableFields) => {
                onUpdateItem(editingItem.instanceId, fields);
                setEditingInstanceId(null);
              }}
              onCancel={() => setEditingInstanceId(null)}
            />
          </div>
        </div>
      )}
    </main>
  );
}
