import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
export type IconName = 'chevronDown' | 'check' | 'close' | 'sort' | 'search';
export type IconColor = string;
export type IconDimension = string | number;
// Original static SVG geometry is served once as cached masks; no trusted HTML or icon package.
@Component({selector:'app-dropdown-icon',standalone:true,changeDetection:ChangeDetectionStrategy.OnPush,
 template:'',host:{'aria-hidden':'true','[style.inline-size]':'resolvedSize()','[style.block-size]':'resolvedSize()',
 '[style.color]':'resolvedColor()','[style.mask-image]':'mask()','[style.-webkit-mask-image]':'mask()'},
 styles:':host {display:inline-block;flex-shrink:0;line-height:0;background-color:currentColor;mask-size:contain;mask-repeat:no-repeat;mask-position:center;-webkit-mask-size:contain;-webkit-mask-repeat:no-repeat;-webkit-mask-position:center}'})
export class IconComponent {
 readonly name=input.required<IconName>(); readonly size=input<IconDimension>('md'); readonly color=input<IconColor>('current');
 readonly mask=computed(()=>{const names:readonly string[]=['chevronDown','check','close','sort','search'];return names.includes(this.name()) ? 'url("/icons/dropdown/'+this.name()+'.svg")' : null;});
 readonly resolvedSize=computed(()=>typeof this.size()==='number' ? this.size()+'px' : ({xs:'var(--dw-font-xs)',sm:'var(--dw-space-4)',md:'var(--dw-font-lg)',lg:'var(--dw-space-5)'} as Record<string,string>)[this.size()] || this.size());
 readonly resolvedColor=computed(()=>({current:'currentColor',muted:'var(--dw-color-muted)',primary:'var(--dw-color-primary)',secondary:'var(--dw-color-secondary)',success:'var(--dw-color-success)',danger:'var(--dw-color-danger)',warning:'var(--dw-color-warning)'} as Record<string,string>)[this.color()] || this.color());
}
