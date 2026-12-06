import { DOCUMENT } from '@angular/common';
import {
  afterRenderEffect,
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ElementRef,
  inject,
  input,
  output,
  viewChild,
  ViewEncapsulation,
} from '@angular/core';
interface ScrollLock {
  count: number;
  styles: { element: HTMLElement; overflow: string; priority: string }[];
}
const locks = new WeakMap<Document, ScrollLock>();
/** Almohtaref native confirm dialog lifecycle and reference-counted scroll lock, with projected Dawwir content. */
@Component({
  selector: 'app-dialog',
  standalone: true,
  template: `<dialog
    #dialog
    tabindex="-1"
    class="dw-dialog"
    [class.dw-dialog--wide]="wide()"
    [class.dw-dialog--drawer]="drawer()"
    [attr.data-tone]="tone()"
    [attr.aria-label]="label() || null"
    [attr.aria-labelledby]="labelledBy() || null"
    [attr.aria-busy]="busy()"
    (cancel)="cancel($event)"
    (keydown)="keyboard($event)"
    (click)="backdrop($event)"
  >
    <ng-content />
  </dialog>`,
  styleUrl: './dialog.component.scss',
  encapsulation: ViewEncapsulation.None,
  host: { class: 'dw-dialog-host' },
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class DialogComponent {
  readonly open = input(true);
  readonly busy = input(false);
  readonly outsideClose = input(true);
  readonly wide = input(false);
  readonly drawer = input(false);
  readonly tone = input<'primary' | 'danger' | 'warning' | 'success'>(
    'primary'
  );
  readonly label = input('');
  readonly labelledBy = input('');
  readonly dismissed = output<void>();
  private readonly document = inject(DOCUMENT);
  private readonly dialog = viewChild<ElementRef<HTMLDialogElement>>('dialog');
  private previous: HTMLElement | null = null;
  private locked = false;
  constructor() {
    afterRenderEffect(() => {
      const el = this.dialog()?.nativeElement;
      if (!el) return;
      if (this.open() && !el.open) {
        this.previous =
          this.document.activeElement instanceof HTMLElement
            ? this.document.activeElement
            : null;
        el.showModal();
        for (const host of this.document.querySelectorAll(
          'app-notification-toasts'
        ))
          el.append(host);
        this.lock();
        el.querySelector<HTMLElement>('[data-dialog-cancel]')?.focus();
      } else if (!this.open() && el.open) {
        this.close(el);
      }
    });
    inject(DestroyRef).onDestroy(() => {
      const el = this.dialog()?.nativeElement;
      if (el) this.close(el);
      else this.unlock();
    });
  }
  keyboard(event: KeyboardEvent) {
    if (event.key === 'Escape') {
      event.stopPropagation();
      // Let a dropdown consume its own Escape before dismissing its containing dialog.
      if (
        event.defaultPrevented ||
        (event.target instanceof Element && event.target.closest('[popover]'))
      )
        return;
      this.cancel(event);
      return;
    }
    if (event.key !== 'Tab') return;
    const dialog = this.dialog()?.nativeElement;
    if (!dialog) return;
    const controls = Array.from(
      dialog.querySelectorAll<HTMLElement>(
        'button, a[href], input, select, textarea, [tabindex]'
      )
    ).filter(
      (element) =>
        element.tabIndex >= 0 &&
        !element.matches(':disabled') &&
        element.getClientRects().length > 0 &&
        getComputedStyle(element).visibility !== 'hidden'
    );
    const first = controls[0],
      last = controls.at(-1),
      active = this.document.activeElement;
    if (!first) {
      event.preventDefault();
      dialog.focus();
    } else if (event.shiftKey && (active === first || active === dialog)) {
      event.preventDefault();
      last?.focus();
    } else if (!event.shiftKey && active === last) {
      event.preventDefault();
      first.focus();
    }
  }

  cancel(event: Event) {
    event.preventDefault();
    if (!this.busy()) this.dismissed.emit();
  }
  backdrop(event: MouseEvent) {
    if (this.busy() || !this.outsideClose()) return;
    const el = this.dialog()?.nativeElement;
    if (event.target !== el || !el) return;
    const r = el.getBoundingClientRect();
    if (
      event.clientX < r.left ||
      event.clientX > r.right ||
      event.clientY < r.top ||
      event.clientY > r.bottom
    )
      this.dismissed.emit();
  }
  private close(el: HTMLDialogElement) {
    // Keep the existing singleton toast view alive when its containing dialog is destroyed.
    const target =
      this.previous?.closest<HTMLElement>('dialog[open]') ??
      Array.from(
        this.document.querySelectorAll<HTMLDialogElement>('dialog[open]')
      )
        .filter((dialog) => dialog !== el)
        .at(-1) ??
      this.document.body;
    for (const host of el.querySelectorAll('app-notification-toasts'))
      target.append(host);
    if (el.open) el.close();
    this.unlock();
    if (
      this.previous?.isConnected &&
      (this.document.activeElement === this.document.body ||
        el.contains(this.document.activeElement))
    )
      this.previous.focus();
    this.previous = null;
  }
  private lock() {
    if (this.locked) return;
    let lock = locks.get(this.document);
    if (!lock) {
      lock = {
        count: 0,
        styles: [this.document.body, this.document.documentElement].map(
          (element) => ({
            element,
            overflow: element.style.getPropertyValue('overflow'),
            priority: element.style.getPropertyPriority('overflow'),
          })
        ),
      };
      locks.set(this.document, lock);
      for (const { element } of lock.styles)
        element.style.setProperty('overflow', 'hidden');
    }
    lock.count++;
    this.locked = true;
  }
  private unlock() {
    if (!this.locked) return;
    this.locked = false;
    const lock = locks.get(this.document);
    if (!lock || --lock.count) return;
    for (const { element, overflow, priority } of lock.styles) {
      if (overflow) element.style.setProperty('overflow', overflow, priority);
      else element.style.removeProperty('overflow');
    }
    locks.delete(this.document);
  }
}
