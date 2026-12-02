interface VisualWindow721 extends Window {ng:{getComponent(element:Element):unknown;applyChanges(component:unknown):void}}
interface VisualParent721 {step:number; form:{get(key:string):{setValue(value:unknown):void}}}
interface VisualAdapter721 {config:Record<string,unknown>}
describe('DW-7.2.1 actual reference versus Dawwir visual structure',()=>{
 const states=['closed','open-non-searchable','open-searchable','search-results','selected','hovered','sorting-icon','disabled','invalid','mobile'];
 for(const state of states)it(`compares ${state} with the actual source component`,()=>{
  const mobile=state==='mobile';cy.viewport(mobile?320:800,700);
  let reference:Record<string,string>;
  cy.origin('http://127.0.0.1:4317',{args:{state,mobile}},({state,mobile})=>{
   cy.visit('/');cy.get('lib-dropdown').first().then(host=>{
    const w=host[0].ownerDocument.defaultView! as unknown as {ng:{getComponent(e:Element):unknown;applyChanges(c:unknown):void}};
    const parent=w.ng.getComponent(host[0].ownerDocument.querySelector('app-dropdown-showcase')!) as {singleSelectConfig:unknown;singleControl:{setValue(v:unknown):void}};
    parent.singleSelectConfig={type:'select',direction:'rtl',size:'md',label:'الفئة',placeholder:'اختر الفئة',options:[{label:'اللابتوبات',value:1},{label:'الهواتف',value:2},{label:'الإكسسوارات',value:3}],search:{enabled:['open-searchable','search-results'].includes(state),placeholder:'ابحث عن فئة...'},clearable:true,disabled:state==='disabled',triggerIcon:state==='sorting-icon'?'sort':undefined,dimensions:{fullWidth:true,height:48,menuWidth:mobile?280:360,menuMaxHeight:280}};
    if(state==='selected')parent.singleControl.setValue(2);
    w.ng.applyChanges(parent);
    host[0].ownerDocument.querySelector<HTMLElement>('app-dropdown-showcase')!.style.visibility='hidden';
    host[0].style.cssText=`visibility:visible;position:fixed;top:60px;left:${mobile?20:100}px;width:${mobile?280:360}px;z-index:10000`;
   });
   cy.get('lib-dropdown').first().as('widget');
   if(!['closed','disabled','invalid'].includes(state))cy.get('@widget').find('.dropdown__trigger').click();
   if(state==='search-results')cy.get('.dropdown__search-input').type('الهوا');
   if(state==='hovered')cy.get('.dropdown__option').eq(1).then(el=>{
    return Cypress.automation('remote:debugger:protocol',{command:'DOM.enable'}).then(()=>Cypress.automation('remote:debugger:protocol',{command:'DOM.getFlattenedDocument',params:{depth:-1,pierce:true}})).then((doc:{nodes:{nodeId:number;localName:string;attributes?:string[]}[]})=>{
     const options=doc.nodes.filter(n=>n.localName==='button' && n.attributes?.some(a=>a.split(' ').includes('dropdown__option')));
     expect(options.length,'live dropdown option nodes').to.be.greaterThan(1);
     return Cypress.automation('remote:debugger:protocol',{command:'CSS.enable'}).then(()=>Cypress.automation('remote:debugger:protocol',{command:'CSS.forcePseudoState',params:{nodeId:options[1].nodeId,forcedPseudoClasses:['hover']}}));
    });
   });
   if(!['closed','disabled','invalid'].includes(state)) cy.get('.dropdown__menu').should('be.visible').then(menu=>Promise.all(menu[0].getAnimations().map(animation=>animation.finished)));
   cy.document().then(d=>d.fonts.ready);cy.screenshot('reference-'+state,{capture:'viewport'});
   cy.get('@widget').find('.dropdown__trigger').then(button=>{const s=getComputedStyle(button[0]);const d=button[0].ownerDocument,menu=d.querySelector<HTMLElement>('.dropdown__menu'),list=d.querySelector<HTMLElement>('.dropdown__options'),option=d.querySelector<HTMLElement>('.dropdown__option');return {radius:s.borderRadius,paddingStart:s.paddingInlineStart,paddingEnd:s.paddingInlineEnd,fontSize:s.fontSize,height:s.height,menuRadius:menu?getComputedStyle(menu).borderRadius:'',menuShadow:menu?getComputedStyle(menu).boxShadow:'',listPadding:list?getComputedStyle(list).padding:'',optionHeight:option?option.getBoundingClientRect().height.toFixed(2):'',optionPadding:option?getComputedStyle(option).padding:''};});
  }).then(metrics=>{reference=metrics as Record<string,string>;});
  cy.intercept('https://localhost:7160/**',{statusCode:503,body:{}});cy.intercept('**/api/**',{data:[],items:[]});cy.intercept('**/hubs/**',{statusCode:503,body:{}});
  cy.visit('/company-register');
  cy.window().then(w=>{const p=(w as unknown as VisualWindow721).ng.getComponent(w.document.querySelector('app-company-register-form')!) as VisualParent721;p.step=2;(w as unknown as VisualWindow721).ng.applyChanges(p);});
  cy.get('app-custom-select').first().then(host=>{
   const w=host[0].ownerDocument.defaultView! as unknown as VisualWindow721;
   const c=w.ng.getComponent(host[0]) as VisualAdapter721;
   c.config={type:'select',direction:'rtl',size:'md',label:'الفئة',placeholder:'اختر الفئة',options:[{label:'اللابتوبات',value:1},{label:'الهواتف',value:2},{label:'الإكسسوارات',value:3}],search:{enabled:['open-searchable','search-results'].includes(state),placeholder:'ابحث عن فئة...'},clearable:true,disabled:state==='disabled',invalid:state==='invalid',triggerIcon:state==='sorting-icon'?'sort':undefined,dimensions:{fullWidth:true,height:48,menuWidth:mobile?280:360,menuMaxHeight:280}};
   if(state==='selected'){const p=w.ng.getComponent(host[0].ownerDocument.querySelector('app-company-register-form')!) as VisualParent721;p.form.get('industry').setValue(2);}
   host[0].ownerDocument.querySelector<HTMLElement>('app-root')!.style.visibility='hidden';host[0].style.cssText=`visibility:visible;position:fixed;top:60px;left:${mobile?20:100}px;width:${mobile?280:360}px;z-index:10000`;
   w.ng.applyChanges(c);
  });
  cy.get('app-custom-select').first().as('widget');
  if(!['closed','disabled','invalid'].includes(state))cy.get('@widget').find('.dropdown__trigger').click();
  if(state==='search-results')cy.get('.dropdown__search-input').type('الهوا');
  if(state==='hovered')cy.get('.dropdown__option').eq(1).then(()=>{
   return Cypress.automation('remote:debugger:protocol',{command:'DOM.enable'}).then(()=>Cypress.automation('remote:debugger:protocol',{command:'DOM.getFlattenedDocument',params:{depth:-1,pierce:true}})).then((doc:{nodes:{nodeId:number;localName:string;attributes?:string[]}[]})=>{
     const options=doc.nodes.filter(n=>n.localName==='button' && n.attributes?.some(a=>a.split(' ').includes('dropdown__option')));
     expect(options.length,'live dropdown option nodes').to.be.greaterThan(1);
     return Cypress.automation('remote:debugger:protocol',{command:'CSS.enable'}).then(()=>Cypress.automation('remote:debugger:protocol',{command:'CSS.forcePseudoState',params:{nodeId:options[1].nodeId,forcedPseudoClasses:['hover']}}));
    });
  });
  if(state !== 'selected') cy.get('@widget').find('.dropdown__clear').should('not.exist');
  if(!['closed','disabled','invalid'].includes(state)) cy.get('.dropdown__menu').should('be.visible').then(menu=>Promise.all(menu[0].getAnimations().map(animation=>animation.finished)));
  cy.document().then(d=>d.fonts.ready);cy.screenshot('dawwir-'+state,{capture:'viewport'});
  cy.get('@widget').find('.dropdown__trigger').then(button=>{const s=getComputedStyle(button[0]);const d=button[0].ownerDocument,menu=d.querySelector<HTMLElement>('.dropdown__menu'),list=d.querySelector<HTMLElement>('.dropdown__options'),option=d.querySelector<HTMLElement>('.dropdown__option');expect({radius:s.borderRadius,paddingStart:s.paddingInlineStart,paddingEnd:s.paddingInlineEnd,fontSize:s.fontSize,height:s.height,menuRadius:menu?getComputedStyle(menu).borderRadius:'',menuShadow:menu?getComputedStyle(menu).boxShadow:'',listPadding:list?getComputedStyle(list).padding:'',optionHeight:option?option.getBoundingClientRect().height.toFixed(2):'',optionPadding:option?getComputedStyle(option).padding:''}).to.deep.equal(reference);expect(s.fontFamily).to.contain('Tajawal');});
 });
});
