interface Debug721 extends Window {ng:{getComponent(element:Element):unknown;applyChanges(component:unknown):void}}
interface Field721 {value:unknown;setValue(value:unknown):void}
interface FormConsumer721 {jobForm:{get(key:string):Field721};form:{get(key:string):Field721};loading:boolean}
function consumer721<T extends object>(selector:string):Cypress.Chainable<T>{return cy.get(selector).then(el=>{const w=el[0].ownerDocument.defaultView! as unknown as Debug721;return w.ng.getComponent(el[0]) as T;}) as Cypress.Chainable<T>;}
function session721(w:Window){w.sessionStorage.setItem('authToken',`${btoa('{}')}.${btoa(JSON.stringify({sub:'987654',exp:Math.floor(Date.now()/1000)+600}))}.fixture`);w.sessionStorage.setItem('roles',JSON.stringify([{roleName:'User',roleScope:'System'},{roleName:'Admin',roleScope:'System'},{roleName:'Owner',roleScope:'Company',companyId:987654}]));}
function pick721(selector:string,label:string){cy.get(selector+' .dropdown__trigger').click();cy.contains('.dropdown__option',label).click();}
describe('DW-7.2.1 migrated selection controls (mocked HTTP only)',()=>{
 beforeEach(()=>{
  cy.intercept('https://localhost:7160/**',{statusCode:503,body:{}});
  cy.intercept('**/api/**',{data:[],items:[],totalCount:0});cy.intercept('**/hubs/**',{statusCode:503,body:{}});
  cy.intercept('GET','**/api/notifications*',[]);
  cy.intercept('GET','**/api/profiles/me',{data:{userId:987654,fullName:'Synthetic profile',skills:[],languages:[],employmentStatus:'Not Set'}});
  cy.intercept('GET','**/api/companie/987654',{data:{companyId:987654,companyName:'Synthetic company',sizeRange:'1-10'}});
  cy.intercept('GET','**/api/companie/987654/roles',{data:[{id:987655,name:'HR',scope:'Company'}]});
  cy.intercept('GET','**/api/jobs/987655',{data:{jobId:987655,title:'Synthetic job',jobType:'Full Time',jobStatus:'Open',educationLevel:'Bachelor',experienceLevel:'Entry Level',locationCountry:'سوريا',locationState:'دمشق',skills:[],categories:[]}});
 });
 for(const mode of ['add','edit'])it(`preserves all seven ${mode} job fields, empty values and dependent state workflow`,()=>{
  cy.visit('/company/987654/dashboard/jobs/'+(mode==='add'?'add':'987655/edit'),{onBeforeLoad:session721});
  const selector=mode==='add'?'app-company-add-job':'app-company-edit-job';
  consumer721<FormConsumer721>(selector).then(c=>{c.loading=false;cy.window().then(w=>(w as unknown as Debug721).ng.applyChanges(c));});
  pick721('app-custom-select[formcontrolname=locationCountry]','سوريا');
  pick721('app-custom-select[formcontrolname=locationState]','دمشق');
  for(const name of ['jobType','jobStatus','educationLevel','experienceLevel','languagesRequired']){
   cy.get(`app-custom-select[formcontrolname=${name}] .dropdown__trigger`).click();
   cy.get('.dropdown__option').last().then(option=>{const label=option.text().trim();cy.wrap(option).click();consumer721<FormConsumer721>(selector).then(c=>expect(c.jobForm.get(name).value).to.equal(label));});
  }
  pick721('app-custom-select[formcontrolname=locationCountry]','تركيا');
  cy.get('app-custom-select[formcontrolname=locationState]').should('not.exist');cy.get('input[formcontrolname=locationState]').should('be.visible');
  pick721('app-custom-select[formcontrolname=locationCountry]','اختر من القائمة');
  consumer721<FormConsumer721>(selector).then(c=>expect(c.jobForm.get('locationCountry').value).to.equal(''));
 });
 it('preserves company job filter/sort handlers',()=>{
  cy.visit('/company/987654/dashboard/jobs',{onBeforeLoad:session721});
  cy.get('app-custom-select').first().find('.dropdown__trigger').click();cy.get('.dropdown__option').last().click();
  cy.get('app-custom-select').eq(1).find('.dropdown__trigger').click();cy.get('.dropdown__option').last().then(o=>{const label=o.text().trim();cy.wrap(o).click();cy.get('app-custom-select').eq(1).should('contain.text',label);});
  cy.get('app-dropdown-icon').should('exist');
 });
 it('preserves team sorting keys/directions',()=>{
  cy.visit('/company/987654/dashboard/team',{onBeforeLoad:session721});
  cy.get('app-custom-select').first().find('.dropdown__trigger').click();cy.contains('.dropdown__option','الاسم').click();
  cy.get('app-custom-select').eq(1).find('.dropdown__trigger').click();cy.contains('.dropdown__option','تصاعدي').click();
  consumer721<{sortBy():string;sortDir():string}>('app-company-team-list').then(c=>{expect(c.sortBy()).to.equal('FullName');expect(c.sortDir()).to.equal('asc');});
 });
 it('keeps numeric role IDs on member creation',()=>{
  cy.visit('/company/987654/dashboard/team/add',{onBeforeLoad:session721});pick721('app-custom-select[formcontrolname=roleId]','الموارد البشرية');
  consumer721<FormConsumer721>('app-company-add-member').then(c=>expect(c.form.get('roleId').value).to.equal(987655));
 });
 it('keeps company profile size on its Reactive Form',()=>{
  cy.visit('/company/987654/dashboard/profile',{onBeforeLoad:session721});
  consumer721<{editMode:{set(value:boolean):void}}>('app-company-profile').then(c=>c.editMode.set(true));
  pick721('app-custom-select[formcontrolname=sizeRange]','11-50');consumer721<FormConsumer721>('app-company-profile').then(c=>expect(c.form.get('sizeRange').value).to.equal('11-50'));
 });
 it('preserves employment-status values on profile editing',()=>{
  cy.visit('/user/987654/dashboard/profile',{onBeforeLoad:session721});
  consumer721<{isEdit:{set(v:boolean):void};employmentStatusOptions:{label:string;value:string}[];form:{employmentStatus:string}}>('app-user-profile').then(c=>{c.isEdit.set(true);});
  cy.get('app-custom-select .dropdown__trigger').click();cy.get('.dropdown__option').last().then(o=>{const label=o.text().trim();cy.wrap(o).click();consumer721<{employmentStatusOptions:{label:string;value:string}[];form:{employmentStatus:string}}>('app-user-profile').then(c=>expect(c.form.employmentStatus).to.equal(c.employmentStatusOptions.find(o=>o.label===label)?.value));});
 });
 it('keeps numeric/null company-rating filters',()=>{
  cy.visit('/user/companies',{onBeforeLoad:session721});cy.get('app-custom-select .dropdown__trigger').click();cy.get('.dropdown__option').last().click();
  consumer721<{starFilter():number|null}>('app-list-copmany').then(c=>expect(c.starFilter()).to.be.a('number'));
  cy.get('app-custom-select .dropdown__trigger').click();cy.get('.dropdown__option').first().click();consumer721<{starFilter():number|null}>('app-list-copmany').then(c=>expect(c.starFilter()).to.equal(null));
 });
 it('preserves true/false/null admin account filters',()=>{
  cy.visit('/admin/users',{onBeforeLoad:session721});
  for(const [label,value] of [['المفعّلون فقط',true],['المعطّلون فقط',false],['جميع الحالات',null]] as const){pick721('app-custom-select',label);consumer721<{isActive():boolean|null}>('app-list-users').then(c=>expect(c.isActive()).to.equal(value));}
 });
 it('keeps the notification tray open when changing its selection filter',()=>{
  cy.visit('/company/987654/dashboard/team/add',{onBeforeLoad:session721});
  consumer721<{isOpen:{set(v:boolean):void}}>('app-notifications').then(c=>c.isOpen.set(true));
  cy.get('app-notifications app-custom-select .dropdown__trigger').click();cy.get('.dropdown__option').last().click();
  cy.get('.notif__dropdown').should('be.visible');consumer721<{filterType():string}>('app-notifications').then(c=>expect(c.filterType()).to.equal('JobApplied'));
 });
 it('preserves numeric roles in the existing member-edit dialog',()=>{
  cy.visit('/company/987654/dashboard',{onBeforeLoad:session721});
  cy.window().then(w=>Object.defineProperty(w.HTMLElement.prototype,'showPopover',{value:undefined,configurable:true}));
  consumer721<{editOpen:{set(v:boolean):void};editLoading:{set(v:boolean):void};roleOptions:{set(v:unknown[]):void};editRoleId():number}>('app-company-control-panel').then(c=>{c.roleOptions.set([{id:987655,name:'HR',scope:'Company'}]);c.editLoading.set(false);c.editOpen.set(true);});
  cy.get('app-dialog app-custom-select .dropdown__trigger').click();cy.get('.dropdown__option').first().click();
  consumer721<{editRoleId():number}>('app-company-control-panel').then(c=>expect(c.editRoleId()).to.equal(987655));
 });
 it('preserves application status restrictions and the interview dialog workflow',()=>{
  cy.visit('/company/987654/dashboard/orders',{onBeforeLoad:session721});
  consumer721<{orders:{set(v:unknown[]):void};loading:{set(v:boolean):void}}>('app-company-orders').then(c=>{c.orders.set([{orderId:987655,userId:987654,applicantFullName:'Synthetic applicant',jobTitle:'Synthetic job',submittedAt:'2026-12-01',orderStatus:'UnderReview'}]);c.loading.set(false);});
  cy.get('.tbl-wrap .dw-data-table__scroll').then(wrap=>{wrap[0].scrollLeft=-wrap[0].scrollWidth;});
  cy.get('td.status-cell app-custom-select .dropdown__trigger').then(button=>button[0].scrollIntoView({behavior:'instant',block:'center',inline:'center'}));
  cy.get('td.status-cell app-custom-select .dropdown__trigger').should(button=>{
   const b=button[0],r=b.getBoundingClientRect(),td=b.closest('td')!.getBoundingClientRect();
   const wrap=b.closest('.dw-data-table__scroll')!;const wr=wrap.getBoundingClientRect();
   const hit=b.ownerDocument.elementFromPoint(r.x+r.width/2,r.y+r.height/2);
   expect(hit===b || (hit && b.contains(hit)),JSON.stringify({button:{x:r.x,y:r.y,w:r.width,h:r.height},cell:{x:td.x,y:td.y,w:td.width,h:td.height},hit:hit?.tagName,wrap:{x:wr.x,w:wr.width,cw:wrap.clientWidth,sw:wrap.scrollWidth,sl:wrap.scrollLeft}})).to.equal(true);
  });
  cy.get('td.status-cell app-custom-select .dropdown__trigger').click({scrollBehavior:false});cy.contains('.dropdown__option','تم الإرسال').should('be.disabled');cy.contains('.dropdown__option','مقابلة').click();
  consumer721<{interviewModalOpen():boolean}>('app-company-orders').then(c=>expect(c.interviewModalOpen()).to.equal(true));
 });

});
