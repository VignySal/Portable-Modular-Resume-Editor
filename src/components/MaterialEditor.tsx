import React, { useState, useRef, useEffect, useLayoutEffect, useCallback, forwardRef, useImperativeHandle } from 'react';

export interface EditableFields {
  title: string;
  subtitle: string;
  date: string;
  description: string;
  details: string[];
}

export interface MaterialEditorHandle {
  getFields: () => EditableFields;
}

interface MaterialEditorProps {
  fields: EditableFields;
  category: string;
  isCustom: boolean;
  onSave: (fields: EditableFields) => void;
  onCancel: () => void;
  onSyncToResumes?: (fields: EditableFields) => void;
}

function getPlaceholders(category: string): { title: string; subtitle: string; description: string } {
  switch (category) {
    case 'education':
      return { title: '学校', subtitle: '职位（如有）', description: '简要描述' };
    case 'experience':
      return { title: '公司名称', subtitle: '岗位', description: '简要描述' };
    case 'project':
      return { title: '项目名称', subtitle: '副标题', description: '简要描述' };
    case 'research':
      return { title: '研究方向/课题', subtitle: '导师/机构', description: '简要描述' };
    case 'reward':
      return { title: '奖项名称', subtitle: '', description: '详细描述' };
    case 'skill':
      return { title: '技能名称', subtitle: '副标题', description: '简要描述' };
    default:
      return { title: '标题（如：获奖情况、证书资质）', subtitle: '副标题', description: '简要描述' };
  }
}

function isRewardCategory(category: string): boolean {
  return category === 'reward';
}

interface ActiveField {
  field: keyof EditableFields;
  detailIndex?: number;
}

function applyFormat(
  value: string,
  selectionStart: number | null,
  selectionEnd: number | null,
  prefix: string,
  suffix: string,
  placeholder: string,
): { newValue: string; cursorStart: number; cursorEnd: number } {
  const start = selectionStart ?? 0;
  const end = selectionEnd ?? 0;

  if (start === end) {
    const newValue = value.slice(0, start) + prefix + placeholder + suffix + value.slice(end);
    return {
      newValue,
      cursorStart: start + prefix.length,
      cursorEnd: start + prefix.length + placeholder.length,
    };
  }
  const selected = value.slice(start, end);
  const newValue = value.slice(0, start) + prefix + selected + suffix + value.slice(end);
  return {
    newValue,
    cursorStart: start,
    cursorEnd: end + prefix.length + suffix.length,
  };
}

function LinkDialog({
  defaultText,
  onConfirm,
  onCancel,
}: {
  defaultText: string;
  onConfirm: (url: string, text: string, newWindow: boolean) => void;
  onCancel: () => void;
}) {
  const [url, setUrl] = useState('https://');
  const [text, setText] = useState(defaultText);
  const [newWindow, setNewWindow] = useState(true);
  const urlRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    urlRef.current?.focus();
  }, []);

  const handleConfirm = () => {
    const trimmedUrl = url.trim();
    if (!trimmedUrl || trimmedUrl === 'https://') return;
    onConfirm(trimmedUrl, text.trim() || trimmedUrl, newWindow);
  };

  return (
    <div className="absolute top-full left-0 mt-1 bg-white border border-gray-300 rounded-lg shadow-lg z-50 p-3 w-72"
         onMouseDown={(e) => e.stopPropagation()}>
      <div className="space-y-2">
        <div>
          <label className="text-xs text-gray-500">地址 (URL)</label>
          <input
            ref={urlRef}
            className="w-full text-sm border border-gray-300 rounded px-2 py-1 focus:outline-none focus:border-blue-500 mt-0.5"
            placeholder="https://example.com"
            value={url}
            onChange={(e) => setUrl(e.target.value)}
            onKeyDown={(e) => { if (e.key === 'Enter') handleConfirm(); if (e.key === 'Escape') onCancel(); }}
          />
        </div>
        <div>
          <label className="text-xs text-gray-500">显示文字</label>
          <input
            className="w-full text-sm border border-gray-300 rounded px-2 py-1 focus:outline-none focus:border-blue-500 mt-0.5"
            placeholder="链接文字"
            value={text}
            onChange={(e) => setText(e.target.value)}
            onKeyDown={(e) => { if (e.key === 'Enter') handleConfirm(); if (e.key === 'Escape') onCancel(); }}
          />
        </div>
        <div>
          <label className="text-xs text-gray-500">链接打开位置</label>
          <div className="flex gap-3 mt-1">
            <label className="flex items-center gap-1 text-xs text-gray-700 cursor-pointer">
              <input
                type="radio"
                name="linkTarget"
                checked={!newWindow}
                onChange={() => setNewWindow(false)}
              />
              当前窗口
            </label>
            <label className="flex items-center gap-1 text-xs text-gray-700 cursor-pointer">
              <input
                type="radio"
                name="linkTarget"
                checked={newWindow}
                onChange={() => setNewWindow(true)}
              />
              在新窗口打开
            </label>
          </div>
        </div>
      </div>
      <div className="flex gap-2 mt-3 justify-end">
        <button
          onClick={onCancel}
          className="text-xs px-2.5 py-1 bg-gray-200 text-gray-700 rounded hover:bg-gray-300 transition-colors"
        >
          取消
        </button>
        <button
          onClick={handleConfirm}
          className="text-xs px-3 py-1 bg-blue-600 text-white rounded hover:bg-blue-700 transition-colors"
        >
          确定
        </button>
      </div>
    </div>
  );
}

