import { Fragment, type ReactNode, useLayoutEffect, useRef, useState } from 'react';
import type { CanvasItem, PersonalInfo, TemplateSettings } from '../types';
import { DEFAULT_TEMPLATE_SETTINGS } from '../types';

function renderInlineMarkdown(text: string): ReactNode {
  if (!text) return text;
  const parts: ReactNode[] = [];
  let remaining = text;
  let lastIndex = 0;
  let key = 0;

  // Order: link [text](url) or [text](url "!"), then bold **text**, then italic *text*
  const re = /\[([^\]]+)\]\(([^)\s"]+)(?:\s+"!")?\)|\*\*(.+?)\*\*|\*(.+?)\*/g;
  let m: RegExpExecArray | null;

  while ((m = re.exec(remaining)) !== null) {
    if (m.index > lastIndex) {
      parts.push(remaining.slice(lastIndex, m.index));
    }
    if (m[1] !== undefined) {
      const url = m[2];
      const isSelf = m[0].includes('"!"');
      parts.push(
        isSelf
          ? <a key={key++} href={url} className="resume-link">{m[1]}</a>
          : <a key={key++} href={url} target="_blank" rel="noopener noreferrer" className="resume-link">{m[1]}</a>
      );
    } else if (m[3] !== undefined) {
      parts.push(<strong key={key++}>{m[3]}</strong>);
    } else if (m[4] !== undefined) {
      parts.push(<em key={key++}>{m[4]}</em>);
    }
    lastIndex = m.index + m[0].length;
  }

  if (lastIndex < remaining.length) {
    parts.push(remaining.slice(lastIndex));
  }

  return parts.length === 0 ? text : parts.length === 1 ? parts[0] : <>{parts}</>;
}

interface ContactField {
  type: 'phone' | 'email' | 'address' | 'custom';
  value: string;
  label?: string;
}

function getContactFields(info: PersonalInfo): ContactField[] {
  const fields: ContactField[] = [];
  if (info.phone) fields.push({ type: 'phone', value: info.phone });
  if (info.email) fields.push({ type: 'email', value: info.email });
  if (info.address) fields.push({ type: 'address', value: info.address });
  for (const cf of info.customFields ?? []) {
    if (cf.value) {
      fields.push({ type: 'custom', value: cf.value, label: cf.label });
    }
  }
  return fields;
}

const BASIC_INFO_ICONS: Record<string, string> = {
  phone: '☎',   // ☎
  email: '✉',   // ✉
  address: '⌂', // ⌂
};

const BASIC_INFO_LABELS: Record<string, string> = {
  phone: '电话',
  email: '邮箱',
  address: '地址',
};

function buildContactDisplay(fields: ContactField[], style: string): ReactNode {
  if (style === 'dot') {
    return fields.map((f, i) => (
      <span key={i}>
        {i > 0 && <span className="contact-dot-sep"> {'•'} </span>}
        {f.value}
      </span>
    ));
  }
  if (style === 'icon') {
    return fields.map((f, i) => (
      <span key={i}>
        {i > 0 && '  |  '}
        <span className="contact-icon">{BASIC_INFO_ICONS[f.type] || ''}</span> {f.value}
      </span>
    ));
  }
  if (style === 'text') {
    return fields.map((f, i) => (
      <span key={i}>
        {i > 0 && '  |  '}
        {f.label ? `${f.label}: ${f.value}` : `${BASIC_INFO_LABELS[f.type] || ''}: ${f.value}`}
      </span>
    ));
  }
  // simple — just values with separator
  return fields.map((f, i) => (
    <span key={i}>
      {i > 0 && '  |  '}
      {f.value}
    </span>
  ));
}

export function groupByCategory(items: CanvasItem[], order: string[]): Record<string, CanvasItem[]> {
  const grouped: Record<string, CanvasItem[]> = {};
  for (const cat of order) {
    grouped[cat] = items.filter((i) => i.category === cat);
  }
  return grouped;
}

export function ResumeHeader({ info, templateSettings }: { info: PersonalInfo; templateSettings?: TemplateSettings }) {
  const hasPhoto = !!info.photoDataUrl;
  const ts = templateSettings ?? DEFAULT_TEMPLATE_SETTINGS;
  const contactFields = getContactFields(info);
  const contactDisplay = buildContactDisplay(contactFields, ts.basicInfoStyle);
  const isProminent = ts.headerStyle === 'prominent';
  const isBusiness = ts.headerStyle === 'business';
  const isClear = ts.headerStyle === 'clear';
  // business with center layout: photo left, text centered in remaining space
  const isBusinessCenter = isBusiness && ts.headerLayout === 'center';
  const isCentered = ts.headerLayout === 'center';

  const headerAccentStyle: React.CSSProperties = isProminent
    ? {
        background: ts.headerColor,
        color: '#fff',
        padding: '16px 20px',
        margin: '-28px -24px 14px -24px',
      }
    : {};

  const photoEl = hasPhoto && (
    <div className={`resume-photo${isClear ? ' resume-photo--large' : ''}`} style={isProminent ? { borderColor: 'rgba(255,255,255,0.5)' } : {}}>
      <img src={info.photoDataUrl} alt="照片" />
    </div>
  );

  const textEl = (
    <div className="resume-header-text">
      <h1 className="resume-name" style={isProminent ? { color: '#fff' } : {}}>
        {renderInlineMarkdown(info.name || '姓名')}
      </h1>
      {contactFields.length > 0 && (
        <p className="resume-contact" style={isProminent ? { color: 'rgba(255,255,255,0.85)' } : {}}>
          {contactDisplay}
        </p>
      )}
    </div>
  );

  // --- Business center style: photo left, text centered in remaining space ---
  if (isBusinessCenter) {
    return (
      <div className="resume-header" style={headerAccentStyle}>
        {hasPhoto && (
          <div className="resume-photo">
            <img src={info.photoDataUrl} alt="照片" />
          </div>
        )}
        <div className="resume-header-text" style={{ flex: 1, textAlign: 'center' }}>
          <h1 className="resume-name">{renderInlineMarkdown(info.name || '姓名')}</h1>
          {contactFields.length > 0 && <p className="resume-contact">{contactDisplay}</p>}
        </div>
      </div>
    );
  }

  // --- Clear style: 1x3 grid — photo | info group 1 | info group 2, bottom separator line ---
  if (isClear) {
    const phoneField = contactFields.find(f => f.type === 'phone');
    const emailField = contactFields.find(f => f.type === 'email');
    const addressField = contactFields.find(f => f.type === 'address');
    const customFields = contactFields.filter(f => f.type !== 'phone' && f.type !== 'email' && f.type !== 'address');
    // Split custom fields: col2 gets floor(n/2), col3 gets ceil(n/2) (one more when odd)
    const splitIdx = Math.floor(customFields.length / 2);
    const customCol2 = customFields.slice(0, splitIdx);
    const customCol3 = customFields.slice(splitIdx);

    const labelStyle: React.CSSProperties = { fontSize: '0.8em', color: '#64748b', marginBottom: 1 };
    const valueStyle: React.CSSProperties = { fontSize: '0.92em', color: '#1e293b' };
    const nameValueStyle: React.CSSProperties = { ...valueStyle, fontWeight: 600 };

    const renderField = (label: string, value: React.ReactNode, bold?: boolean) => (
      <div style={{ marginBottom: 8 }}>
        <div style={labelStyle}>{label}</div>
        <div style={bold ? nameValueStyle : valueStyle}>{value}</div>
      </div>
    );

    // Dynamic photo sizing: match height to taller of col2/col3, keep aspect ratio
    const gridRef = useRef<HTMLDivElement>(null);
    const imgRef = useRef<HTMLImageElement>(null);
    const [photoH, setPhotoH] = useState(96);

    useLayoutEffect(() => {
      const grid = gridRef.current;
      if (!grid || grid.children.length < 3) return;
      const col2 = grid.children[1] as HTMLElement;
      const col3 = grid.children[2] as HTMLElement;
      const h = Math.max(col2.offsetHeight, col3.offsetHeight);
      if (h > 0) setPhotoH(prev => (prev === h ? prev : h));
    });

    return (
      <div className="resume-header resume-header--clear" style={{ marginBottom: 0, display: 'block' }}>
        <div ref={gridRef} style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 16, marginBottom: 12 }}>
          {/* Column 1: Photo — height matches col2/col3, width from aspect ratio */}
          <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'flex-start' }}>
            {hasPhoto ? (
              <img
                ref={imgRef}
                src={info.photoDataUrl}
                alt="照片"
                style={{ height: photoH, width: 'auto', maxWidth: '100%', display: 'block', border: '1px solid #e2e8f0' }}
              />
            ) : (
              <div style={{ width: Math.round(photoH * 0.75), height: photoH, background: '#f8fafc', border: '1px solid #e2e8f0' }} />
            )}
          </div>

          {/* Column 2: Name + Phone + first half of custom fields */}
          <div>
            {renderField('姓名', renderInlineMarkdown(info.name || '未填写'), true)}
            {phoneField && renderField('电话', phoneField.value)}
            {customCol2.map((f, i) => (
              <div key={i} style={{ marginBottom: 8 }}>
                <div style={labelStyle}>{f.label || ''}</div>
                <div style={valueStyle}>{f.value}</div>
              </div>
            ))}
          </div>

          {/* Column 3: Email + Address + second half of custom fields */}
          <div>
            {emailField && renderField('邮箱', emailField.value)}
            {addressField && renderField('地址', addressField.value)}
            {customCol3.map((f, i) => (
              <div key={i} style={{ marginBottom: 8 }}>
                <div style={labelStyle}>{f.label || ''}</div>
                <div style={valueStyle}>{f.value}</div>
              </div>
            ))}
          </div>
        </div>
        {/* Full-width horizontal separator */}
        <div style={{ borderBottom: `1px solid ${ts.headerColor}`, opacity: 0.25 }} />
      </div>
    );
  }

  // --- Business style: photo & text on opposite sides ---
  if (isBusiness) {
    const isRight = ts.headerLayout === 'right';
    return (
      <div className="resume-header" style={{ justifyContent: 'space-between', ...headerAccentStyle }}>
        {isRight ? (
          <>
            {textEl}
            {photoEl}
          </>
        ) : (
          <>
            {photoEl}
            <div className="resume-header-text" style={{ textAlign: 'right' }}>
              <h1 className="resume-name">{renderInlineMarkdown(info.name || '姓名')}</h1>
              {contactFields.length > 0 && <p className="resume-contact">{contactDisplay}</p>}
            </div>
          </>
        )}
      </div>
    );
  }

  // --- Prominent & Basic: center layout ---
  if (isCentered) {
    return (
      <div className="resume-header resume-header--center" style={headerAccentStyle}>
        {hasPhoto && (
          <div className={`resume-photo ${isProminent ? '' : 'resume-photo--center'}`} style={isProminent ? { borderColor: 'rgba(255,255,255,0.5)' } : {}}>
            <img src={info.photoDataUrl} alt="照片" />
          </div>
        )}
        <div className="resume-header-text" style={{ textAlign: 'center' }}>
          <h1 className="resume-name" style={isProminent ? { color: '#fff' } : {}}>
            {renderInlineMarkdown(info.name || '姓名')}
          </h1>
          {contactFields.length > 0 && (
            <p className="resume-contact" style={isProminent ? { color: 'rgba(255,255,255,0.85)' } : {}}>
              {contactDisplay}
            </p>
          )}
        </div>
      </div>
    );
  }

  // Horizontal layout: left or right
  if (ts.headerLayout === 'right') {
    return (
      <div className="resume-header" style={{ justifyContent: 'flex-end', ...headerAccentStyle }}>
        <div className="resume-header-text" style={{ textAlign: 'right' }}>
          <h1 className="resume-name" style={isProminent ? { color: '#fff' } : {}}>
            {renderInlineMarkdown(info.name || '姓名')}
          </h1>
          {contactFields.length > 0 && (
            <p className="resume-contact" style={isProminent ? { color: 'rgba(255,255,255,0.85)' } : {}}>
              {contactDisplay}
            </p>
          )}
        </div>
        {photoEl}
      </div>
    );
  }
  // left
  return (
    <div className="resume-header" style={headerAccentStyle}>
      {photoEl}
      {textEl}
    </div>
  );
}

