/* eslint-disable @typescript-eslint/no-unused-expressions */
/* eslint-disable @typescript-eslint/no-empty-function */
/* eslint-disable @angular-eslint/no-empty-lifecycle-method */

import { CommonModule } from '@angular/common';
import {
  Component, ElementRef, EventEmitter, forwardRef, HostListener, Input,
  OnDestroy, OnInit, Output, ViewChild,
  ChangeDetectionStrategy
} from '@angular/core';
import { ControlValueAccessor, FormsModule, NG_VALUE_ACCESSOR } from '@angular/forms';

type Opt = string | { label: string; value: any };

@Component({
  selector: 'app-custom-select',
  standalone: true,
  imports: [CommonModule,FormsModule],
  providers: [{
    provide: NG_VALUE_ACCESSOR,
    useExisting: forwardRef(() => CustomSelectComponent),
    multi: true
  }],
  template: `
  <div class="csel" [class.csel--open]="open" [class.csel--disabled]="disabled" dir="rtl">
    <button #btn type="button" class="csel__btn"
            [attr.aria-expanded]="open" [disabled]="disabled"
            (click)="toggle()">
      <span class="csel__label">{{ displayLabel(value) || placeholder }}</span>
      <img class="csel__chev" src="/icons/arrow-down.svg" alt="" />
    </button>

    <div class="csel__menu" *ngIf="open" role="listbox" [attr.aria-activedescendant]="'opt-'+activeIndex">
      <div class="csel__search" *ngIf="searchable">
        <input #q type="search" [(ngModel)]="query" placeholder="ابحث..." (keydown.escape)="close()" />
      </div>
      <ul class="csel__list" #list>
        <li *ngFor="let o of filtered; let i = index"
            class="csel__item"
            [id]="'opt-'+i"
            role="option"
            [attr.aria-selected]="eq(value, normValue(o))"
            [class.is-active]="i===activeIndex"
            [class.is-selected]="eq(value, normValue(o))"
            (click)="select(o)">
          <span class="txt">{{ displayLabel(o) }}</span>
        </li>
        <li *ngIf="filtered.length===0" class="csel__empty">لا نتائج</li>
      </ul>
    </div>
  </div>
  `,
  changeDetection: ChangeDetectionStrategy.Eager,
  styleUrls: ['./app-custom-select.component.scss']
})
export class CustomSelectComponent implements ControlValueAccessor, OnInit, OnDestroy {
  @Input() options: Opt[] = [];
  @Input() placeholder = 'اختر…';
  @Input() disabled = false;
  @Input() searchable = false;

  @Output() opened = new EventEmitter<void>();
  @Output() closed = new EventEmitter<void>();

  @ViewChild('btn') btnRef!: ElementRef<HTMLButtonElement>;
  @ViewChild('list') listRef!: ElementRef<HTMLUListElement>;

  open = false;
  value: any = null;

  query = '';
  activeIndex = 0;

  get filtered(): Opt[] {
    const q = this.query.trim().toLowerCase();
    if (!q) return this.options;
    return this.options.filter(o => this.displayLabel(o).toLowerCase().includes(q));
  }

  ngOnInit() {}
  ngOnDestroy() {}

  // ControlValueAccessor
  onChange = (_: any) => {};
  onTouched = () => {};
  writeValue(v: any) { this.value = v; }
  registerOnChange(fn: any) { this.onChange = fn; }
  registerOnTouched(fn: any) { this.onTouched = fn; }
  setDisabledState(isDisabled: boolean) { this.disabled = isDisabled; }

  // helpers
  normValue(o: Opt) { return typeof o === 'string' ? o : o.value; }
  displayLabel(o: Opt | any): string {
    if (o == null) return '';
    if (typeof o === 'string') return o;
    if (typeof o === 'object' && 'label' in o) return (o as any).label;
    // إذا كان value فقط، ابحث عن الليبل
    const hit = this.options.find(x => this.eq(this.normValue(x), o));
    return hit ? this.displayLabel(hit) : String(o);
  }
  eq(a: any, b: any) { return String(a) === String(b); }

  // interactions
  toggle() { this.open ? this.close() : this.openMenu(); }
  openMenu() {
    if (this.disabled) return;
    this.open = true;
    this.activeIndex = Math.max(0, this.filtered.findIndex(o => this.eq(this.value, this.normValue(o))));
    setTimeout(() => this.scrollActiveIntoView(), 0);
    this.opened.emit();
  }
  close() {
    if (!this.open) return;
    this.open = false;
    this.query = '';
    this.closed.emit();
    this.onTouched();
  }
  select(o: Opt) {
    this.value = this.normValue(o);
    this.onChange(this.value);
    this.close();
  }

  @HostListener('document:click', ['$event'])
  onDoc(e: MouseEvent) {
    if (!this.open) return;
    const root = (this.btnRef?.nativeElement as HTMLElement)?.closest('.csel');
    if (root && !root.contains(e.target as Node)) this.close();
  }

  @HostListener('keydown', ['$event'])
  onKey(e: KeyboardEvent) {
    if (!this.open) return;
    const max = this.filtered.length - 1;
    if (e.key === 'ArrowDown') { this.activeIndex = Math.min(max, this.activeIndex + 1); this.scrollActiveIntoView(); e.preventDefault(); }
    else if (e.key === 'ArrowUp') { this.activeIndex = Math.max(0, this.activeIndex - 1); this.scrollActiveIntoView(); e.preventDefault(); }
    else if (e.key === 'Enter') { const o = this.filtered[this.activeIndex]; if (o) this.select(o); }
    else if (e.key === 'Escape') { this.close(); }
  }

  private scrollActiveIntoView() {
    const list = this.listRef?.nativeElement;
    const el = list?.querySelector<HTMLElement>('#opt-' + this.activeIndex);
    if (!list || !el) return;
    const lTop = list.scrollTop;
    const lBot = lTop + list.clientHeight;
    const eTop = el.offsetTop;
    const eBot = eTop + el.offsetHeight;
    if (eTop < lTop) list.scrollTop = eTop - 8;
    else if (eBot > lBot) list.scrollTop = eBot - list.clientHeight + 8;
  }
}
