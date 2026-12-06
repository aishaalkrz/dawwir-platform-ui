import { ICONS, type IconName } from '../icons/icons';

export interface ConfirmationOptions {
  variant?: 'default' | 'danger' | 'warning' | 'success';
  confirmLabel?: string;
  entity?: { name: string; details?: readonly (string | null | undefined)[]; icon?: IconName };
  warning?: string;
}

/** Adapts the existing SweetAlert renderer to the reference confirm-delete layout.
 * Dynamic entity/message values always remain text; SweetAlert owns dismissal/focus/Promise state.
 */
export function presentConfirmation(document: Document, popup: HTMLElement, options: ConfirmationOptions, direction: string): void {
  const focused = popup.contains(document.activeElement) ? document.activeElement as HTMLElement : null;
  const variant = options.variant ?? 'default';
  const icons: Record<NonNullable<ConfirmationOptions['variant']>, IconName> = {
    default: 'info', danger: 'trash', warning: 'warning', success: 'check',
  };
  const node = (tag: string, className: string, text?: string): HTMLElement => {
    const element = document.createElement(tag);
    element.className = className;
    if (text !== undefined) element.textContent = text;
    return element;
  };
  const glyph = (name: IconName): HTMLElement => {
    const element = node('span', 'dw-confirmation__glyph');
    element.setAttribute('aria-hidden', 'true');
    element.style.maskImage = `url("${new URL(ICONS[name], document.baseURI).href}")`;
    return element;
  };
  popup.dataset['variant'] = variant;
  popup.dir = direction;
  popup.style.display = 'flex';
  popup.style.flexDirection = 'column';
  const header = node('header', 'dw-confirmation__header');
  const heading = node('div', 'dw-confirmation__heading');
  const icon = popup.querySelector<HTMLElement>('.swal2-icon');
  const title = popup.querySelector<HTMLElement>('.swal2-title');
  const description = popup.querySelector<HTMLElement>('.swal2-html-container');
  const close = popup.querySelector<HTMLElement>('.swal2-close');
  if (icon) { icon.replaceChildren(glyph(icons[variant])); header.append(icon); }
  if (title) heading.append(title);
  if (description) heading.append(description);
  header.append(heading);
  if (close) header.append(close);
  popup.prepend(header);

  const body = node('div', 'dw-confirmation__body');
  if (options.entity) {
    const card = node('div', 'dw-confirmation__entity');
    card.append(glyph(options.entity.icon ?? 'info'));
    const details = node('div', 'dw-confirmation__entity-text');
    details.append(node('strong', 'dw-confirmation__entity-name', options.entity.name));
    for (const value of options.entity.details ?? []) {
      if (value) details.append(node('p', 'dw-confirmation__entity-detail', value));
    }
    card.append(details); body.append(card);
  }
  if (options.warning) {
    const warning = node('div', 'dw-confirmation__warning');
    const text = node('p', '', options.warning);
    text.id = `${title?.id ?? 'swal2-title'}-warning`;
    warning.append(glyph('warning'), text); body.append(warning);
    popup.setAttribute('aria-describedby', [description?.id, text.id].filter(Boolean).join(' '));
  }
  if (body.childElementCount) header.after(body);
  const actions = popup.querySelector<HTMLElement>('.swal2-actions');
  actions?.classList.add('dw-confirmation__footer');
  const cancel = actions?.querySelector<HTMLElement>('.swal2-cancel');
  const confirm = actions?.querySelector<HTMLElement>('.swal2-confirm');
  // Reference order is cancel then confirm, independently of text direction.
  if (cancel && confirm) {
    actions?.append(cancel, confirm);
    // SweetAlert sets inline-block inline; keep icon and label on the reference's single row.
    cancel.style.display = confirm.style.display = 'inline-flex';
  }
  if (variant === 'danger') confirm?.prepend(glyph('trash'));
  // Moving the existing action nodes must not discard SweetAlert's selected focus.
  focused?.focus({ preventScroll: true });
}
