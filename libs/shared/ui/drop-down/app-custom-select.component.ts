import { ChangeDetectionStrategy, Component, AfterViewInit, inject, Injector, ElementRef, EventEmitter, forwardRef, Input, Output, ViewChild } from '@angular/core';
import { FormsModule, ControlValueAccessor, NG_VALUE_ACCESSOR, NgControl } from '@angular/forms';
import { DropdownComponent } from './dropdown.component';
import { DropdownConfig, DropdownOption } from './dropdown.models';
import { IconName } from './dropdown-icon.component';
type Opt = string | DropdownOption<unknown>;
@Component({selector:'app-custom-select',standalone:true,imports:[DropdownComponent,FormsModule],
 template:`<app-dropdown [config]="resolvedConfig" [ngModel]="value" [ngModelOptions]="{standalone:true}"
 (ngModelChange)="changed($event)" (opened)="opened.emit()" (closed)="touched(); closed.emit()" />`,
 providers:[{provide:NG_VALUE_ACCESSOR,useExisting:forwardRef(()=>CustomSelectComponent),multi:true}],
 changeDetection:ChangeDetectionStrategy.Eager,
 host:{'(focusout)':'touched()'},
 styles:':host {display:block;min-inline-size:0;max-inline-size:100%}'})
export class CustomSelectComponent implements ControlValueAccessor, AfterViewInit {
 private readonly injector=inject(Injector);
 private readonly host=inject<ElementRef<HTMLElement>>(ElementRef);
 private controlState:NgControl|null=null;
 ngAfterViewInit(){this.controlState=this.injector.get(NgControl,null);}
 @Input() options: Opt[]=[]; @Input() placeholder='اختر…'; @Input() searchable=false;
 private inputDisabled=false;
 @Input() set disabled(value:boolean){this.inputDisabled=value;if(value)this.control?.close();}
 get disabled(){return this.inputDisabled;} @Input() loading=false; @Input() required=false; @Input() invalid=false;
 @Input() emptyText='لا نتائج'; @Input() triggerIcon?:IconName; @Input() size:'sm'|'md'|'lg'='lg';
 @Input() config?:DropdownConfig<object,unknown>;
 @Output() opened=new EventEmitter<void>(); @Output() closed=new EventEmitter<void>();
 @ViewChild(DropdownComponent) control?:DropdownComponent<object,unknown>;
 value:unknown=null; private formDisabled=false; private onChange?:(value:unknown)=>void; private onTouched?:()=>void;
 get open(){return this.control?.isOpen() ?? false;}
 get query(){return this.control?.searchTerm() ?? '';}
 get resolvedConfig():DropdownConfig<object,unknown> {
  return {...this.config,type:this.config?.type || 'select',
   options:this.config?.options || this.options.map(o=>typeof o==='string'?{label:o,value:o}:o),
   placeholder:this.config?.placeholder ?? this.placeholder,
   triggerAriaLabel:this.config?.triggerAriaLabel || this.host.nativeElement.closest('.form-group,.field,.formRow,.f')?.querySelector('label,.lbl,.formLabel,span')?.textContent?.trim() || this.placeholder,
   search:this.config?.search || {enabled:this.searchable,placeholder:'ابحث...'},
   disabled:this.disabled || this.formDisabled || this.config?.disabled,
   loading:this.loading || this.config?.loading, required:this.required || this.config?.required,
   invalid:this.invalid || this.config?.invalid || !!(this.controlState?.invalid && this.controlState?.touched),
   emptyMessage:this.config?.emptyMessage ?? this.emptyText,
   triggerIcon:this.config?.triggerIcon ?? this.triggerIcon,
   size:this.config?.size ?? this.size,
   dimensions:this.config?.dimensions || {fullWidth:true}};
 }
 changed(value:unknown){this.value=value;this.onChange?.(value);}
 touched(){this.onTouched?.();}
 writeValue(value:unknown){this.value=value;}
 registerOnChange(fn:(value:unknown)=>void){this.onChange=fn;}
 registerOnTouched(fn:()=>void){this.onTouched=fn;}
 setDisabledState(value:boolean){this.formDisabled=value;if(value)this.control?.close();}
 select(option:Opt){if(!this.disabled && !this.formDisabled)this.control?.selectOption(typeof option==='string'?{label:option,value:option}:option);}
}
