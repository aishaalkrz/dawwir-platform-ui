import { ChangeDetectionStrategy, ChangeDetectorRef, Component, ElementRef, EventEmitter, forwardRef, HostListener, inject, Input, OnDestroy, Output, ViewChild } from '@angular/core';
import { ControlValueAccessor, FormsModule, NG_VALUE_ACCESSOR } from '@angular/forms';

type Opt = string | { label: string; value: unknown };
let nextSelectId = 0;

@Component({
  selector: 'app-custom-select',
  standalone: true,
  imports: [FormsModule],
  providers: [{ provide: NG_VALUE_ACCESSOR, useExisting: forwardRef(() => CustomSelectComponent), multi: true }],
  template: `
  <div class="csel" [class.csel--open]="open">
    <button #btn type="button" class="csel__btn" [id]="id + '-trigger'"
      aria-haspopup="listbox" [attr.aria-controls]="open ? id + '-list' : null"
      [attr.aria-expanded]="open" [attr.aria-label]="accessibleLabel"
      [disabled]="disabled" (click)="toggle()" (keydown)="onKey($event)" (blur)="onTouched()">
      <span class="csel__label" [class.is-placeholder]="value === null || value === undefined">{{ displayLabel(value) || placeholder }}</span>
      <img class="csel__chev" src="/icons/arrow-down.svg" alt="" />
    </button>
    @if (open) {
    <div #menu class="csel__menu" popover="manual" tabindex="-1" (keydown)="onKey($event)">
      @if (searchable) {
      <div class="csel__search">
        <input #q class="dw-input" type="search" [ngModel]="query" [ngModelOptions]="{standalone: true}"
          (ngModelChange)="search($event)" placeholder="ابحث..." [attr.aria-label]="'ابحث: ' + accessibleLabel"
          role="combobox" aria-autocomplete="list" aria-expanded="true" [attr.aria-controls]="id + '-list'"
          [attr.aria-activedescendant]="activeId" />
      </div>
      }
      <ul #list class="csel__list" [id]="id + '-list'" role="listbox" tabindex="-1"
        [attr.aria-label]="accessibleLabel" [attr.aria-activedescendant]="searchable ? null : activeId">
        @for (o of filtered; track $index; let i = $index) {
        <li class="csel__item" [id]="id + '-opt-' + i"
          role="option" tabindex="-1" (keydown)="onKey($event); $event.stopPropagation()" [attr.aria-selected]="eq(value, normValue(o))" [class.is-active]="i === activeIndex"
          [class.is-selected]="eq(value, normValue(o))" (click)="select(o)">
          <span class="txt">{{ displayLabel(o) }}</span>
          @if (eq(value, normValue(o))) { <span class="csel__selected" aria-hidden="true">✓</span> }
        </li>
        }
      </ul>
      @if (filtered.length === 0) { <p class="csel__empty" role="status">لا نتائج</p> }
    </div>
    }
  </div>`,
  changeDetection: ChangeDetectionStrategy.Eager,
  styleUrls: ['./app-custom-select.component.scss']
})
export class CustomSelectComponent implements ControlValueAccessor, OnDestroy {
  private readonly detector = inject(ChangeDetectorRef);
  private portalParent?: Node;
  private portalSibling?: Node | null;
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  readonly id = 'dw-select-' + nextSelectId++;
  @Input() options: Opt[] = [];
  @Input() placeholder = 'اختر…';
  private inputDisabled = false;
  private formDisabled = false;
  @Input() set disabled(value: boolean) { this.inputDisabled = value; if (this.disabled) this.close(); }
  get disabled() { return this.inputDisabled || this.formDisabled; }
  @Input() searchable = false;
  @Output() opened = new EventEmitter<void>();
  @Output() closed = new EventEmitter<void>();
  @ViewChild('btn') btnRef?: ElementRef<HTMLButtonElement>;
  @ViewChild('menu') menuRef?: ElementRef<HTMLElement>;
  @ViewChild('list') listRef?: ElementRef<HTMLUListElement>;
  @ViewChild('q') searchRef?: ElementRef<HTMLInputElement>;
  open = false;
  value: unknown = null;
  query = '';
  activeIndex = 0;
  private pending?: ReturnType<typeof setTimeout>;
  private onChange?: (value: unknown) => void;
  onTouched: () => void = () => undefined;

