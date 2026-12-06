export {};
interface Debug721 extends Window {ng:{getComponent(element:Element):unknown;applyChanges(component:unknown):void}}
interface Field721 {value:unknown;setValue(value:unknown):void}
interface FormConsumer721 {jobForm:{get(key:string):Field721};form:{get(key:string):Field721};loading:boolean}
function consumer721<T extends object>(selector:string):Cypress.Chainable<T>{return cy.get(selector).then(el=>{const w=el[0].ownerDocument.defaultView! as unknown as Debug721;return w.ng.getComponent(el[0]) as T;}) as Cypress.Chainable<T>;}
function session721(w:Window){w.sessionStorage.setItem('authToken',`${btoa('{}')}.${btoa(JSON.stringify({sub:'987654',exp:Math.floor(Date.now()/1000)+600}))}.fixture`);w.sessionStorage.setItem('roles',JSON.stringify([{roleName:'User',roleScope:'System'},{roleName:'Admin',roleScope:'System'},{roleName:'Owner',roleScope:'Company',companyId:987654}]));}
describe('DW-7.3.1 semantic icons on actual layouts (mocked HTTP only)',()=>{
 beforeEach(()=>{
  cy.intercept('https://localhost:7160/**',{statusCode:503,body:{}});
  cy.intercept('**/api/**',{data:[],items:[],totalCount:0});cy.intercept('**/hubs/**',{statusCode:503,body:{}});
  cy.intercept('GET','**/api/notifications*',[]);
  cy.intercept('GET','**/api/orders/me/summaries',[]);
  cy.intercept('GET','**/api/profiles/me',{data:{userId:987654,fullName:'Synthetic profile',skills:[],languages:[],employmentStatus:'Not Set'}});
  cy.intercept('GET','**/api/companie/987654',{data:{companyId:987654,companyName:'Synthetic company',sizeRange:'1-10'}});
  cy.intercept('GET','**/api/companie/987654/roles',{data:[{id:987655,name:'HR',scope:'Company'}]});
  cy.intercept('GET','**/api/jobs/987655',{data:{jobId:987655,title:'Synthetic job',jobType:'Full Time',jobStatus:'Open',educationLevel:'Bachelor',experienceLevel:'Entry Level',locationCountry:'سوريا',locationState:'دمشق',skills:[],categories:[]}});
 });



 const secondary='rgb(27, 87, 170)',primary='rgb(0, 52, 167)';
 it('uses consistent semantic job metadata icons and preserves country flags without emoji',()=>{
  cy.intercept('GET','**/api/jobs/latest*',{data:[{jobId:987655,title:'Synthetic job',companyName:'Synthetic company',locationCity:'Damascus',jobType:'Full-Time',jobStatus:'Open',isRemote:true,postedAt:'2026-12-01',salaryMin:100,salaryMax:200,experienceLevel:'Entry'}]}).as('latest');cy.visit('/');cy.wait('@latest');
  cy.get('.job-card .company app-icon').should('have.css','color',secondary);
  cy.get('.job-card .job-meta img').should('have.attr','src','/icons/Asia.svg');
  cy.get('.job-card .job-tags').should(el=>expect(/[🏠🏢]/u.test(el.text())).to.equal(false));
  cy.get('.job-card app-icon').each(icon=>{const r=icon[0].getBoundingClientRect();expect(r.width).to.equal(16);expect(r.height).to.equal(16);});
  for(const width of [390,768,1366]){cy.viewport(width,900);cy.get('.job-card').first().scrollIntoView();cy.get('.job-card app-icon').each(icon=>{const r=icon[0].getBoundingClientRect();expect(r.width).to.equal(16);expect(r.height).to.equal(16);});cy.screenshot('dw731-job-card-'+width,{capture:'viewport'});}
 });
 it('uses inverse website and recognizable social icons on the real blue footer',()=>{
  cy.visit('/');cy.get('.contact-us__social app-icon').should('have.length',4).each(icon=>{expect(icon[0].ownerDocument.defaultView!.getComputedStyle(icon[0]).color).to.equal('rgb(255, 255, 255)');expect(icon[0].getBoundingClientRect().width).to.equal(20);expect(icon[0].getBoundingClientRect().height).to.equal(20);});
  cy.get('.contact-us__social').scrollIntoView();cy.screenshot('dw731-footer',{capture:'viewport'});
 });
 it('uses primary account icons with equal dimensions and correct back direction from CSS RTL',()=>{
  cy.visit('/register');cy.get('.option-card app-icon').should('have.length',2).each(icon=>{const s=icon[0].ownerDocument.defaultView!.getComputedStyle(icon[0]);expect(s.color).to.equal(primary);expect(icon[0].getBoundingClientRect().width).to.equal(48);});
  cy.get('.back-btn app-icon').should(icon=>{const w=icon[0].ownerDocument.defaultView!;expect(w.getComputedStyle(icon[0]).direction).to.equal('rtl');expect(w.getComputedStyle(icon[0]).scale).to.equal('-1 1');});
  cy.screenshot('dw731-register',{capture:'viewport'});
 });
 it('responds to effective local CSS and attribute direction without mirroring non-directional icons',()=>{
  cy.visit('/register');
  for(const direction of ['ltr','rtl'] as const){
   cy.get('.card-header').invoke('css','direction',direction);
   cy.get('.back-btn app-icon').should(icon=>{const s=icon[0].ownerDocument.defaultView!.getComputedStyle(icon[0]);expect(s.direction).to.equal(direction);expect(s.scale).to.equal(direction==='rtl'?'-1 1':'none');expect(s.transform).to.equal('none');});
   cy.get('.option-card app-icon').each(icon=>expect(icon[0].ownerDocument.defaultView!.getComputedStyle(icon[0]).scale).to.equal('none'));
  }
 });

 it('follows document RTL/LTR when no local direction is declared',()=>{
  cy.visit('/register');cy.get('.card-header').invoke('removeAttr','dir');
  for(const direction of ['rtl','ltr'] as const){
   cy.document().then(d=>{d.documentElement.dir=direction;});
   cy.get('.back-btn app-icon').should(icon=>{const style=icon[0].ownerDocument.defaultView!.getComputedStyle(icon[0]);expect(style.scale).to.equal(direction==='rtl'?'-1 1':'none');expect(style.transform).to.equal('none');});
  }
 });
 it('uses logical previous/next pagination on the actual team page in RTL and LTR',()=>{
  cy.intercept('GET','**/api/companie/987654/team/paged*',{data:{items:[],totalCount:24}}).as('team');cy.visit('/company/987654/dashboard/team',{onBeforeLoad:session721});cy.wait('@team');
  for(const direction of ['rtl','ltr'] as const){
   cy.get('.pager').invoke('css','direction',direction);
   for(const [label,name] of [['السابق','chevronLeft'],['التالي','chevronRight']] as const){
    cy.get(`.pager button[aria-label="${label}"] app-icon`).should(icon=>{
     const style=icon[0].ownerDocument.defaultView!.getComputedStyle(icon[0]);
     expect(style.maskImage).to.contain('/'+name+'.svg');expect(style.scale).to.equal(direction==='rtl'?'-1 1':'none');expect(style.transform).to.equal('none');expect(icon[0].getBoundingClientRect().width).to.equal(16);
    });
   }
   cy.get('.pager').scrollIntoView();cy.screenshot('dw731-pagination-'+direction,{capture:'viewport'});
  }
 });
 for(const [page,route] of [['company','/company/987654/dashboard/team'],['user','/user/987654/dashboard/control-panel'],['admin','/admin/users']] as const)it(`avoids double mirroring the ${page} sidebar toggle`,()=>{
  cy.viewport(1366,900);cy.visit(route,{onBeforeLoad:session721});
  cy.get('.dashSide__pinBtn app-icon').should(icon=>{const style=icon[0].ownerDocument.defaultView!.getComputedStyle(icon[0]);expect(style.maskImage).to.contain('/chevronLeft.svg');expect(style.scale).to.equal('-1 1');expect(style.transform).to.equal('none');});
  cy.get('.dashSide__pinBtn').click();
  cy.get('.dashSide__pinBtn app-icon').should(icon=>{const style=icon[0].ownerDocument.defaultView!.getComputedStyle(icon[0]);expect(style.maskImage).to.contain('/chevronRight.svg');expect(style.scale).to.equal('-1 1');expect(style.transform).to.equal('none');});
 });
 it('never mirrors sorting, search, selected checks or vertical dropdown chevrons',()=>{
  cy.visit('/company-register');consumer721<{step:number}>('app-company-register-form').then(c=>{c.step=2;cy.window().then(w=>(w as unknown as Debug721).ng.applyChanges(c));});
  const field='app-custom-select[formcontrolname=industry]';
  consumer721<{config:unknown}>(field).then(c=>{c.config={direction:'rtl',triggerIcon:'sort',search:{enabled:true}};cy.window().then(w=>(w as unknown as Debug721).ng.applyChanges(c));});
  cy.get(field+' .dropdown__trigger').click();cy.get('.dropdown__option').first().click();cy.get(field+' .dropdown__trigger').click();
  cy.get('app-dropdown-icon').filter(':visible').each(icon=>expect(icon[0].ownerDocument.defaultView!.getComputedStyle(icon[0]).scale,'non-directional icon').to.equal('none'));
  cy.get('.dropdown__search-input').should('be.visible');cy.get('.dropdown__selected-indicator').should('be.visible');
 });
 it('updates class/local overrides and releases the shared observer on SPA navigation',()=>{
  cy.visit('/register');
  cy.document().then(d=>{const style=d.createElement('style');style.textContent='.dw731-local-ltr {direction:ltr}';d.head.appendChild(style);});
  cy.get('.card-header').invoke('addClass','dw731-local-ltr');cy.get('.back-btn app-icon').should(icon=>expect(icon[0].ownerDocument.defaultView!.getComputedStyle(icon[0]).scale).to.equal('none'));
  cy.get('.card-header').invoke('removeClass','dw731-local-ltr');cy.get('.back-btn app-icon').should(icon=>expect(icon[0].ownerDocument.defaultView!.getComputedStyle(icon[0]).scale).to.equal('-1 1'));
  consumer721<{direction:{hosts:Map<HTMLElement,unknown>;observer?:MutationObserver}}>('.back-btn app-icon').then(c=>{
   expect(c.direction.hosts.size).to.equal(1);cy.get('.back-btn').click();cy.location('pathname').should('equal','/');cy.wrap(null).should(()=>{expect(c.direction.hosts.size,'no retained detached icon').to.equal(0);expect(c.direction.observer,'observer disconnected').to.equal(undefined);});
  });
 });
 it('uses an outlined, currentColor family for the five formerly mixed legacy shapes',()=>{
  for(const name of ['building','bell','calendar','bookmark','bookmarkFilled'])cy.request('/icons/ui/'+name+'.svg').then(response=>{
   expect(response.body).to.contain('viewBox="0 0 24 24"');expect(response.body).to.contain('stroke="currentColor"');expect(response.body).to.contain('stroke-width="1.8"');
   expect(/(?:fill|stroke)="#/.test(response.body)).to.equal(false);
  });
 });

 it('uses vertical, non-mirrored section chevrons on the actual company details page',()=>{
  cy.intercept('GET','**/api/companie/987654/details',{data:{companyId:987654,companyName:'Synthetic company',activeJobs:[],reviews:[],jobsCount:0}}).as('details');
  cy.visit('/user/companies/987654',{onBeforeLoad:session721});cy.wait('@details');
  for(const direction of ['rtl','ltr'] as const){
   cy.get('.company-detail').invoke('css','direction',direction);
   cy.get('.toggle-btn').each(button=>{
    cy.wrap(button).find('app-icon').should(icon=>{const style=icon[0].ownerDocument.defaultView!.getComputedStyle(icon[0]);expect(style.maskImage).to.contain('/chevronDown.svg');expect(style.scale).to.equal('none');});
    cy.wrap(button).should('have.attr','aria-expanded','false').click();
    cy.wrap(button).should('have.attr','aria-expanded','true').find('app-icon').should(icon=>{const style=icon[0].ownerDocument.defaultView!.getComputedStyle(icon[0]);expect(style.scale).to.equal('none');expect(style.transform).to.equal('matrix(-1, 0, 0, -1, 0, 0)');});
    cy.wrap(button).click().should('have.attr','aria-expanded','false');
   });
  }
 });
});