function TableItemBlock({ children, ratio }: { children: ReactNode; ratio: number }) {
  const descPct = Math.round(ratio * 100);
  const detailsPct = 100 - descPct;
  return (
    <div className="item-block" style={{ gridTemplateColumns: `${descPct}% ${detailsPct}%` }}>
      {children}
    </div>
  );
}

export function ResumeBody({ items, categoryLabels, categoryOrder, templateSettings }: {
  items: CanvasItem[];
  categoryLabels: Record<string, string>;
  categoryOrder: string[];
  templateSettings?: TemplateSettings;
}) {
  const grouped = groupByCategory(items, categoryOrder);
  const hasContent = Object.values(grouped).some((arr) => arr.length > 0);
  const ts = templateSettings ?? DEFAULT_TEMPLATE_SETTINGS;

  if (!hasContent) {
    return (
      <div className="empty-state">
        <p>从左侧素材库拖拽模块到中间画布，<br />此处将实时展示简历效果</p>
      </div>
    );
  }

  const moduleClass = `module-style-${ts.moduleStyle}`;

  return (
    <div className={moduleClass}>
      {Object.entries(grouped).map(([cat, catItems]) => {
        if (catItems.length === 0) return null;
        return (
          <div key={cat}>
            <h2
              className="section-title"
              data-category={cat}
              style={{ color: ts.moduleTitleColor, borderBottomColor: ts.moduleTitleColor }}
            >{categoryLabels[cat] || cat}</h2>
            {catItems.map((item) => {
              const isTable = ts.moduleStyle === 'table' && cat !== 'skill';
              const content = (
                <>
                  <div className="item-header">
                    <div>
                      <span className="item-title">{renderInlineMarkdown(item.title || '(未命名)')}</span>
                      {item.subtitle && <span className="item-subtitle">{' '.repeat(4)}{renderInlineMarkdown(item.subtitle)}</span>}
                    </div>
                    {item.date && <div className="item-date">{renderInlineMarkdown(item.date)}</div>}
                  </div>
                  {item.description && (
                    <p className="item-desc">
                      {item.description.split('\n').map((line, i) => (
                        <Fragment key={i}>
                          {i > 0 && <br />}
                          {renderInlineMarkdown(line)}
                        </Fragment>
                      ))}
                    </p>
                  )}
                  {cat === 'skill' ? (
                    <div className="skill-tags">
                      {item.details.filter(Boolean).map((d, i) => (
                        <span key={i} className="skill-tag">{renderInlineMarkdown(d)}</span>
                      ))}
                    </div>
                  ) : (
                    item.details.filter(Boolean).length > 0 && (
                      <ul className="item-details">
                        {item.details.filter(Boolean).map((d, i) => (
                          <li key={i}>{renderInlineMarkdown(d)}</li>
                        ))}
                      </ul>
                    )
                  )}
                </>
              );

              if (isTable && item.description && item.details.filter(Boolean).length > 0) {
                return (
                  <TableItemBlock key={item.instanceId} ratio={ts.tableColumnRatio}>
                    {content}
                  </TableItemBlock>
                );
              }

              return (
                <div key={item.instanceId} className="item-block" data-instance-id={item.instanceId}>
                  {content}
                </div>
              );
            })}
          </div>
        );
      })}
    </div>
  );
}