function FormatToolbar({
  onFormat,
  onFormatLink,
  selectedText,
}: {
  onFormat: (prefix: string, suffix: string, placeholder: string) => void;
  onFormatLink: (url: string, text: string, newWindow: boolean) => void;
  selectedText: string;
}) {
  const [showLinkDialog, setShowLinkDialog] = useState(false);

  const handleBold = useCallback(() => onFormat('**', '**', '粗体文字'), [onFormat]);
  const handleItalic = useCallback(() => onFormat('*', '*', '斜体文字'), [onFormat]);

  return (
    <div className="flex items-center gap-0.5 pb-2 mb-1 border-b border-gray-200 relative">
      <span className="text-xs text-gray-400 mr-1">格式:</span>
      <button
        onClick={handleBold}
        title="粗体"
        className="w-7 h-6 flex items-center justify-center text-xs font-bold text-gray-600 border border-gray-300 rounded hover:bg-gray-100 active:bg-gray-200 transition-colors"
      >
        B
      </button>
      <button
        onClick={handleItalic}
        title="斜体"
        className="w-7 h-6 flex items-center justify-center text-xs italic font-serif text-gray-600 border border-gray-300 rounded hover:bg-gray-100 active:bg-gray-200 transition-colors"
      >
        I
      </button>
      <button
        onClick={() => setShowLinkDialog(!showLinkDialog)}
        title="插入超链接"
        className={`w-7 h-6 flex items-center justify-center text-xs border rounded transition-colors ${
          showLinkDialog ? 'bg-blue-100 text-blue-700 border-blue-300' : 'text-gray-600 border-gray-300 hover:bg-gray-100 active:bg-gray-200'
        }`}
      >
        🔗
      </button>

      {showLinkDialog && (
        <LinkDialog
          defaultText={selectedText}
          onConfirm={(url, text, newWindow) => {
            onFormatLink(url, text, newWindow);
            setShowLinkDialog(false);
          }}
          onCancel={() => setShowLinkDialog(false)}
        />
      )}
    </div>
  );
}

function parseEduSubtitle(subtitle: string): { college: string; major: string; degree: string } {
  const parts = subtitle.split(' | ');
  if (parts.length >= 3) {
    return { college: parts[0], major: parts[1], degree: parts.slice(2).join(' | ') };
  }
  if (parts.length === 2) {
    return { college: '', major: parts[0], degree: parts[1] };
  }
  return { college: '', major: subtitle, degree: '' };
}

function buildEduSubtitle(college: string, major: string, degree: string): string {
  const parts = [college, major, degree].filter(Boolean);
  return parts.join(' | ');
}

