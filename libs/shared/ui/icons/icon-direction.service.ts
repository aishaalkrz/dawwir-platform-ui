import { DOCUMENT } from '@angular/common';
import { Injectable, inject } from '@angular/core';

/** One observer for directional icons; CSS direction and local overrides are authoritative. */
@Injectable({providedIn:'root'})
export class IconDirectionService {
 private readonly document=inject(DOCUMENT);
 private readonly hosts=new Map<HTMLElement,(rtl:boolean)=>void>();
 private observer?:MutationObserver;
 private frame=0;
 private readonly refresh=()=>{
  const win=this.document.defaultView;
  if(!win || this.frame) return;
  this.frame=win.requestAnimationFrame(()=>{this.frame=0;for(const [host,update] of this.hosts) if(host.isConnected) update(win.getComputedStyle(host).direction==='rtl');});
 };
 watch(host:HTMLElement,update:(rtl:boolean)=>void):()=>void {
  const win=this.document.defaultView;
  if(!win) return ()=>undefined;
  this.hosts.set(host,update);
  update(win.getComputedStyle(host).direction==='rtl');
  if(!this.observer){
   this.observer=new MutationObserver(records=>{
    if(records.some(record=>Array.from(this.hosts.keys()).some(icon=>record.target===icon || record.target.contains(icon)))) this.refresh();
   });
   this.observer.observe(this.document.documentElement,{subtree:true,childList:true,attributes:true,attributeFilter:['dir','class','style']});
   win.addEventListener('resize',this.refresh,{passive:true});
  }
  return ()=>{
   this.hosts.delete(host);
   if(!this.hosts.size){this.observer?.disconnect();this.observer=undefined;win.removeEventListener('resize',this.refresh);win.cancelAnimationFrame(this.frame);this.frame=0;}
  };
 }
}