  get accessibleLabel(): string {
    const group = this.host.nativeElement.closest('.form-group');
    return group?.querySelector('label')?.textContent?.trim() || this.placeholder;
  }
  get filtered(): Opt[] {
    const q = this.query.trim().toLowerCase();
    return q ? this.options.filter(o => this.displayLabel(o).toLowerCase().includes(q)) : this.options;
  }
  get activeId() { return this.filtered[this.activeIndex] === undefined ? null : this.id + '-opt-' + this.activeIndex; }
  ngOnDestroy() { clearTimeout(this.pending); document.removeEventListener('scroll', this.scrollListener, true); this.restorePortal(); }
  writeValue(value: unknown) { this.value = value; }
  registerOnChange(fn: (value: unknown) => void) { this.onChange = fn; }
  registerOnTouched(fn: () => void) { this.onTouched = fn; }
  setDisabledState(value: boolean) { this.formDisabled = value; if (this.disabled) this.close(); }
  normValue(o: Opt): unknown { return typeof o === 'string' ? o : o.value; }
  displayLabel(o: unknown): string {
    if (o == null) return '';
    if (typeof o === 'object' && 'label' in o) return String(o.label);
    const hit = this.options.find(x => this.eq(this.normValue(x), o));
    return hit && typeof hit !== 'string' ? hit.label : String(o);
  }
  // Preserve the existing string/number comparison contract used by consumers.
  eq(a: unknown, b: unknown) { return String(a) === String(b); }
  toggle() { if (this.disabled) return; if (this.open) this.close(); else this.openMenu(); }
  openMenu(last = false) {
    if (this.disabled || this.open) return;
    this.open = true;
    this.activeIndex = last ? this.filtered.length - 1 : Math.max(0, this.filtered.findIndex(o => this.eq(this.value, this.normValue(o))));
    this.detector.detectChanges();
    this.pending = setTimeout(() => {
      if (!this.open || this.disabled) return;
      const menu = this.menuRef?.nativeElement;
      const button = this.btnRef?.nativeElement;
      if (!menu || !button) return;
      // Native top layer replaces the reference CDK overlay without adding dependencies.
      // Reposition on ancestor scroll and resize; internal list scrolling keeps its position.
      if (typeof menu.showPopover === 'function') menu.showPopover();
      else {
        this.portalParent = menu.parentNode ?? undefined;
        this.portalSibling = menu.nextSibling;
        menu.style.direction = getComputedStyle(button).direction;
        // Older Angular-supported browsers lack Popover. Portal into the current
        // modal (when present), otherwise the body, to escape clipping ancestors.
        (button.closest('dialog[open]') || document.body).append(menu);
        menu.classList.add('csel__menu--fallback');
      }
      document.addEventListener('scroll', this.scrollListener, true);
      this.positionMenu();
      (this.searchRef?.nativeElement || this.listRef?.nativeElement)?.focus({preventScroll: true});
      this.scrollActiveIntoView();
    });
    this.opened.emit();
  }
  private positionMenu() {
    const menu = this.menuRef?.nativeElement;
    const button = this.btnRef?.nativeElement;
    if (!this.open || !menu || !button) return;
    const rect = button.getBoundingClientRect();
    if (rect.bottom <= 0 || rect.top >= window.innerHeight || rect.right <= 0 || rect.left >= document.documentElement.clientWidth) {
      this.close();
      return;
    }
    const styles = getComputedStyle(button);
    const gap = parseFloat(styles.getPropertyValue('--dw-space-2'));
    const viewport = document.documentElement.clientWidth;
    const width = Math.min(rect.width, viewport - gap * 2);
    menu.style.width = width + 'px';
    menu.style.maxHeight = '';
    const below = window.innerHeight - rect.bottom - gap * 2;
    const above = rect.top - gap * 2;
    const down = below >= Math.min(menu.scrollHeight, parseFloat(styles.getPropertyValue('--dw-control-md')) * 6) || below >= above;
    menu.style.maxHeight = Math.max(0, down ? below : above) + 'px';
    menu.style.left = Math.max(gap, Math.min(rect.left, viewport - width - gap)) + 'px';
    menu.style.top = (down ? rect.bottom + gap : Math.max(gap, rect.top - gap - Math.min(menu.scrollHeight, above))) + 'px';
  }
  close(restoreFocus = false) {
    if (!this.open) return;
    clearTimeout(this.pending);
    document.removeEventListener('scroll', this.scrollListener, true);
    this.open = false;
    this.menuRef?.nativeElement.hidePopover?.();
    this.restorePortal();
    this.query = '';
    this.detector.detectChanges();
    this.closed.emit();
    this.onTouched();
    if (restoreFocus) this.btnRef?.nativeElement.focus({preventScroll: true});
  }
  private restorePortal() {
    const menu = this.menuRef?.nativeElement;
    if (menu && this.portalParent) this.portalParent.insertBefore(menu, this.portalSibling ?? null);
    this.portalParent = undefined;
    this.portalSibling = undefined;
  }
  select(o: Opt) {
    if (this.disabled || !this.open) return;
    this.value = this.normValue(o);
    this.onChange?.(this.value);
    this.close(true);
  }
  search(query: string) {
    this.query = query;
    this.activeIndex = 0;
    this.detector.detectChanges();
    if (this.listRef) this.listRef.nativeElement.scrollTop = 0;
    this.positionMenu();
  }
  @HostListener('document:pointerdown', ['$event'])
  onDoc(event: PointerEvent) {
    if (event.target instanceof Node && !this.host.nativeElement.contains(event.target) && !this.menuRef?.nativeElement.contains(event.target)) this.close();
  }
  @HostListener('document:focusin', ['$event'])
  onFocus(event: FocusEvent) {
    if (event.target instanceof Node && !this.host.nativeElement.contains(event.target) && !this.menuRef?.nativeElement.contains(event.target)) this.close();
  }
  @HostListener('window:resize') onResize() { this.positionMenu(); }
  private readonly scrollListener = (event: Event) => {
    if (!this.menuRef?.nativeElement.contains(event.target as Node)) this.positionMenu();
  };
  onKey(event: KeyboardEvent) {
    // Trigger and popup each handle their own keyboard events, including the portal fallback.
    if (this.disabled || event.defaultPrevented) return;
    if (!this.open) {
      if (event.key === 'ArrowDown' || event.key === 'ArrowUp') { event.preventDefault(); this.openMenu(event.key === 'ArrowUp'); }
      return;
    }
    if (event.key === 'Escape') { event.preventDefault(); event.stopPropagation(); this.close(true); return; }
    if (event.key === 'Tab') {
      // Resume natural tab order from the trigger, without trapping focus in the popup.
      this.close(true); return;
    }
    const max = this.filtered.length - 1;
    if (event.key === 'ArrowDown') this.activeIndex = Math.min(max, this.activeIndex + 1);
    else if (event.key === 'ArrowUp') this.activeIndex = Math.max(0, this.activeIndex - 1);
    else if ((event.key === 'Home' || event.key === 'End') && event.target !== this.searchRef?.nativeElement) this.activeIndex = event.key === 'Home' ? 0 : max;
    else if (event.key === 'Enter' || (event.key === ' ' && event.target !== this.searchRef?.nativeElement)) {
      event.preventDefault(); const option = this.filtered[this.activeIndex]; if (option !== undefined) this.select(option); return;
    } else return;
    event.preventDefault(); this.scrollActiveIntoView();
  }
  private scrollActiveIntoView() {
    const list = this.listRef?.nativeElement;
    const el = list?.children[this.activeIndex] as HTMLElement | undefined;
    if (!list || !el) return;
    const top = el.offsetTop - list.offsetTop;
    if (top < list.scrollTop) list.scrollTop = top;
    else if (top + el.offsetHeight > list.scrollTop + list.clientHeight) list.scrollTop = top + el.offsetHeight - list.clientHeight;
  }
}
