import React, { useState, useRef } from 'react';
import { useDraggable } from '@dnd-kit/core';
import type { Material, MaterialCategory, PersonalInfo, CustomCategoryDef, CustomField, CanvasItem } from '../types';
import { createEmptyMaterial, MAX_CUSTOM_FIELDS } from '../types';
import MaterialItem from './MaterialItem';
import MaterialEditor from './MaterialEditor';
import type { MaterialEditorHandle } from './MaterialEditor';

interface SidebarProps {
  materials: Material[];
  personalInfo: PersonalInfo;
  customCategories: CustomCategoryDef[];
  categoryLabels: Record<string, string>;
  categoryOrder: MaterialCategory[];
  isCustomCategory: (cat: MaterialCategory) => boolean;
  canvasItems: CanvasItem[];
  onPersonalInfoChange: (info: PersonalInfo) => void;
  onAddCustomCategory: (name: string) => void;
  onRenameCustomCategory: (id: string, name: string) => void;
  onDeleteCustomCategory: (id: string) => void;
  onSave: (material: Material) => void;
  onDelete: (material: Material) => void;
  onAddToCanvas: (material: Material) => void;
  onOpenBin: () => void;
}

function DraggableMaterial({ material, onEdit, onDelete, onAddToCanvas, isOnCanvas, categoryLabel }: {
  material: Material;
  onEdit: () => void;
  onDelete: () => void;
  onAddToCanvas: () => void;
  isOnCanvas: boolean;
  categoryLabel: string;
}) {
  const { attributes, listeners, setNodeRef, transform, isDragging } = useDraggable({
    id: material.id,
    data: { type: 'material', material },
  });

  const style = transform ? {
    transform: `translate3d(${transform.x}px, ${transform.y}px, 0)`,
  } : undefined;

  return (
    <div
      ref={setNodeRef}
      style={style}
      {...listeners}
      {...attributes}
      className={`${isDragging ? 'opacity-50' : ''} cursor-grab active:cursor-grabbing`}
    >
      <MaterialItem
        title={material.title}
        subtitle={material.subtitle}
        date={material.date}
        description={material.description}
        details={material.details}
        category={material.category}
        categoryLabel={categoryLabel}
        compact
        showActions
        onEdit={onEdit}
        onDelete={onDelete}
        onAddToCanvas={onAddToCanvas}
        isOnCanvas={isOnCanvas}
        onDoubleClick={onEdit}
      />
    </div>
  );
}

