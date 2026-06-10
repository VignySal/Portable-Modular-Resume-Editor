import type { FormatConfig, PageBreakConfig, BreakAnchor } from '../types';

function buildAnchor(el: Element): BreakAnchor | null {
  const instanceId = el.getAttribute('data-instance-id');
  if (instanceId) {
    return { type: 'instanceId', instanceId };
  }
  const category = el.getAttribute('data-category');
  if (category) {
    return { type: 'categorySection', category };
  }
  return null;
}

function isAvoidBreak(el: Element): boolean {
  const style = window.getComputedStyle(el);
  return style.breakInside === 'avoid' || style.breakInside === 'avoid-page';
}

/**
 * Walk DOM children and compute page break positions.
 *
 * Mirrors Chromium's @page layout behavior:
 * 1. Walk sections and their item children
 * 2. Accumulate vertical positions relative to container
 * 3. When an avoid-break element doesn't fit → record anchor, start new page
 */
export function computePageBreaks(
  containerEl: HTMLElement,
  config: FormatConfig,
): PageBreakConfig {
  const breaks: BreakAnchor[] = [{ type: 'header' }];
  const containerRect = containerEl.getBoundingClientRect();
  const containerTop = containerRect.top;
  const contentHeight = config.contentHeight;

  let currentPageEnd = contentHeight;

  // Walk direct children of the container (resume-header, then section divs)
  const children = Array.from(containerEl.children);

  for (let i = 0; i < children.length; i++) {
    const child = children[i] as HTMLElement;
    const childRect = child.getBoundingClientRect();
    const childTop = childRect.top - containerTop;
    const childBottom = childRect.bottom - containerTop;

    // Does this entire child fit on the current page?
    if (childBottom <= currentPageEnd + 2) {
      continue;
    }

    // Child doesn't fit. If it's a section, walk its items.
    const subChildren = Array.from(child.children);

    if (subChildren.length > 0) {
      let sectionPageEnd = currentPageEnd;

      for (const sub of subChildren) {
        const subRect = sub.getBoundingClientRect();
        const subTop = subRect.top - containerTop;
        const subBottom = subRect.bottom - containerTop;

        if (subBottom <= sectionPageEnd + 2) {
          continue;
        }

        if (isAvoidBreak(sub)) {
          const anchor = buildAnchor(sub);
          if (anchor) {
            breaks.push(anchor);
            sectionPageEnd = subTop + contentHeight;
          }
        }
      }
      // Update the global page end tracker
      const lastSub = subChildren[subChildren.length - 1] as HTMLElement;
      const lastSubBottom = lastSub.getBoundingClientRect().bottom - containerTop;
      if (breaks.length > 0 && lastSubBottom > currentPageEnd + 2) {
        currentPageEnd = sectionPageEnd;
      }
    }
  }

  return {
    breaks,
    pageCount: breaks.length,
    computedAt: Date.now(),
  };
}

export function findElementByAnchor(
  container: HTMLElement,
  anchor: BreakAnchor,
): HTMLElement | null {
  if (anchor.type === 'header') return null;
  if (anchor.type === 'instanceId') {
    return container.querySelector(`[data-instance-id="${anchor.instanceId}"]`);
  }
  if (anchor.type === 'categorySection') {
    return container.querySelector(`[data-category="${anchor.category}"]`);
  }
  return null;
}
