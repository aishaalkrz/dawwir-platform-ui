export {};
interface Debug721 extends Window {ng:{getComponent(element:Element):unknown;applyChanges(component:unknown):void}}
interface Field721 {value:unknown;setValue(value:unknown):void}
interface FormConsumer721 {jobForm:{get(key:string):Field721};form:{get(key:string):Field721};loading:boolean}
function consumer721<T extends object>(selector:string):Cypress.Chainable<T>{return cy.get(selector).then(el=>{const w=el[0].ownerDocument.defaultView! as unknown as Debug721;return w.ng.getComponent(el[0]) as T;}) as Cypress.Chainable<T>;}
function session721(w:Window){w.sessionStorage.setItem('authToken',`${btoa('{}')}.${btoa(JSON.stringify({sub:'987654',exp:Math.floor(Date.now()/1000)+600}))}.fixture`);w.sessionStorage.setItem('roles',JSON.stringify([{roleName:'User',roleScope:'System'},{roleName:'Admin',roleScope:'System'},{roleName:'Owner',roleScope:'Company',companyId:987654}]));}
describe('DW-7.3 shared icon rendering (mocked HTTP only)',()=>{
 beforeEach(()=>{
  cy.intercept('https://localhost:7160/**',{statusCode:503,body:{}});
  cy.intercept('**/api/**',{data:[],items:[],totalCount:0});cy.intercept('**/hubs/**',{statusCode:503,body:{}});
  cy.intercept('GET','**/api/notifications*',[]);
  cy.intercept('GET','**/api/profiles/me',{data:{userId:987654,fullName:'Synthetic profile',skills:[],languages:[],employmentStatus:'Not Set'}});
  cy.intercept('GET','**/api/companie/987654',{data:{companyId:987654,companyName:'Synthetic company',sizeRange:'1-10'}});
  cy.intercept('GET','**/api/companie/987654/roles',{data:[{id:987655,name:'HR',scope:'Company'}]});
  cy.intercept('GET','**/api/jobs/987655',{data:{jobId:987655,title:'Synthetic job',jobType:'Full Time',jobStatus:'Open',educationLevel:'Bachelor',experienceLevel:'Entry Level',locationCountry:'سوريا',locationState:'دمشق',skills:[],categories:[]}});
 });


 function renderedIcons(){
  cy.get('app-icon:visible, app-dropdown-icon:visible').should('have.length.greaterThan',0).each(icon=>{
   const el=icon[0],s=el.ownerDocument.defaultView!.getComputedStyle(el),r=el.getBoundingClientRect();
   expect(r.width,'nonzero icon width').to.be.greaterThan(0);expect(r.height,'nonzero icon height').to.be.greaterThan(0);
   expect(s.maskImage,'static asset mask').to.contain('/icons/ui/');expect(s.pointerEvents).to.equal('none');
   expect(el.getAttribute('aria-hidden'),'decorative icon').to.equal('true');
   expect(el.querySelector('svg,script,img'),'no unsafe HTML renderer').to.equal(null);
  });
 }
 for(const [label,route] of [['public','/'],['job-seeker','/user/987654/dashboard/control-panel'],['company','/company/987654/dashboard/team'],['administrator','/admin/users']] as const){
  it(`renders ${label} icons at mobile and desktop sizes without missing masks`,()=>{
   cy.viewport(1366,900);cy.visit(route,{onBeforeLoad:session721});renderedIcons();
   cy.screenshot(`dw73-${label}-desktop`,{capture:'viewport'});cy.viewport(390,844);renderedIcons();
   cy.screenshot(`dw73-${label}-mobile`,{capture:'viewport'});
   if(label !== 'public'){
    cy.viewport(1366,900);cy.get('.dashSide').then(side=>{if(side.attr('data-state')!=='compact')cy.get('.dashSide__pinBtn').click();});
    cy.get('.dashSide__railItem:visible app-icon').each(icon=>{const el=icon[0],w=el.ownerDocument.defaultView!;const expected=el.closest('.dashSide__railItem--active') && label==='administrator'?'rgb(0, 52, 167)':'rgb(255, 255, 255)';expect(w.getComputedStyle(el).color,'compact navigation contrast').to.equal(expected);});
    if(label!=='administrator'){cy.get('.dashHeader__accountBtn').click();cy.location('pathname').should('equal',label==='company'?'/company/home':'/user/home');}
   }

  });
 }
 it('preserves login controls, password visibility keyboard behavior and brand artwork',()=>{cy.visit('/login');cy.get('input[type=password]').should('be.visible');cy.get('button[type=submit]').should('be.visible');cy.get('img').should('have.length.greaterThan',0);renderedIcons();cy.get('button[aria-label="إظهار كلمة المرور"]').click();cy.get('input[formcontrolname=password]').should('have.attr','type','text');cy.get('button[aria-label="إخفاء كلمة المرور"]').focus().should('be.focused').type(' ');cy.get('input[formcontrolname=password]').should('have.attr','type','password');});
 function registration(){cy.visit('/company-register');consumer721<{step:number}>('app-company-register-form').then(c=>{c.step=2;cy.window().then(w=>(w as unknown as Debug721).ng.applyChanges(c));});}
 function config(value:unknown){consumer721<{config:unknown}>('app-custom-select[formcontrolname=industry]').then(c=>{c.config=value;cy.window().then(w=>(w as unknown as Debug721).ng.applyChanges(c));});}
 it('resolves the source size scale and Dawwir semantic colors without changing dropdown check spacing',()=>{
  cy.viewport(1366,900);registration();
  for(const [size,pixels] of [['xs',12],['sm',14],['md',16],['lg',18],['xl',20],['2xl',24],['3xl',28],['4xl',32],['5xl',40],['6xl',48],['7xl',64]] as const){
   // Numeric dimensions avoid the legacy dropdown size mapping; standalone presets share these CSS variables.
   config({triggerIcon:'search',triggerIconSize:pixels,triggerIconColor:'primary'});
   cy.get('app-custom-select[formcontrolname=industry] .dropdown__trigger-icon').should(icon=>{const s=icon[0].ownerDocument.defaultView!.getComputedStyle(icon[0]);expect(parseFloat(s.width),size).to.equal(pixels);expect(s.color).to.equal('rgb(0, 52, 167)');});
  }
  cy.get('app-custom-select[formcontrolname=industry] .dropdown__trigger').click();cy.get('.dropdown__option').first().click();
  cy.get('app-custom-select[formcontrolname=industry] .dropdown__trigger').click();
  cy.get('.dropdown__selected-indicator app-dropdown-icon').should(icon=>expect(icon[0].getBoundingClientRect().width).to.equal(18));
 });
 it('mirrors only directional geometry in RTL and rejects unknown icon paths',()=>{
  registration();config({triggerIcon:'chevronLeft'});
  const selector='app-custom-select[formcontrolname=industry]';
  cy.get(selector).invoke('attr','dir','rtl');cy.get(selector+' .dropdown__trigger-icon').should(icon=>expect(icon[0].ownerDocument.defaultView!.getComputedStyle(icon[0]).transform).to.equal('matrix(-1, 0, 0, 1, 0, 0)'));
  cy.get(selector).invoke('attr','dir','ltr');cy.get(selector+' .dropdown__trigger-icon').should(icon=>expect(icon[0].ownerDocument.defaultView!.getComputedStyle(icon[0]).transform).to.equal('none'));
  config({triggerIcon:'search'});cy.get(selector).invoke('attr','dir','rtl');cy.get(selector+' .dropdown__trigger-icon').should(icon=>expect(icon[0].ownerDocument.defaultView!.getComputedStyle(icon[0]).transform).to.equal('none'));
  config({triggerIcon:'../../untrusted.svg'});cy.get(selector+' .dropdown__trigger-icon').should(icon=>expect(icon[0].ownerDocument.defaultView!.getComputedStyle(icon[0]).maskImage).to.equal('none'));
 });

 it('loads only safe same-origin static SVG artwork for every registered name',()=>{
  cy.readFile('libs/shared/ui/icons/icons.ts').then((source:string)=>{
   const names=JSON.parse(source.match(/ICON_NAMES = (\[[^;]+\]) as const/)![1]) as string[];
   for(const name of names)cy.request('/icons/ui/'+name+'.svg').then(response=>{
    expect(response.status).to.equal(200);cy.window().then(w=>{
     const Parser=w.DOMParser;const xml=new Parser().parseFromString(response.body,'image/svg+xml');
     expect(xml.querySelector('parsererror,script,foreignObject,image,use'),name).to.equal(null);
     expect(xml.documentElement.localName).to.equal('svg');expect(xml.documentElement.hasAttribute('viewBox')).to.equal(true);
     expect(/(?:fill|stroke)=["'](?:#|rgb)/i.test(response.body),'no hardcoded SVG colors').to.equal(false);
    });
   });
  });
 });

 it('uses central status and close icons while preserving toast delivery and dismissal',()=>{
  cy.visit('/forget-password');
  type Kind='success'|'error'|'warning'|'info';
  consumer721<{notify:Record<Kind,(message:string,title:string,options:object)=>void>}>('app-forgot-password').then(c=>{
   for(const kind of ['success','error','warning','info'] as const)c.notify[kind]('Synthetic '+kind,'',{timeOut:0,disableTimeOut:true});
  });
  cy.get('.toast-status-icon').should('have.length',4);
  for(const [kind,name] of [['success','check'],['error','close'],['warning','warning'],['info','info']] as const){
   cy.get('.toast-'+kind).should('have.css','background-image','none');
   cy.get('.toast-'+kind+' .toast-status-icon').should(icon=>expect(icon[0].ownerDocument.defaultView!.getComputedStyle(icon[0]).maskImage).to.contain('/icons/ui/'+name+'.svg'));
   cy.get('.toast-'+kind+' .toast-close-button').should('have.attr','aria-label','Close').click();
  }
  cy.get('.ngx-toastr').should('not.exist');
 });

 it('preserves host CSS state colors and metadata icon alignment on company cards',()=>{
  cy.viewport(1366,900);cy.visit('/user/companies',{onBeforeLoad:session721});
  consumer721<{companies:{set(value:unknown[]):void};loading:{set(value:boolean):void};error:{set(value:null):void}}>('app-list-copmany').then(c=>{
   c.companies.set([{companyId:987654,companyName:'Synthetic company',logoUrl:null,averageRating:2,totalReviews:3,industry:'Technology',locationCountry:'Syria',locationState:'Damascus'}]);c.loading.set(false);c.error.set(null);
  });
  cy.get('.company-card__rating app-icon.is-filled').should('have.length',2).and('have.css','color','rgb(251, 191, 36)');
  cy.get('.company-card__rating app-icon.is-empty').should('have.length',3).and('have.css','color','rgb(229, 231, 235)');
  cy.get('.company-card__subtitle app-icon').should(icon=>{const r=icon[0].getBoundingClientRect();expect(r.width).to.equal(14);expect(r.height).to.equal(14);});
 });
});