function parseExpSubtitle(subtitle: string): { position: string; department: string } {
  const parts = subtitle.split(' | ');
  if (parts.length >= 2) {
    return { position: parts[0], department: parts.slice(1).join(' | ') };
  }
  return { position: subtitle, department: '' };
}

function buildExpSubtitle(position: string, department: string): string {
  const parts = [position, department].filter(Boolean);
  return parts.join(' | ');
}

function ResizableTextarea({
  className = '',
  rows = 4,
  ...props
}: React.TextareaHTMLAttributes<HTMLTextAreaElement>) {
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const startYRef = useRef(0);
  const startHeightRef = useRef(0);

  const onGripMouseDown = useCallback((e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    startYRef.current = e.clientY;
    startHeightRef.current = textareaRef.current?.offsetHeight ?? 0;
    document.body.style.cursor = 'ns-resize';
    document.body.style.userSelect = 'none';

    const onMouseMove = (ev: MouseEvent) => {
      const dy = ev.clientY - startYRef.current;
      if (textareaRef.current) {
        textareaRef.current.style.height = `${Math.max(60, startHeightRef.current + dy)}px`;
      }
    };

    const onMouseUp = () => {
      document.body.style.cursor = '';
      document.body.style.userSelect = '';
      document.removeEventListener('mousemove', onMouseMove);
      document.removeEventListener('mouseup', onMouseUp);
    };

    document.addEventListener('mousemove', onMouseMove);
    document.addEventListener('mouseup', onMouseUp);
  }, []);

  return (
    <div className="relative">
      <textarea
        {...props}
        ref={textareaRef}
        rows={rows}
        className={`${className} resize-none pr-6`}
      />
      <div
        className="absolute bottom-0.5 right-0.5 flex flex-col items-center justify-center gap-px w-5 h-5 cursor-ns-resize text-gray-400 hover:text-gray-600 select-none rounded-br"
        onMouseDown={onGripMouseDown}
        title="向下拖拽调整高度"
      >
        <span className="block w-2.5 h-px bg-current rounded-full" />
        <span className="block w-1.5 h-px bg-current rounded-full" />
      </div>
    </div>
  );
}

