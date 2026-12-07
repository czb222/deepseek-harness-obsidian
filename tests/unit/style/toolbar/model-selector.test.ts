// @test-ci {"inputs":["src/style/**"]}
/** @vitest-environment jsdom */

import { readFileSync } from 'node:fs';
import path from 'node:path';

describe('Toolbar popover styles', () => {
  const css = ['src/style/base/variables.css', 'src/style/toolbar/model-selector.css', 'src/style/toolbar/thinking-selector.css', 'src/style/toolbar/permission-toggle.css', 'src/style/toolbar/service-tier-toggle.css']
    .map(file => readFileSync(path.resolve(file), 'utf8'))
    .join('\n');

  afterEach(() => {
    document.head.replaceChildren();
    document.body.replaceChildren();
  });

  function renderToolbar(): HTMLElement {
    const style = document.createElement('style');
    style.textContent = css;
    document.head.appendChild(style);
    document.body.innerHTML = `
      <div class="dsh-input-toolbar">
        <div class="dsh-toolbar-chip-anchor dsh-toolbar-chip-anchor--model">
          <button type="button" class="dsh-toolbar-chip dsh-model-btn">
            <span class="dsh-toolbar-chip-primary dsh-model-label">Sonnet</span>
            <span class="dsh-toolbar-chip-secondary dsh-thinking-current">High</span>
            <span class="dsh-toolbar-chip-secondary dsh-service-tier-indicator"></span>
            <span class="dsh-toolbar-chip-chevron"></span>
          </button>
          <div class="dsh-toolbar-popover dsh-model-popover" data-popover="model">
            <div class="dsh-model-column dsh-model-providers" role="tablist">
              <button type="button" role="tab" aria-selected="true" class="dsh-toolbar-popover-option dsh-model-provider-tab">
                <span class="dsh-model-provider-tile"><svg class="dsh-provider-icon dsh-model-provider-icon"></svg></span>
              </button>
              <button type="button" role="tab" aria-selected="false" class="dsh-toolbar-popover-option dsh-model-provider-tab">
                <span class="dsh-model-provider-tile"><svg class="dsh-provider-icon dsh-model-provider-icon"></svg></span>
              </button>
            </div>
            <div class="dsh-model-column dsh-model-options">
              <button type="button" role="option" aria-selected="true" class="dsh-toolbar-popover-option dsh-model-option">
                <span class="dsh-toolbar-popover-option-label">Sonnet</span>
                <span class="dsh-toolbar-popover-option-check"></span>
              </button>
              <button type="button" role="option" aria-selected="false" class="dsh-toolbar-popover-option dsh-model-option">
                <span class="dsh-toolbar-popover-option-label">Opus</span>
              </button>
            </div>
            <div class="dsh-model-column dsh-model-parts">
              <div class="dsh-toolbar-popover-section dsh-thinking-selector">
                <button type="button" role="option" aria-selected="true" class="dsh-toolbar-popover-option dsh-thinking-level selected">
                  <span class="dsh-toolbar-popover-option-label">High</span>
                </button>
              </div>
              <div class="dsh-toolbar-popover-section dsh-service-tier-toggle">
                <button type="button" role="switch" aria-checked="true" class="dsh-toolbar-popover-option dsh-toolbar-popover-switch-row">
                  <span class="dsh-toggle-switch active"></span>
                </button>
              </div>
            </div>
          </div>
        </div>
        <div class="dsh-toolbar-chip-anchor dsh-permission-toggle">
          <button type="button" class="dsh-toolbar-chip dsh-toolbar-chip--alert">
            <span class="dsh-toolbar-chip-icon" data-part="permission-icon"></span>
            <span class="dsh-toolbar-chip-primary dsh-permission-label">YOLO</span>
            <span class="dsh-toolbar-chip-chevron"></span>
          </button>
          <div class="dsh-toolbar-popover" data-popover="permission"></div>
        </div>
      </div>
    `;
    return document.querySelector('.dsh-input-toolbar') as HTMLElement;
  }

  const style = (el: Element) => window.getComputedStyle(el);

  it('sizes the model popover from its button and its content instead of a fixed width', () => {
    const toolbar = renderToolbar();
    const anchor = toolbar.querySelector('.dsh-toolbar-chip-anchor--model')!;
    const popover = style(toolbar.querySelector('[data-popover="model"]')!);
    // The button is the containing block, so the popover starts at its edge and is at least as wide.
    expect(style(anchor).position).toBe('relative');
    expect({ start: popover.getPropertyValue('inset-inline-start'), width: popover.width })
      .toEqual({ start: '0', width: 'max-content' });
    expect(popover.minWidth).toContain('100%');
  });

  it('gives the model and permission chips no fill on hover, focus or while open', () => {
    const toolbar = renderToolbar();
    const rules = Array.from(document.head.querySelector('style')!.sheet!.cssRules)
      .filter((rule): rule is CSSStyleRule => rule instanceof CSSStyleRule)
      .filter(rule => rule.selectorText.includes('button.dsh-toolbar-chip')
        && /:hover|aria-expanded/.test(rule.selectorText)
        && !rule.selectorText.includes('--accent'));
    expect(rules.map(rule => rule.style.getPropertyValue('background')).filter(value => value && value !== 'transparent'))
      .toEqual([]);
    const button = toolbar.querySelector<HTMLElement>('button.dsh-model-btn')!;
    button.setAttribute('aria-expanded', 'true');
    expect(style(button).background).not.toContain('modifier-hover');
  });

  it('draws the menus with a border only, no shadow spilling past it', () => {
    const toolbar = renderToolbar();
    for (const popover of Array.from(toolbar.querySelectorAll('.dsh-toolbar-popover'))) {
      expect(['', 'none']).toContain(style(popover).boxShadow);
    }
  });

  it('flips each chip chevron to point up while its menu is open above it', () => {
    const toolbar = renderToolbar();
    for (const button of Array.from(toolbar.querySelectorAll<HTMLElement>('button.dsh-toolbar-chip'))) {
      const chevron = button.querySelector('.dsh-toolbar-chip-chevron')!;
      expect(['', 'none']).toContain(style(chevron).transform);
      button.setAttribute('aria-expanded', 'true');
      expect(style(chevron).transform).toBe('rotate(180deg)');
      // A floating menu that opens below the chip keeps the chevron pointing down at it.
      button.setAttribute('data-menu-placement', 'below');
      expect(['', 'none']).toContain(style(chevron).transform);
      button.removeAttribute('data-menu-placement');
      button.setAttribute('aria-expanded', 'false');
      expect(['', 'none']).toContain(style(chevron).transform);
    }
  });

  it('sizes the permission menu from its own button the same way, without the slider floor, opening from its end edge', () => {
    const toolbar = renderToolbar();
    const popover = style(toolbar.querySelector('[data-popover="permission"]')!);
    expect(style(toolbar.querySelector('.dsh-permission-toggle')!).position).toBe('relative');
    expect({
      start: popover.getPropertyValue('inset-inline-start'),
      end: popover.getPropertyValue('inset-inline-end'),
      width: popover.width,
      minWidth: popover.minWidth,
    }).toEqual({ start: 'auto', end: '0', width: 'max-content', minWidth: '100%' });
  });

  it.each([
    ['the toolbar buttons', /button\.dsh-toolbar-chip$/],
    // The popover's own label would otherwise pop up over every control inside it, such as the slider.
    ['the popovers and everything inside them', /^\.dsh-toolbar-popover$/],
  ])('suppresses Obsidian hover tooltips on %s', (_name, pattern) => {
    renderToolbar();
    // Obsidian skips aria-label tooltips when the hovered element computes --no-tooltip to "true";
    // jsdom does not compute custom properties, so check the declaration on the rule.
    const sheet = document.head.querySelector('style')!.sheet!;
    const declared = Array.from(sheet.cssRules)
      .filter((rule): rule is CSSStyleRule => rule instanceof CSSStyleRule)
      .filter(rule => rule.selectorText.split(',').some(selector => pattern.test(selector.trim())))
      .map(rule => rule.style.getPropertyValue('--no-tooltip').trim())
      .filter(Boolean);
    expect(declared).toEqual(['true']);
  });

  it('shows every provider icon in its brand colour and marks the chosen model with a light green tick only', () => {
    const toolbar = renderToolbar();
    const color = (selector: string) => style(toolbar.querySelector(selector)!).color;
    const brand = 'var(--dsh-provider-logo)';
    // Only provider icons are tinted; model names read as normal text.
    expect({
      selectedProvider: color('[role="tab"][aria-selected="true"] .dsh-model-provider-tile'),
      otherProvider: color('[role="tab"][aria-selected="false"] .dsh-model-provider-tile'),
      selectedLabel: color('.dsh-model-option[aria-selected="true"] .dsh-toolbar-popover-option-label'),
      otherLabel: color('.dsh-model-option[aria-selected="false"] .dsh-toolbar-popover-option-label'),
    }).toEqual({
      selectedProvider: brand, otherProvider: brand, selectedLabel: 'var(--text-normal)', otherLabel: 'var(--text-normal)',
    });

    // No model row takes a fill; only the tick marks the choice.
    const fill = (selector: string) => {
      const declared = style(toolbar.querySelector(selector)!);
      return `${declared.background} ${declared.backgroundColor}`;
    };
    for (const selected of ['true', 'false']) {
      expect(fill(`.dsh-model-option[aria-selected="${selected}"]`)).not.toMatch(/modifier-hover|dsh-brand/);
    }
    expect(color('.dsh-toolbar-popover-option-check')).toBe('var(--dsh-selection-check)');
    expect({
      buttonModel: color('.dsh-model-label'),
      buttonReasoning: color('.dsh-thinking-current'),
      buttonFastMode: color('.dsh-service-tier-indicator'),
      level: color('.dsh-thinking-level.selected'),
      permission: color('.dsh-permission-label'),
    }).toEqual({
      buttonModel: 'var(--text-normal)',
      buttonReasoning: 'var(--text-muted)',
      // The zap only shows while fast mode is on, so it reads as an active state, not a muted detail.
      buttonFastMode: 'var(--text-normal)',
      level: 'var(--text-normal)',
      permission: 'var(--text-normal)',
    });

    // Hover, focus and an open menu brighten the chip itself, but the reasoning level stays a muted detail.
    toolbar.querySelector('button.dsh-model-btn')!.setAttribute('aria-expanded', 'true');
    expect({
      buttonReasoning: color('.dsh-thinking-current'),
      buttonFastMode: color('.dsh-service-tier-indicator'),
    }).toEqual({ buttonReasoning: 'var(--text-muted)', buttonFastMode: 'var(--text-normal)' });
  });

  it.each(['claude', 'codex', 'opencode', 'pi', 'grok', 'deepseek'])(
    'gives the %s provider tab its own brand colour for its icon',
    (provider) => {
      renderToolbar();
      // jsdom does not compute custom properties, so check the alias declared for the row.
      const sheet = document.head.querySelector('style')!.sheet!;
      const aliases = Array.from(sheet.cssRules)
        .filter((rule): rule is CSSStyleRule => rule instanceof CSSStyleRule)
        .filter(rule => rule.selectorText.split(',')
          .some(selector => selector.trim().endsWith(`.dsh-model-provider-tab[data-provider="${provider}"]`)))
        .map(rule => rule.style.getPropertyValue('--dsh-provider-logo').trim());
      expect(aliases).toEqual([`var(--dsh-brand-${provider})`]);
    },
  );

  it('keeps the DeepSeek brand colour on its logo and gives its other accents neutral text colour', () => {
    renderToolbar();
    const sheet = document.head.querySelector('style')!.sheet!;
    const rule = Array.from(sheet.cssRules)
      .filter((candidate): candidate is CSSStyleRule => candidate instanceof CSSStyleRule)
      .find(candidate => candidate.selectorText.includes('.dsh-container[data-provider="deepseek"]'))!;
    expect({
      logo: rule.style.getPropertyValue('--dsh-provider-logo').trim(),
      accent: rule.style.getPropertyValue('--dsh-brand').trim(),
      accentRgb: rule.style.getPropertyValue('--dsh-brand-rgb').trim(),
    }).toEqual({
      logo: 'var(--dsh-brand-deepseek)',
      accent: 'var(--dsh-brand-neutral)',
      accentRgb: 'var(--dsh-brand-neutral-rgb)',
    });
  });

  it('warns about the unrestricted permission mode through its icon only', () => {
    const toolbar = renderToolbar();
    const color = (selector: string) => style(toolbar.querySelector(selector)!).color;
    // The warning shield is Claude orange under every provider; the label reads like any other chip.
    expect({
      icon: color('[data-part="permission-icon"]'),
      label: color('.dsh-permission-label'),
      button: color('.dsh-toolbar-chip--alert'),
    }).toEqual({
      icon: 'var(--dsh-brand-claude)',
      label: 'var(--text-normal)',
      button: 'var(--text-muted)',
    });
  });

  it('shows fast mode on in its own amber, not the provider brand', () => {
    const toolbar = renderToolbar();
    const track = style(toolbar.querySelector('.dsh-toggle-switch.active')!);
    const row = style(toolbar.querySelector('.dsh-toolbar-popover-switch-row')!);
    const surfaces = [track.background, track.backgroundColor, row.background, row.backgroundColor].join(' ');
    expect(surfaces).not.toContain('dsh-brand');
    expect(track.background || track.backgroundColor).toBe('var(--dsh-fast-mode)');
    expect(row.background).toContain('var(--dsh-fast-mode)');
    // The switch row has no border of its own.
    expect(['', '0', '0px']).toContain(row.borderWidth || row.borderTopWidth);
  });
});