function PersonalInfoEditor({ info, onChange }: {
  info: PersonalInfo;
  onChange: (info: PersonalInfo) => void;
}) {
  const fileRef = useRef<HTMLInputElement>(null);
  const [editing, setEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const snapshotRef = useRef<PersonalInfo>(info);

  const update = (field: keyof PersonalInfo, value: string) => {
    onChange({ ...info, [field]: value });
    setSaved(false);
  };

  const handleEdit = () => {
    snapshotRef.current = { ...info, customFields: [...(info.customFields ?? [])] };
    setEditing(true);
    setError(null);
  };

  const handleCancel = () => {
    onChange(snapshotRef.current);
    setEditing(false);
    setError(null);
  };

  const handleSave = async () => {
    setSaving(true);
    setError(null);
    try {
      await window.electronAPI.savePersonalInfo(info);
      setSaved(true);
      setTimeout(() => setSaved(false), 2000);
    } catch (err) {
      setError('保存失败，请重试');
    } finally {
      setSaving(false);
      setEditing(false);
    }
  };

  const handlePhotoSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const MAX = 150;
        let { width, height } = img;
        if (width > MAX || height > MAX) {
          const ratio = Math.min(MAX / width, MAX / height);
          width = Math.round(width * ratio);
          height = Math.round(height * ratio);
        }
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (ctx) {
          ctx.drawImage(img, 0, 0, width, height);
        }
        update('photoDataUrl', canvas.toDataURL('image/jpeg', 0.85));
      };
      img.src = reader.result as string;
    };
    reader.readAsDataURL(file);
  };

  const handleRemovePhoto = () => {
    update('photoDataUrl', '');
    if (fileRef.current) fileRef.current.value = '';
  };

  const customFields = info.customFields ?? [];

  const handleAddCustomField = () => {
    if (customFields.length >= MAX_CUSTOM_FIELDS) return;
    onChange({ ...info, customFields: [...customFields, { label: '', value: '' }] });
    setSaved(false);
  };

  const handleRemoveCustomField = (index: number) => {
    const next = customFields.filter((_, i) => i !== index);
    onChange({ ...info, customFields: next });
    setSaved(false);
  };

  const handleCustomFieldChange = (index: number, field: keyof CustomField, val: string) => {
    const next = customFields.map((cf, i) =>
      i === index ? { ...cf, [field]: val } : cf
    );
    onChange({ ...info, customFields: next });
    setSaved(false);
  };

  return (
    <div className="bg-white border border-gray-200 rounded-lg p-3 mb-3 shadow-sm">
      <h3 className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-2">个人信息</h3>
      <div className="space-y-2">
        <div className="flex gap-2">
          <div className="flex-1 space-y-2">
            <input
              className="w-full text-sm border border-gray-300 rounded px-2 py-1 focus:outline-none focus:border-blue-500 disabled:bg-gray-50 disabled:text-gray-500"
              placeholder="姓名"
              value={info.name}
              disabled={!editing}
              onChange={(e) => update('name', e.target.value)}
            />
            <input
              className="w-full text-sm border border-gray-300 rounded px-2 py-1 focus:outline-none focus:border-blue-500 disabled:bg-gray-50 disabled:text-gray-500"
              placeholder="手机号码"
              value={info.phone}
              disabled={!editing}
              onChange={(e) => update('phone', e.target.value)}
            />
            <input
              className="w-full text-sm border border-gray-300 rounded px-2 py-1 focus:outline-none focus:border-blue-500 disabled:bg-gray-50 disabled:text-gray-500"
              placeholder="电子邮箱"
              value={info.email}
              disabled={!editing}
              onChange={(e) => update('email', e.target.value)}
            />
            <input
              className="w-full text-sm border border-gray-300 rounded px-2 py-1 focus:outline-none focus:border-blue-500 disabled:bg-gray-50 disabled:text-gray-500"
              placeholder="地址（如：北京市朝阳区）"
              value={info.address}
              disabled={!editing}
              onChange={(e) => update('address', e.target.value)}
            />

            {customFields.map((cf, i) => (
              <div key={i} className="flex gap-1.5">
                <input
                  className="flex-[2] text-sm border border-gray-300 rounded px-2 py-1 focus:outline-none focus:border-blue-500 disabled:bg-gray-50 disabled:text-gray-500"
                  placeholder="字段名（如：GitHub）"
                  value={cf.label}
                  disabled={!editing}
                  onChange={(e) => handleCustomFieldChange(i, 'label', e.target.value)}
                />
                <input
                  className="flex-[3] text-sm border border-gray-300 rounded px-2 py-1 focus:outline-none focus:border-blue-500 disabled:bg-gray-50 disabled:text-gray-500"
                  placeholder="内容（如：github.com/xxx）"
                  value={cf.value}
                  disabled={!editing}
                  onChange={(e) => handleCustomFieldChange(i, 'value', e.target.value)}
                />
                {editing && (
                  <button
                    onClick={() => handleRemoveCustomField(i)}
                    className="text-xs text-red-400 hover:text-red-600 px-1 shrink-0"
                    title="移除此字段"
                  >
                    ✕
                  </button>
                )}
              </div>
            ))}

            {editing && customFields.length < MAX_CUSTOM_FIELDS && (
              <button
                onClick={handleAddCustomField}
                className="w-full text-xs text-blue-500 hover:text-blue-700 py-1 border border-dashed border-blue-300 rounded hover:bg-blue-50 transition-colors"
              >
                + 添加字段（{customFields.length}/{MAX_CUSTOM_FIELDS}）
              </button>
            )}
          </div>
          <div className="shrink-0 flex flex-col items-center gap-1">
            <div
              className={`w-16 h-20 bg-gray-100 border border-gray-300 rounded flex items-center justify-center overflow-hidden ${editing ? 'cursor-pointer hover:border-blue-400' : 'cursor-default'} transition-colors`}
              onClick={() => editing && fileRef.current?.click()}
              title={editing ? '点击上传照片' : ''}
            >
              {info.photoDataUrl ? (
                <img src={info.photoDataUrl} alt="照片" className="w-full h-full object-cover" />
              ) : (
                <span className="text-gray-400 text-xs text-center leading-tight">上传<br/>照片</span>
              )}
            </div>
            {editing && (info.photoDataUrl ? (
              <button onClick={handleRemovePhoto} className="text-xs text-red-400 hover:text-red-600">移除</button>
            ) : (
              <button onClick={() => fileRef.current?.click()} className="text-xs text-blue-500 hover:text-blue-700">选择</button>
            ))}
            <input ref={fileRef} type="file" accept="image/*" className="hidden" onChange={handlePhotoSelect} />
          </div>
        </div>
        {error && (
          <div className="text-xs text-red-500 bg-red-50 border border-red-200 rounded px-2 py-1">
            {error}
          </div>
        )}
        <div className="flex items-center justify-between mt-3 pt-2 border-t border-gray-100">
          <span className="text-xs text-gray-400">
            {saved ? '✓ 已保存' : ''}
          </span>
          {editing ? (
            <div className="flex gap-2">
              <button
                onClick={handleCancel}
                className="text-xs px-3 py-1 bg-gray-200 text-gray-700 rounded hover:bg-gray-300 transition-colors"
              >
                取消
              </button>
              <button
                onClick={handleSave}
                disabled={saving}
                className="text-xs px-3 py-1 bg-blue-600 text-white rounded hover:bg-blue-700 disabled:opacity-50 transition-colors"
              >
                {saving ? '保存中...' : '保存'}
              </button>
            </div>
          ) : (
            <button
              onClick={handleEdit}
              className="text-xs px-3 py-1 bg-blue-600 text-white rounded hover:bg-blue-700 transition-colors"
            >
              编辑
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

export default function Sidebar({
  materials,
  personalInfo,
  customCategories,
  categoryLabels,
  categoryOrder,
  isCustomCategory,
  canvasItems,
  onPersonalInfoChange,
  onAddCustomCategory,
  onRenameCustomCategory,
  onDeleteCustomCategory,
  onSave,
  onDelete,
  onAddToCanvas,
  onOpenBin,
}: SidebarProps) {
  const [editingId, setEditingId] = useState<string | null>(null);
  const [addingCategory, setAddingCategory] = useState<MaterialCategory | null>(null);
  const [newCustomName, setNewCustomName] = useState('');
  const [showNewCustom, setShowNewCustom] = useState(false);
  const [renamingId, setRenamingId] = useState<string | null>(null);
  const [renameValue, setRenameValue] = useState('');
  const [syncMsg, setSyncMsg] = useState<string | null>(null);
  const syncMsgTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [collapsed, setCollapsed] = useState<Set<string>>(new Set());
  const editorRef = useRef<MaterialEditorHandle | null>(null);

  const grouped = categoryOrder.reduce((acc, cat) => {
    acc[cat] = materials.filter((m) => m.category === cat);
    return acc;
  }, {} as Record<MaterialCategory, Material[]>);

  const saveCurrentEditor = () => {
    if (!editorRef.current) return;
    const fields = editorRef.current.getFields();
    if (editingId) {
      const mat = materials.find((m) => m.id === editingId);
      if (mat) {
        onSave({ ...fields, id: editingId, category: mat.category });
      }
    } else if (addingCategory) {
      if (fields.title || fields.description || fields.details.some((d) => d)) {
        const now = Date.now();
        const rnd = Math.random().toString(36).slice(2, 7);
        onSave({ ...fields, id: `${addingCategory}_${now}_${rnd}`, category: addingCategory });
      }
    }
  };

  const handleAdd = (category: MaterialCategory) => {
    if (addingCategory === category) return;
    saveCurrentEditor();
    setAddingCategory(category);
    setEditingId(null);
  };

  const handleEdit = (material: Material) => {
    if (editingId === material.id) return;
    saveCurrentEditor();
    setEditingId(material.id);
    setAddingCategory(null);
  };

  const handleSave = (material: Material) => {
    onSave(material);
    setEditingId(null);
    setAddingCategory(null);
  };

  const handleCancel = () => {
    setEditingId(null);
    setAddingCategory(null);
  };

  const handleAddCustom = () => {
    if (newCustomName.trim()) {
      onAddCustomCategory(newCustomName.trim());
      setNewCustomName('');
      setShowNewCustom(false);
    }
  };

  const handleStartRename = (id: string, currentName: string) => {
    setRenamingId(id);
    setRenameValue(currentName);
  };

  const handleFinishRename = (id: string) => {
    if (renameValue.trim()) {
      onRenameCustomCategory(id, renameValue.trim());
    }
    setRenamingId(null);
    setRenameValue('');
  };

  return (
    <aside className="w-full bg-panel-left flex flex-col h-full">
      <div className="p-3 border-b border-gray-200">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-bold text-gray-700">素材库</h2>
          <button
            onClick={onOpenBin}
            className="text-xs text-gray-400 hover:text-gray-600 px-2 py-0.5 border border-gray-300 rounded hover:bg-gray-100 transition-colors"
            title="回收站"
          >
            回收站
          </button>
        </div>
        <p className="text-xs text-gray-400 mt-0.5">编辑个人信息，拖拽素材到画布</p>
      </div>

      <div className="flex-1 overflow-y-auto overflow-x-hidden p-2 space-y-4">
        <PersonalInfoEditor info={personalInfo} onChange={onPersonalInfoChange} />

        {categoryOrder.map((cat) => {
          const isBuiltIn = !isCustomCategory(cat);
          const isCustom = isCustomCategory(cat);
          const catLabel = categoryLabels[cat] || cat;
          const isRenaming = renamingId === cat;

          return (
            <div key={cat}>
              <div className="flex items-center justify-between px-1 mb-2">
                {isRenaming ? (
                  <div className="flex items-center gap-1 flex-1">
                    <input
                      className="flex-1 text-xs font-semibold border border-blue-300 rounded px-1.5 py-0.5 focus:outline-none"
                      value={renameValue}
                      onChange={(e) => setRenameValue(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') handleFinishRename(cat);
                        if (e.key === 'Escape') setRenamingId(null);
                      }}
                      onBlur={() => handleFinishRename(cat)}
                      autoFocus
                    />
                  </div>
                ) : (
                  <>
                    <div className="flex items-center gap-1">
                      <button
                        onClick={() => {
                          if (!collapsed.has(cat)) {
                            saveCurrentEditor();
                          }
                          setCollapsed((prev) => {
                            const next = new Set(prev);
                            if (next.has(cat)) next.delete(cat); else next.add(cat);
                            return next;
                          });
                        }}
                        className="text-xs text-gray-400 hover:text-gray-600 w-4 flex-shrink-0 text-left leading-none"
                        title={collapsed.has(cat) ? '展开' : '折叠'}
                      >
                        {collapsed.has(cat) ? '▶' : '▼'}
                      </button>
                      <h3 className="text-xs font-semibold text-gray-500 uppercase tracking-wider">
                        {catLabel}
                      </h3>
                    </div>
                    <div className="flex items-center gap-1">
                      {isCustom && (
                        <>
                          <button
                            onClick={() => handleStartRename(cat, catLabel)}
                            className="text-xs text-gray-400 hover:text-blue-500"
                            title="重命名"
                          >
                            ✎
                          </button>
                          <button
                            onClick={() => {
                              if (confirm(`确定删除"${catLabel}"分类及其所有素材？`)) {
                                onDeleteCustomCategory(cat);
                              }
                            }}
                            className="text-xs text-gray-400 hover:text-red-500"
                            title="删除分类"
                          >
                            ✕
                          </button>
                        </>
                      )}
                      <button
                        onClick={() => handleAdd(cat)}
                        className="text-xs text-blue-500 hover:text-blue-700 font-medium"
                      >
                        + 新增
                      </button>
                    </div>
                  </>
                )}
              </div>

              {!collapsed.has(cat) && (
                <>
                  {addingCategory === cat && (
                    <div className="bg-white border border-blue-300 rounded-lg p-3 mb-2 shadow-md">
                      <MaterialEditor
                        ref={editorRef}
                        fields={createEmptyMaterial(cat)}
                        category={cat}
                        isCustom={isCustom}
                        onSave={(fields) => {
                          const now = Date.now();
                          const rnd = Math.random().toString(36).slice(2, 7);
                          handleSave({ ...fields, id: `${cat}_${now}_${rnd}`, category: cat });
                        }}
                        onCancel={handleCancel}
                      />
                    </div>
                  )}

                  <div className="space-y-2">
                    {grouped[cat]?.map((material) =>
                      editingId === material.id ? (
                        <div className="bg-white border border-blue-300 rounded-lg p-3 mb-2 shadow-md">
                          <MaterialEditor
                            ref={editorRef}
                            key={material.id}
                            fields={material}
                            category={material.category}
                            isCustom={isCustom}
                            onSave={(fields) => handleSave({ ...fields, id: material.id, category: material.category })}
                            onCancel={handleCancel}
                            onSyncToResumes={(fields) => {
                              window.electronAPI.syncMaterialToResumes(material.id, {
                                title: fields.title,
                                subtitle: fields.subtitle,
                                date: fields.date,
                                description: fields.description,
                                details: fields.details,
                              }).then((result) => {
                                if (syncMsgTimer.current) clearTimeout(syncMsgTimer.current);
                                setSyncMsg(`已同步到 ${result.updated} 份简历`);
                                syncMsgTimer.current = setTimeout(() => setSyncMsg(null), 3000);
                              }).catch(() => {
                                if (syncMsgTimer.current) clearTimeout(syncMsgTimer.current);
                                setSyncMsg('同步失败，请重试');
                                syncMsgTimer.current = setTimeout(() => setSyncMsg(null), 3000);
                              });
                            }}
                          />
                          {syncMsg && (
                            <p className="text-xs text-green-600 mt-2">{syncMsg}</p>
                          )}
                        </div>
                      ) : (
                        <DraggableMaterial
                          key={material.id}
                          material={material}
                          categoryLabel={catLabel}
                          onEdit={() => handleEdit(material)}
                          onDelete={() => onDelete(material)}
                          onAddToCanvas={() => onAddToCanvas(material)}
                          isOnCanvas={canvasItems.some((ci) => ci.materialId === material.id)}
                        />
                      )
                    )}
                    {(!grouped[cat] || grouped[cat].length === 0) && addingCategory !== cat && (
                      <p className="text-xs text-gray-400 px-1 py-2 italic">暂无素材，点击"新增"创建</p>
                    )}
                  </div>
                </>
              )}
            </div>
          );
        })}

        {/* Add custom category */}
        <div className="border-t border-gray-200 pt-3">
          {showNewCustom ? (
            <div className="flex items-center gap-1 px-1">
              <input
                className="flex-1 text-xs border border-blue-300 rounded px-2 py-1 focus:outline-none"
                placeholder="输入分类名称..."
                value={newCustomName}
                onChange={(e) => setNewCustomName(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') handleAddCustom();
                  if (e.key === 'Escape') { setShowNewCustom(false); setNewCustomName(''); }
                }}
                autoFocus
              />
              <button onClick={handleAddCustom} className="text-xs px-2 py-1 bg-blue-600 text-white rounded hover:bg-blue-700">
                确定
              </button>
              <button onClick={() => { setShowNewCustom(false); setNewCustomName(''); }} className="text-xs px-2 py-1 text-gray-500 hover:text-gray-700">
                取消
              </button>
            </div>
          ) : (
            <button
              onClick={() => setShowNewCustom(true)}
              className="w-full text-xs text-blue-500 hover:text-blue-700 py-1.5 border border-dashed border-blue-300 rounded hover:bg-blue-50 transition-colors"
            >
              + 添加自定义模块
            </button>
          )}
        </div>

        {/* Bottom spacer — 30% of viewport height for comfortable scrolling */}
        <div className="h-[30vh]" />
      </div>
    </aside>
  );
}