const MaterialEditor = forwardRef<MaterialEditorHandle, MaterialEditorProps>(
  function MaterialEditor({ fields, category, isCustom, onSave, onCancel, onSyncToResumes }, ref) {
  const [form, setForm] = useState<EditableFields>({ ...fields });

  useImperativeHandle(ref, () => ({
    getFields: () => form,
  }), [form]);

  const ph = getPlaceholders(category);
  const detailRefs = useRef<(HTMLInputElement | null)[]>([]);
  const [syncing, setSyncing] = useState(false);
  const activeFieldRef = useRef<ActiveField | null>(null);
  const selectionRef = useRef<{ start: number | null; end: number | null }>({ start: null, end: null });
  const pendingCursorRef = useRef<{ start: number; end: number } | null>(null);
  const isEducation = category === 'education';
  const isExperience = category === 'experience';

  const { college: eduCollege, major: eduMajor, degree: eduDegree } = isEducation ? parseEduSubtitle(form.subtitle) : { college: '', major: '', degree: '' };
  const { position: expPosition, department: expDepartment } = isExperience ? parseExpSubtitle(form.subtitle) : { position: '', department: '' };

  const handleCollegeChange = (value: string) => {
    update('subtitle', buildEduSubtitle(value, eduMajor, eduDegree));
  };

  const handleMajorChange = (value: string) => {
    update('subtitle', buildEduSubtitle(eduCollege, value, eduDegree));
  };

  const handleDegreeChange = (value: string) => {
    update('subtitle', buildEduSubtitle(eduCollege, eduMajor, value));
  };

  const handlePositionChange = (value: string) => {
    update('subtitle', buildExpSubtitle(value, expDepartment));
  };

  const handleDepartmentChange = (value: string) => {
    update('subtitle', buildExpSubtitle(expPosition, value));
  };

  useEffect(() => {
    detailRefs.current = detailRefs.current.slice(0, form.details.length);
  }, [form.details.length]);

  // Restore cursor position after a format-triggered re-render
  useLayoutEffect(() => {
    const pending = pendingCursorRef.current;
    if (!pending) return;
    pendingCursorRef.current = null;
    const af = activeFieldRef.current;
    if (!af) return;
    let el: HTMLInputElement | HTMLTextAreaElement | null = null;
    if (af.field === 'details' && af.detailIndex !== undefined) {
      el = detailRefs.current[af.detailIndex] ?? null;
    } else {
      el = document.querySelector(`[data-field="${af.field}"]`) as HTMLInputElement | HTMLTextAreaElement | null;
    }
    if (el) {
      el.focus();
      el.selectionStart = pending.start;
      el.selectionEnd = pending.end;
    }
  });

  const selectedTextRef = useRef('');

  const handleFocus = useCallback((field: keyof EditableFields, detailIndex?: number) => {
    activeFieldRef.current = { field, detailIndex };
    selectionRef.current = { start: null, end: null };
    selectedTextRef.current = '';
  }, []);

  const handleSelect = useCallback((ev: React.SyntheticEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const el = ev.target as HTMLInputElement | HTMLTextAreaElement;
    selectionRef.current = { start: el.selectionStart, end: el.selectionEnd };
    const start = el.selectionStart ?? 0;
    const end = el.selectionEnd ?? 0;
    if (start !== end) {
      selectedTextRef.current = el.value.slice(start, end);
    }
  }, []);

  const handleFormat = useCallback((prefix: string, suffix: string, placeholder: string) => {
    const af = activeFieldRef.current;
    if (!af) return;

    const { field, detailIndex } = af;
    const currentValue = detailIndex !== undefined
      ? form.details[detailIndex]
      : (form[field] as string);

    const sel = selectionRef.current;
    const start = sel.start ?? (typeof currentValue === 'string' ? currentValue.length : 0);
    const end = sel.end ?? start;

    const result = applyFormat(currentValue, start, end, prefix, suffix, placeholder);

    if (detailIndex !== undefined) {
      const next = [...form.details];
      next[detailIndex] = result.newValue;
      setForm((prev) => ({ ...prev, details: next }));
    } else {
      setForm((prev) => ({ ...prev, [field]: result.newValue }));
    }

    pendingCursorRef.current = { start: result.cursorStart, end: result.cursorEnd };
  }, [form]);

  const handleFormatLink = useCallback((url: string, text: string, newWindow: boolean) => {
    const af = activeFieldRef.current;
    if (!af) return;

    const { field, detailIndex } = af;
    const currentValue = detailIndex !== undefined
      ? form.details[detailIndex]
      : (form[field] as string);

    const sel = selectionRef.current;
    const start = sel.start ?? (typeof currentValue === 'string' ? currentValue.length : 0);
    const end = sel.end ?? start;

    const suffix = newWindow ? `](${url})` : `](${url} "!")`;
    const prefix = '[';
    const result = applyFormat(currentValue, start, end, prefix, suffix, text);

    if (detailIndex !== undefined) {
      const next = [...form.details];
      next[detailIndex] = result.newValue;
      setForm((prev) => ({ ...prev, details: next }));
    } else {
      setForm((prev) => ({ ...prev, [field]: result.newValue }));
    }

    pendingCursorRef.current = { start: result.cursorStart, end: result.cursorEnd };
  }, [form]);

  const update = (field: keyof EditableFields, value: string | string[]) => {
    setForm((prev) => ({ ...prev, [field]: value }));
  };

  const handleDetailChange = (index: number, value: string) => {
    const next = [...form.details];
    next[index] = value;
    update('details', next);
  };

  const addDetail = (afterIndex?: number) => {
    const idx = afterIndex !== undefined ? afterIndex : form.details.length - 1;
    const next = [...form.details];
    next.splice(idx + 1, 0, '');
    update('details', next);
    setTimeout(() => {
      detailRefs.current[idx + 1]?.focus();
    }, 0);
  };

  const removeDetail = (index: number) => {
    const next = form.details.filter((_, i) => i !== index);
    update('details', next.length === 0 ? [''] : next);
  };

  const handleDetailKeyDown = (index: number, e: React.KeyboardEvent) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      addDetail(index);
    }
  };

  const handleSync = async () => {
    if (!onSyncToResumes) return;
    setSyncing(true);
    try {
      onSyncToResumes(form);
    } finally {
      setSyncing(false);
    }
  };

  // --- Education: single-column layout, major + degree in one row ---
  if (isEducation) {
    return (
      <div>
        <FormatToolbar onFormat={handleFormat} onFormatLink={handleFormatLink} selectedText={selectedTextRef.current} />
        <div className="space-y-2 mt-2">
          <div className="flex gap-2">
            <input
              data-field="title"
              className="flex-1 text-sm border border-gray-300 rounded px-2 py-1 focus:outline-none focus:border-blue-500"
              placeholder="学校"
              value={form.title}
              onChange={(e) => update('title', e.target.value)}
              onFocus={() => handleFocus('title')}
              onSelect={handleSelect}
            />
            <input
              className="flex-1 text-sm border border-gray-300 rounded px-2 py-1 focus:outline-none focus:border-blue-500"
              placeholder="学院"
              value={eduCollege}
              onChange={(e) => handleCollegeChange(e.target.value)}
              onFocus={() => handleFocus('subtitle')}
              onSelect={handleSelect}
            />
          </div>
          <div className="flex gap-2">
            <input
              className="flex-1 text-sm border border-gray-300 rounded px-2 py-1 focus:outline-none focus:border-blue-500"
              placeholder="专业"
              value={eduMajor}
              onChange={(e) => handleMajorChange(e.target.value)}
              onFocus={() => handleFocus('subtitle')}
              onSelect={handleSelect}
            />
            <input
              className="flex-1 text-sm border border-gray-300 rounded px-2 py-1 focus:outline-none focus:border-blue-500"
              placeholder="学历（如：本科、硕士）"
              value={eduDegree}
              onChange={(e) => handleDegreeChange(e.target.value)}
              onFocus={() => handleFocus('subtitle')}
              onSelect={handleSelect}
            />
          </div>
          <input
            data-field="date"
            className="w-full text-sm border border-gray-300 rounded px-2 py-1 focus:outline-none focus:border-blue-500"
            placeholder="日期（如：2020.09 - 2024.06）"
            value={form.date}
            onChange={(e) => update('date', e.target.value)}
            onFocus={() => handleFocus('date')}
            onSelect={handleSelect}
          />
          <ResizableTextarea
            data-field="description"
            className="w-full text-sm border border-gray-300 rounded px-2 py-1 focus:outline-none focus:border-blue-500"
            placeholder="简要描述"
            value={form.description}
            onChange={(e) => update('description', e.target.value)}
            onFocus={() => handleFocus('description')}
            onSelect={handleSelect}
          />
          <div>
            <label className="text-xs text-gray-500 font-medium">要点列表</label>
            {form.details.map((d, i) => (
              <div key={i} className="flex gap-1 mt-1">
                <input
                  ref={(el) => { detailRefs.current[i] = el; }}
                  className="flex-1 text-sm border border-gray-300 rounded px-2 py-1 focus:outline-none focus:border-blue-500"
                  placeholder={`要点 ${i + 1}`}
                  value={d}
                  onChange={(e) => handleDetailChange(i, e.target.value)}
                  onKeyDown={(e) => handleDetailKeyDown(i, e)}
                  onFocus={() => handleFocus('details', i)}
                  onSelect={handleSelect}
                />
                <button
                  onClick={() => removeDetail(i)}
                  className="text-xs text-red-400 hover:text-red-600 px-1"
                >
                  ✕
                </button>
              </div>
            ))}
            <button onClick={() => addDetail()} className="text-xs text-blue-500 hover:text-blue-700 mt-1">
              + 添加要点
            </button>
          </div>
        </div>
        <div className="flex gap-2 mt-3">
          <button
            onClick={() => onSave(form)}
            className="text-xs px-3 py-1 bg-blue-600 text-white rounded hover:bg-blue-700 transition-colors"
          >
            保存
          </button>
          {onSyncToResumes && (
            <button
              onClick={handleSync}
              disabled={syncing}
              className="text-xs px-3 py-1 bg-amber-500 text-white rounded hover:bg-amber-600 transition-colors disabled:opacity-50"
            >
              {syncing ? '同步中...' : '同步到简历库'}
            </button>
          )}
          <button
            onClick={onCancel}
            className="text-xs px-3 py-1 bg-gray-200 text-gray-700 rounded hover:bg-gray-300 transition-colors"
          >
            取消
          </button>
        </div>
      </div>
    );
  }

  // --- Experience: two-column layout, position + department in one row ---
  if (isExperience) {
    return (
      <div>
        <FormatToolbar onFormat={handleFormat} onFormatLink={handleFormatLink} selectedText={selectedTextRef.current} />
        <div className="space-y-2 mt-2">
          <input
            data-field="title"
            className="w-full text-sm border border-gray-300 rounded px-2 py-1 focus:outline-none focus:border-blue-500"
            placeholder="公司名称"
            value={form.title}
            onChange={(e) => update('title', e.target.value)}
            onFocus={() => handleFocus('title')}
            onSelect={handleSelect}
          />
          <div className="flex gap-2">
            <input
              className="flex-1 text-sm border border-gray-300 rounded px-2 py-1 focus:outline-none focus:border-blue-500"
              placeholder="岗位"
              value={expPosition}
              onChange={(e) => handlePositionChange(e.target.value)}
              onFocus={() => handleFocus('subtitle')}
              onSelect={handleSelect}
            />
            <input
              className="flex-1 text-sm border border-gray-300 rounded px-2 py-1 focus:outline-none focus:border-blue-500"
              placeholder="部门"
              value={expDepartment}
              onChange={(e) => handleDepartmentChange(e.target.value)}
              onFocus={() => handleFocus('subtitle')}
              onSelect={handleSelect}
            />
          </div>
          <input
            data-field="date"
            className="w-full text-sm border border-gray-300 rounded px-2 py-1 focus:outline-none focus:border-blue-500"
            placeholder="日期（如：2020.06 - 2023.08）"
            value={form.date}
            onChange={(e) => update('date', e.target.value)}
            onFocus={() => handleFocus('date')}
            onSelect={handleSelect}
          />
          <ResizableTextarea
            data-field="description"
            className="w-full text-sm border border-gray-300 rounded px-2 py-1 focus:outline-none focus:border-blue-500"
            placeholder="简要描述"
            value={form.description}
            onChange={(e) => update('description', e.target.value)}
            onFocus={() => handleFocus('description')}
            onSelect={handleSelect}
          />
          <div>
            <label className="text-xs text-gray-500 font-medium">要点列表</label>
            {form.details.map((d, i) => (
              <div key={i} className="flex gap-1 mt-1">
                <input
                  ref={(el) => { detailRefs.current[i] = el; }}
                  className="flex-1 text-sm border border-gray-300 rounded px-2 py-1 focus:outline-none focus:border-blue-500"
                  placeholder={`要点 ${i + 1}`}
                  value={d}
                  onChange={(e) => handleDetailChange(i, e.target.value)}
                  onKeyDown={(e) => handleDetailKeyDown(i, e)}
                  onFocus={() => handleFocus('details', i)}
                  onSelect={handleSelect}
                />
                <button
                  onClick={() => removeDetail(i)}
                  className="text-xs text-red-400 hover:text-red-600 px-1"
                >
                  ✕
                </button>
              </div>
            ))}
            <button onClick={() => addDetail()} className="text-xs text-blue-500 hover:text-blue-700 mt-1">
              + 添加要点
            </button>
          </div>
        </div>
        <div className="flex gap-2 mt-3">
          <button
            onClick={() => onSave(form)}
            className="text-xs px-3 py-1 bg-blue-600 text-white rounded hover:bg-blue-700 transition-colors"
          >
            保存
          </button>
          {onSyncToResumes && (
            <button
              onClick={handleSync}
              disabled={syncing}
              className="text-xs px-3 py-1 bg-amber-500 text-white rounded hover:bg-amber-600 transition-colors disabled:opacity-50"
            >
              {syncing ? '同步中...' : '同步到简历库'}
            </button>
          )}
          <button
            onClick={onCancel}
            className="text-xs px-3 py-1 bg-gray-200 text-gray-700 rounded hover:bg-gray-300 transition-colors"
          >
            取消
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-2">
      <FormatToolbar onFormat={handleFormat} onFormatLink={handleFormatLink} selectedText={selectedTextRef.current} />

      <input
        data-field="title"
        className="w-full text-sm border border-gray-300 rounded px-2 py-1 focus:outline-none focus:border-blue-500"
        placeholder={isCustom ? '标题（如：获奖情况、证书资质）' : ph.title}
        value={form.title}
        onChange={(e) => update('title', e.target.value)}
        onFocus={() => handleFocus('title')}
        onSelect={handleSelect}
      />
      {!isCustom && !isRewardCategory(category) && (
        <input
          data-field="subtitle"
          className="w-full text-sm border border-gray-300 rounded px-2 py-1 focus:outline-none focus:border-blue-500"
          placeholder={ph.subtitle}
          value={form.subtitle}
          onChange={(e) => update('subtitle', e.target.value)}
          onFocus={() => handleFocus('subtitle')}
          onSelect={handleSelect}
        />
      )}
      <input
        data-field="date"
        className="w-full text-sm border border-gray-300 rounded px-2 py-1 focus:outline-none focus:border-blue-500"
        placeholder={isRewardCategory(category) ? '获奖日期（年-月）' : '日期（如：2020.06 - 2023.08）'}
        value={form.date}
        onChange={(e) => update('date', e.target.value)}
        onFocus={() => handleFocus('date')}
        onSelect={handleSelect}
      />
      {!isCustom && (
        <ResizableTextarea
          data-field="description"
          className="w-full text-sm border border-gray-300 rounded px-2 py-1 focus:outline-none focus:border-blue-500"
          placeholder={ph.description}
          value={form.description}
          onChange={(e) => update('description', e.target.value)}
          onFocus={() => handleFocus('description')}
          onSelect={handleSelect}
        />
      )}
      {!isRewardCategory(category) && (
        <div>
          <label className="text-xs text-gray-500 font-medium">要点列表</label>
          {form.details.map((d, i) => (
            <div key={i} className="flex gap-1 mt-1">
              <input
                ref={(el) => { detailRefs.current[i] = el; }}
                className="flex-1 text-sm border border-gray-300 rounded px-2 py-1 focus:outline-none focus:border-blue-500"
                placeholder={`要点 ${i + 1}`}
                value={d}
                onChange={(e) => handleDetailChange(i, e.target.value)}
                onKeyDown={(e) => handleDetailKeyDown(i, e)}
                onFocus={() => handleFocus('details', i)}
                onSelect={handleSelect}
              />
              <button
                onClick={() => removeDetail(i)}
                className="text-xs text-red-400 hover:text-red-600 px-1"
              >
                ✕
              </button>
            </div>
          ))}
          <button onClick={() => addDetail()} className="text-xs text-blue-500 hover:text-blue-700 mt-1">
            + 添加要点
          </button>
        </div>
      )}
      <div className="flex gap-2 mt-3">
        <button
          onClick={() => onSave(form)}
          className="text-xs px-3 py-1 bg-blue-600 text-white rounded hover:bg-blue-700 transition-colors"
        >
          保存
        </button>
        {onSyncToResumes && (
          <button
            onClick={handleSync}
            disabled={syncing}
            className="text-xs px-3 py-1 bg-amber-500 text-white rounded hover:bg-amber-600 transition-colors disabled:opacity-50"
          >
            {syncing ? '同步中...' : '同步到简历库'}
          </button>
        )}
        <button
          onClick={onCancel}
          className="text-xs px-3 py-1 bg-gray-200 text-gray-700 rounded hover:bg-gray-300 transition-colors"
        >
          取消
        </button>
      </div>
    </div>
  );
});

export default MaterialEditor;
