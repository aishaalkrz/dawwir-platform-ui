import { ChangeDetectionStrategy, Component, computed,
  ElementRef,forwardRef, HostListener, inject, input, signal, viewChild, ChangeDetectorRef, OnDestroy, output } from '@angular/core';

import { ControlValueAccessor, NG_VALUE_ACCESSOR } from '@angular/forms';



import { DropdownAppearance, DropdownConfig, DropdownDimension, DropdownOption,DropdownSize, DropdownValue } from './dropdown.models';
import { IconComponent } from './dropdown-icon.component';
import { IconName } from './dropdown-icon.component';
import { IconColor } from './dropdown-icon.component';

let nextDropdownId = 0;

@Component({
  selector: 'app-dropdown',
  standalone: true,
  templateUrl: './dropdown.component.html',
  styleUrl: './dropdown.component.scss',
  providers: [
    {
      provide: NG_VALUE_ACCESSOR,
      useExisting: forwardRef(() => DropdownComponent),
      multi: true,
    },
  ],
  imports: [IconComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class DropdownComponent<
  TData extends object = Record<string, unknown>,
  TValue = DropdownValue,
  TActionData = unknown,
> implements ControlValueAccessor, OnDestroy {
  readonly controlId = 'dw-dropdown-' + nextDropdownId++;
  private readonly elementRef = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly menu = viewChild<ElementRef<HTMLElement>>('dropdownMenu');

  private readonly detector = inject(ChangeDetectorRef);
  readonly actionSelected = output<import('./dropdown.models').ActionControl<TActionData>>();
  readonly opened = output<void>(); readonly closed = output<void>();
  private pending?: ReturnType<typeof setTimeout>;
  private portalParent?: Node; private portalSibling?: Node | null;
  private readonly scrollListener = (event: Event) => { if (!this.menu()?.nativeElement.contains(event.target as Node)) this.positionMenu(); };

  readonly config = input.required< DropdownConfig<TData, TValue, TActionData> >();


  readonly activeOptionIndex = signal(-1);

  readonly isOpen = signal(false);

  readonly searchTerm = signal('');

  readonly selectedValues = signal<TValue[]>([]);

  private readonly formDisabled = signal(false);

  readonly isDisabled = computed(() =>
      this.config().loading === true || this.config().disabled === true ||
      this.formDisabled(),
  );

  readonly appearance = computed<DropdownAppearance>(() =>
      this.config().appearance ??
      (
        this.config().type === 'select'
          ? 'input'
          : 'button'
      ),
  );

  readonly size = computed<DropdownSize>(
    () =>
      this.config().size ??
      'md',
  );
  readonly isIconTrigger = computed(() =>
      (
        this.appearance() === 'icon-button' ||
        this.appearance() === 'icon'
      ),
  );
  readonly selectionMode = computed(() =>
      this.config().selectionMode ?? 'single',
  );

  readonly showArrow = computed(() => this.config().showArrow ?? !this.isIconTrigger());

  readonly isIconButtonTrigger = computed(() =>
      this.appearance() === 'icon-button',
  );

  readonly isBareIconTrigger = computed(() =>
      this.appearance() === 'icon',
  );

  readonly triggerIcon =
    computed<IconName | null>(() => {
      const config =
        this.config();

      if (
        config.type === 'select' &&
        !this.isMultiple() &&
        config.useSelectedOptionIcon
      ) {
        return (
          this.selectedOption()?.icon ??
          config.triggerIcon ??
          null
        );
      }

      return (
        config.triggerIcon ??
        null
      );
    });

  readonly triggerIconSize = computed(() =>
      this.config().triggerIconSize ??
      18,
  );
  readonly isMultiple = computed(() =>
      this.config().type === 'select' &&
      this.selectionMode() === 'multiple',
  );

  readonly triggerIconColor = computed<IconColor>(() => {
      if (this.isDisabled()) {
        return 'muted';
      }

      return (
        this.config().triggerIconColor ??
        'current'
      );
    },
  );


  readonly triggerAriaLabel = computed<string | null>(() => {
      const config = this.config();

      if (this.appearance() === 'compact-select') {
        return config.triggerAriaLabel ?? this.triggerLabel();
      }
      if (!this.isIconTrigger()) {
        const label = config.triggerAriaLabel || config.label || config.placeholder;
        return label ? label + ': ' + this.triggerLabel() : this.triggerLabel();
      }

      return (
        config.triggerAriaLabel ??
        config.placeholder ??
        null
      );
    },
  );
  readonly resolvedOptions = computed<
    DropdownOption<TValue, TActionData>[]>(() => {
    const config = this.config();

    if (config.options?.length) {
      return config.options;
    }

    if (!config.data?.length || !config.dataKeys) {
      return [];
    }

    return config.data.map(item =>
      this.mapDataToOption(item),
    );
  });

  readonly filteredOptions = computed(() => {
    const options = this.resolvedOptions();
    const search = this.config().search;
    const term = this.normalizeSearchValue(
      this.searchTerm(),
    );

    if (!search?.enabled || !term) {
      return options;
    }

    if (
      this.config().data?.length &&
      this.config().dataKeys &&
      search.fields?.length
    ) {
      return this.filterMappedData(term);
    }

    return options.filter(option =>
      this.matchesExplicitOption(
        option,
        term,
      ),
    );
  });

  readonly hasOptions = computed(
    () => this.filteredOptions().length > 0,
  );

  readonly selectedOptions = computed(() => {
    const values = this.selectedValues();

    return this.resolvedOptions().filter(
      option =>
        values.some(
          value =>
            this.areValuesEqual(
              value,
              option.value,
            ),
        ),
    );
  });

  readonly selectedOption = computed(
    () =>
      this.selectedOptions()[0] ??
      null,
  );

  readonly triggerLabel = computed(() => {
    const config = this.config();

    if (config.type === 'action') {
      return config.placeholder ?? '';
    }

    if (this.isMultiple()) {
      const selected =
        this.selectedOptions();

      if (!selected.length) {
        return config.placeholder ?? '';
      }

      return selected
        .map(option => option.label)
        .join(', ');
    }

    return (
      this.selectedOption()?.label ??
      config.placeholder ??
      ''
    );
  });

  readonly triggerWidth = computed(() => {
    const dimensions =
      this.config().dimensions;

    if (dimensions?.fullWidth) {
      return '100%';
    }

    return this.toCssDimension(
      dimensions?.width,
    );
  });

  readonly triggerHeight = computed(
    () =>
      this.toCssDimension(
        this.config().dimensions?.height,
      ),
  );

  readonly menuWidth = computed(() =>
    this.toCssDimension(
      this.config().dimensions?.menuWidth,
    ),
  );

  readonly menuMaxHeight = computed(() =>
    this.toCssDimension(
      this.config().dimensions?.menuMaxHeight,
    ),
  );

  readonly emptyMessage = computed(
    () =>
      this.config().emptyMessage ??
      'No options found.',
  );

  private onChange: | ((value: TValue | TValue[] | null) => void) | undefined;

  private onTouched: | (() => void) | undefined;

  writeValue( value: TValue | TValue[] | null ): void {
    if (value === null || value === undefined || (value === '' && !this.resolvedOptions().some(option=>option.value===value))) {
      const emptyOption = this.resolvedOptions().find(option=>option.value===value);
      this.selectedValues.set(emptyOption ? [emptyOption.value] : []);
      return;
    }

    if (Array.isArray(value)) {
      this.selectedValues.set(value);
      return;
    }

    this.selectedValues.set([value]);
  }

  registerOnChange( fn: ( value: TValue | TValue[] | null ) => void ): void {
    this.onChange = fn;
  }

  registerOnTouched( fn: () => void, ): void {
    this.onTouched = fn;
  }

  setDisabledState( isDisabled: boolean, ): void {
    this.formDisabled.set(isDisabled);

    if (isDisabled) {
      this.close();
    }
  }

  toggle(): void {
    if (this.isDisabled()) {
      return;
    }

    if (this.isOpen()) {
      this.close();
      return;
    }

    this.open();
  }

  open(): void {
    if (
      this.isDisabled() ||
      this.isOpen()
    ) {
      return;
    }

    this.activeOptionIndex.set(-1);
    this.isOpen.set(true);
    this.detector.detectChanges();
    this.pending = setTimeout(() => this.showMenu());
    this.opened.emit();
  }

  close(): void {
    if (!this.isOpen()) {
      return;
    }

    clearTimeout(this.pending);
    this.isOpen.set(false);
    document.removeEventListener('scroll', this.scrollListener, true);
    const menu = this.menu()?.nativeElement;
    menu?.hidePopover?.();
    this.restorePortal();
    this.closed.emit();
    this.activeOptionIndex.set(-1);

    this.resetSearch();
    this.markAsTouched();
  }

  setSearchTerm(value: string): void {
    this.searchTerm.set(value);
    this.setInitialActiveOption();
    this.detector.detectChanges();
    this.positionMenu();
  }

  clearSearch(): void {
    this.setSearchTerm('');
  }

  selectOption( option: DropdownOption<TValue, TActionData >): void {
    if (
      this.isDisabled() ||
      option.disabled
    ) {
      return;
    }

    if (
      this.config().type === 'action'
    ) {
      this.executeAction(option);
      return;
    }

    if (this.isMultiple()) {
      this.toggleMultipleValue(option);
      return;
    }

    this.selectSingleValue(option);
  }

  clearSelection(): void {
    if (
      this.isDisabled() ||
      !this.config().clearable ||
      this.config().type !== 'select'
    ) {
      return;
    }

    this.selectedValues.set([]);

    if (this.isMultiple()) {
      this.emitFormValue([]);
    } else {
      this.emitFormValue(null);
    }

    this.markAsTouched();
  }

  isSelected(
    option: DropdownOption< TValue, TActionData> ): boolean {
    return this.selectedValues().some(
      value =>
        this.areValuesEqual(
          value,
          option.value,
        ),
    );
  }

  @HostListener(
    'document:click',
    ['$event'],
  )
  handleDocumentClick(
    event: MouseEvent,
  ): void {
    const target =
      event.target as Node | null;

    if (
      target &&
      !this.elementRef.nativeElement.contains(
        target,
      ) && !this.menu()?.nativeElement.contains(target)
    ) {
      this.close();
    }
  }

  private selectSingleValue(
    option: DropdownOption<
      TValue,
      TActionData
    >,
  ): void {
    this.selectedValues.set([
      option.value,
    ]);

    this.emitFormValue(
      option.value,
    );

    this.markAsTouched();

    if (
      this.shouldCloseAfterSelection()
    ) {
      this.close();
      this.focusTrigger();
    }
  }

  private toggleMultipleValue(
    option: DropdownOption<
      TValue,
      TActionData
    >,
  ): void {
    const current =
      this.selectedValues();

    const exists = current.some(
      value =>
        this.areValuesEqual(
          value,
          option.value,
        ),
    );

    const next = exists
      ? current.filter(
          value =>
            !this.areValuesEqual(
              value,
              option.value,
            ),
        )
      : [...current, option.value];

    this.selectedValues.set(next);
    this.emitFormValue(next);
    this.markAsTouched();

    if (
      this.shouldCloseAfterSelection()
    ) {
      this.close();
      this.focusTrigger();
    }
  }

  private executeAction(
    option: DropdownOption<
      TValue,
      TActionData
    >,
  ): void {
    if (option.action) {
      this.actionSelected.emit(
        option.action,
      );
    }

    this.markAsTouched();

    if (
      this.shouldCloseAfterSelection()
    ) {
      this.close();
      this.focusTrigger();
    }
  }

  private shouldCloseAfterSelection(): boolean {
    const configured =
      this.config().closeOnSelect;

    if (configured !== undefined) {
      return configured;
    }

    if (
      this.config().type === 'action'
    ) {
      return true;
    }

    return !this.isMultiple();
  }

  private mapDataToOption( item: TData, ): DropdownOption<TValue, TActionData> {
    const keys =
      this.config().dataKeys;

    if (!keys) {
      throw new Error(
        'Dropdown dataKeys are required when data is provided.',
      );
    }

    return {
      label: String(
        item[keys.label] ?? '',
      ),

      value:
        item[keys.value] as TValue,

      icon: keys.icon
        ? (item[keys.icon] as DropdownOption<
            TValue,
            TActionData
          >['icon'])
        : undefined,

      badge: keys.badge
        ? (item[keys.badge] as
            | string
            | number
            | undefined)
        : undefined,

      disabled:
        keys.disabled !== undefined
          ? Boolean(
              item[keys.disabled],
            )
          : false,

      variant: keys.variant
        ? (item[
            keys.variant
          ] as DropdownOption<
            TValue,
            TActionData
          >['variant'])
        : undefined,
    };
  }

  private filterMappedData( term: string ): DropdownOption<
    TValue, TActionData >[] {
    const config = this.config();
    const data = config.data;
    const fields =
      config.search?.fields;

    if (
      !data ||
      !config.dataKeys ||
      !fields?.length
    ) {
      return this.resolvedOptions();
    }

    return data
      .filter(item =>
        fields.some(field =>
          this.normalizeSearchValue(
            item[field],
          ).includes(term),
        ),
      )
      .map(item =>
        this.mapDataToOption(item),
      );
  }

  private matchesExplicitOption( option: DropdownOption< TValue, TActionData >,term: string ): boolean {
    const searchableValues = [
      option.label,
      option.value,
      option.badge,
    ];

    return searchableValues.some(
      value =>
        this.normalizeSearchValue(
          value,
        ).includes(term),
    );
  }

  private normalizeSearchValue( value: unknown ): string {
    if (
      value === null ||
      value === undefined
    ) {
      return '';
    }

    return String(value)
      .trim()
      .toLocaleLowerCase();
  }

  private emitFormValue( value: | TValue | TValue[] | null ): void {
    this.onChange?.(value);
  }

  markAsTouched(): void {
    this.onTouched?.();
  }

  private resetSearch(): void {
    this.searchTerm.set('');
  }

  private areValuesEqual(
    first: TValue,
    second: TValue,
  ): boolean {
    return first === second;
  }

  private toCssDimension( value: | DropdownDimension | undefined ): string | null {
    if (
      value === null ||
      value === undefined
    ) {
      return null;
    }

    return typeof value === 'number'
      ? `${value}px`
      : value;
  }

  handleSearchInput(event: Event): void {
    const input = event.target as HTMLInputElement;

    this.setSearchTerm(input.value);
  }

  handleTriggerKeydown(
    event: KeyboardEvent,
  ): void {
    if (this.isDisabled()) {
      return;
    }

    switch (event.key) {
      case 'ArrowDown':
        event.preventDefault();

        if (!this.isOpen()) {
          this.open();
          this.moveActiveOption('first');
        } else {
          this.moveActiveOption('next');
        }

        this.focusActiveOption();
        break;

      case 'ArrowUp':
        event.preventDefault();

        if (!this.isOpen()) {
          this.open();
          this.moveActiveOption('last');
        } else {
          this.moveActiveOption('previous');
        }

        this.focusActiveOption();
        break;
      case 'Enter':
      case ' ':
        event.preventDefault();

        if (!this.isOpen()) {
          this.open();
          this.focusAfterOpen();
          return;
        }

        this.selectActiveOption();
        break;

      case 'Home':
        if (!this.isOpen()) {
          return;
        }

        event.preventDefault();

        this.moveActiveOption('first');
        this.focusActiveOption();
        break;

      case 'End':
        if (!this.isOpen()) {
          return;
        }

        event.preventDefault();

        this.moveActiveOption('last');
        this.focusActiveOption();
        break;

      case 'Escape':
        if (!this.isOpen()) {
          return;
        }

        event.preventDefault();

        this.close();
        this.focusTrigger();
        break;

      case 'Tab':
        this.close();
        this.elementRef.nativeElement.querySelector<HTMLButtonElement>('.dropdown__trigger')?.focus({preventScroll:true});
        break;
    }
  }

  handleSearchKeydown(
    event: KeyboardEvent,
  ): void {
    switch (event.key) {
      case 'ArrowDown':
        event.preventDefault();

        this.moveActiveOption('next');
        this.focusActiveOption();
        break;

      case 'ArrowUp':
        event.preventDefault();

        this.moveActiveOption('previous');
        this.focusActiveOption();
        break;

      case 'Enter':
        event.preventDefault();

        this.selectActiveOption();
        break;

      case 'Home':
        event.preventDefault();

        this.moveActiveOption('first');
        this.focusActiveOption();
        break;

      case 'End':
        event.preventDefault();

        this.moveActiveOption('last');
        this.focusActiveOption();
        break;

      case 'Escape':
        event.preventDefault();

        this.close();
        this.focusTrigger();
        break;

      case 'Tab':
        this.close();
        this.elementRef.nativeElement.querySelector<HTMLButtonElement>('.dropdown__trigger')?.focus({preventScroll:true});
        break;
    }
  }

  handleOptionKeydown(
    event: KeyboardEvent,
    index: number,
  ): void {
    switch (event.key) {
      case 'Enter':
      case ' ':
        event.preventDefault();
        this.selectOption(this.filteredOptions()[index]);
        break;
      case 'ArrowDown':
        event.preventDefault();

        this.activeOptionIndex.set(index);
        this.moveActiveOption('next');
        this.focusActiveOption();
        break;

      case 'ArrowUp':
        event.preventDefault();

        this.activeOptionIndex.set(index);
        this.moveActiveOption('previous');
        this.focusActiveOption();
        break;

      case 'Home':
        event.preventDefault();

        this.moveActiveOption('first');
        this.focusActiveOption();
        break;

      case 'End':
        event.preventDefault();

        this.moveActiveOption('last');
        this.focusActiveOption();
        break;

      case 'Escape':
        event.preventDefault();

        this.close();
        this.focusTrigger();
        break;

      case 'Tab':
        this.close();
        this.elementRef.nativeElement.querySelector<HTMLButtonElement>('.dropdown__trigger')?.focus({preventScroll:true});
        break;
    }
  }

  setActiveOption(index: number): void {
    const option =
      this.filteredOptions()[index];

    if (
      !option ||
      option.disabled
    ) {
      return;
    }

    this.activeOptionIndex.set(index);
  }

  isActiveOption(index: number): boolean {
    const option =
      this.filteredOptions()[index];

    return (
      option !== undefined &&
      option.disabled !== true &&
      this.activeOptionIndex() === index
    );
  }
  private setInitialActiveOption(): void {
    const options = this.filteredOptions();

    if (!options.length) {
      this.activeOptionIndex.set(-1);
      return;
    }

    if (this.config().type === 'select') {
      const selectedIndex = options.findIndex(
        option =>
          option.disabled !== true &&
          this.isSelected(option),
      );

      if (selectedIndex >= 0) {
        this.activeOptionIndex.set(selectedIndex);
        return;
      }
    }

    this.activeOptionIndex.set(-1);
  }
  private moveActiveOption(
    direction: | 'next' | 'previous' | 'first' | 'last', ): void {
    const options = this.filteredOptions();

    const enabledIndexes = options
      .map((option, index) => ({
        option,
        index,
      }))
      .filter(
        item => item.option.disabled !== true,
      )
      .map(item => item.index);

    if (!enabledIndexes.length) {
      this.activeOptionIndex.set(-1);
      return;
    }

    if (direction === 'first') {
      this.activeOptionIndex.set(
        enabledIndexes[0],
      );
      return;
    }

    if (direction === 'last') {
      this.activeOptionIndex.set(
        enabledIndexes[
          enabledIndexes.length - 1
        ],
      );
      return;
    }

    const currentIndex =
      this.activeOptionIndex();

    const currentPosition =
      enabledIndexes.indexOf(
        currentIndex,
      );

    let nextPosition: number;

    if (direction === 'next') {
      nextPosition =
        currentPosition < 0
          ? 0
          : (
              currentPosition + 1
            ) % enabledIndexes.length;
    } else {
      nextPosition =
        currentPosition < 0
          ? enabledIndexes.length - 1
          : (
              currentPosition -
              1 +
              enabledIndexes.length
            ) % enabledIndexes.length;
    }

    this.activeOptionIndex.set(
      enabledIndexes[nextPosition],
    );
  }

  private selectActiveOption(): void {
    const index =
      this.activeOptionIndex();

    if (index < 0) {
      return;
    }

    const option =
      this.filteredOptions()[index];

    if (
      !option ||
      option.disabled
    ) {
      return;
    }

    this.selectOption(option);
  }

  private focusAfterOpen(): void {
    requestAnimationFrame(() => {
      if (this.config().search?.enabled) {
        this.menu()?.nativeElement
          .querySelector<HTMLInputElement>(
            '.dropdown__search-input',
          )
          ?.focus();

        return;
      }

      this.focusActiveOption();
    });
  }

  private focusActiveOption(): void {
    const index =
      this.activeOptionIndex();

    if (index < 0) {
      return;
    }

    requestAnimationFrame(() => {
      const option =
        this.menu()?.nativeElement
          .querySelector<HTMLButtonElement>(
            `[data-dropdown-option-index="${index}"]`,
          );

      if (!this.isOpen()) return;
      option?.focus({
        preventScroll: true,
      });

      const list=option?.closest<HTMLElement>('.dropdown__options');
      if (option && list) {
        const top=option.offsetTop-list.offsetTop;
        if(top<list.scrollTop) list.scrollTop=top;
        else if(top+option.offsetHeight>list.scrollTop+list.clientHeight) list.scrollTop=top+option.offsetHeight-list.clientHeight;
      }
    });
  }

  private focusTrigger(): void {
    requestAnimationFrame(() => {
      this.elementRef.nativeElement
        .querySelector<HTMLButtonElement>(
          '.dropdown__trigger',
        )
        ?.focus();
    });
  }

  private showMenu(): void {
    const menu=this.menu()?.nativeElement;
    const trigger=this.elementRef.nativeElement.querySelector<HTMLButtonElement>('.dropdown__trigger');
    if (!this.isOpen() || !menu || !trigger) return;
    menu.style.direction=this.config().direction || getComputedStyle(trigger).direction;
    if (typeof menu.showPopover==='function') menu.showPopover();
    else {
      this.portalParent=menu.parentNode ?? undefined; this.portalSibling=menu.nextSibling;
      (trigger.closest('dialog[open]') || document.body).append(menu);
      menu.classList.add('dropdown__menu--fallback');
      // A body portal must clear existing application dialog stacking contexts.
      let layer=Number.parseInt(getComputedStyle(menu).zIndex) || 0;
      for(let ancestor=trigger.parentElement;ancestor;ancestor=ancestor.parentElement){
        const ancestorLayer=Number.parseInt(getComputedStyle(ancestor).zIndex);
        if(Number.isFinite(ancestorLayer)) layer=Math.max(layer,ancestorLayer+1);
      }
      menu.style.zIndex=String(layer);
    }
    document.addEventListener('scroll',this.scrollListener,true);
    this.positionMenu();
    if (this.config().search?.enabled) menu.querySelector<HTMLInputElement>('input')?.focus({preventScroll:true});
    else if (this.activeOptionIndex()>=0) this.focusActiveOption();
  }
  private positionMenu(): void {
    const menu=this.menu()?.nativeElement;
    const trigger=this.elementRef.nativeElement.querySelector<HTMLElement>('.dropdown__trigger');
    if (!this.isOpen() || !menu || !trigger) return;
    const rect=trigger.getBoundingClientRect(), viewport=document.documentElement.clientWidth;
    if (rect.bottom<=0 || rect.top>=innerHeight || rect.right<=0 || rect.left>=viewport) {this.close();return;}
    const gap=parseFloat(getComputedStyle(menu).getPropertyValue('--dw-dd-popup-gap'));
    menu.style.width=this.toCssDimension(this.config().dimensions?.menuWidth) || 'max-content';
    menu.style.minWidth=Math.min(rect.width,Math.max(0,viewport-gap*2))+'px';
    menu.style.maxWidth=Math.max(0,viewport-gap*2)+'px';
    menu.style.maxHeight=this.menuMaxHeight() || 'calc(var(--dw-control-md) * 7)';
    const below=innerHeight-rect.bottom-gap*2,above=rect.top-gap*2;
    const down=below>=menu.getBoundingClientRect().height || below>=above;
    menu.style.maxHeight=`min(${menu.style.maxHeight}, ${Math.max(0,down?below:above)}px)`;
    const size=menu.getBoundingClientRect();
    const left=getComputedStyle(menu).direction==='rtl'?rect.right-size.width:rect.left;
    menu.style.left=Math.max(gap,Math.min(left,viewport-size.width-gap))+'px';
    menu.style.top=(down?rect.bottom+gap:Math.max(gap,rect.top-gap-size.height))+'px';
  }
  private restorePortal(): void {
    const menu=this.menu()?.nativeElement;
    if(menu && this.portalParent) this.portalParent.insertBefore(menu,this.portalSibling ?? null);
    this.portalParent=undefined; this.portalSibling=undefined;
  }
  @HostListener('window:resize') onResize():void { this.positionMenu(); }
  @HostListener('document:pointerdown',['$event']) onOutside(event:PointerEvent):void { this.handleDocumentClick(event); }
  ngOnDestroy():void { this.isOpen.set(false); clearTimeout(this.pending); document.removeEventListener('scroll',this.scrollListener,true); this.restorePortal(); }
}
