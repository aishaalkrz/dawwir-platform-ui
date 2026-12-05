import { IconDirectionService } from './icon-direction.service';
import { ChangeDetectionStrategy, Component, computed, inject, input, signal, ElementRef, afterRenderEffect } from '@angular/core';
import { DOCUMENT } from '@angular/common';
import { ICON_COLORS, IconColor } from './icon-colors';
import { ICONS, IconName } from './icons';
import { ICON_SIZES, IconDimension, IconSize } from './icon.models';

// Almohtaref's input/size/color/accessibility contract, using static masks rather
// than trusted HTML. app-dropdown-icon preserves the accepted dropdown markup.
@Component({
 selector: 'app-icon, app-dropdown-icon', standalone: true,
 changeDetection: ChangeDetectionStrategy.OnPush, template: '', styleUrl: './icon.component.scss',
 host: {
  '[style.--icon-size]': 'resolvedSize()', '[style.--icon-mobile-size]': 'resolvedMobileSize()',
  '[style.color]': "color() === 'current' ? null : resolvedColor()", '[style.mask-image]': 'mask()', '[style.-webkit-mask-image]': 'mask()',
  '[attr.role]': "ariaLabel() ? 'img' : null", '[attr.aria-label]': 'ariaLabel()',
  '[attr.aria-hidden]': "ariaLabel() ? null : 'true'", '[class.icon--directional]': 'directional()', '[style.scale]': "directional() && rtl() ? '-1 1' : null",
 },
})
export class IconComponent {
 private readonly direction=inject(IconDirectionService);
 private readonly element=inject<ElementRef<HTMLElement>>(ElementRef);
 readonly rtl=signal(false);
 constructor(){afterRenderEffect(onCleanup=>{if(this.directional()) onCleanup(this.direction.watch(this.element.nativeElement,value=>this.rtl.set(value)));});}
 readonly name = input.required<IconName>();
 readonly size = input<IconDimension>('2xl');
 readonly mobileSize = input<IconSize | null>(null);
 readonly color = input<IconColor>('current');
 readonly ariaLabel = input<string | null>(null);
 readonly resolvedSize = computed(() => { const value = this.size(); return typeof value === 'number' ? `${value}px` : (ICON_SIZES[value as IconSize] ?? value); });
 readonly resolvedMobileSize = computed(() => { const value = this.mobileSize(); return value ? ICON_SIZES[value] : this.resolvedSize(); });
 readonly resolvedColor = computed(() => ICON_COLORS[this.color()]);
 private readonly document = inject(DOCUMENT);
 readonly mask = computed(() => Object.hasOwn(ICONS, this.name()) ? `url("${new URL(ICONS[this.name()], this.document.baseURI).href}")` : 'none');
 readonly directional = computed(() => ['chevronLeft', 'chevronRight', 'send'].includes(this.name()));
}
