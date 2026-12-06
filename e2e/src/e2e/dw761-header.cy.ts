export {};
const header='app-header.public-header';
function color761(w:Window, token:string){const el=w.document.createElement('span');el.style.color=`var(${token})`;w.document.body.append(el);const result=w.getComputedStyle(el).color;el.remove();return result;}
describe('DW-7.6.1 public header only',()=>{
 beforeEach(()=>{cy.intercept('**/api/**',{success:true,data:[],items:[],totalCount:0});cy.intercept('**/hubs/**',{statusCode:503});cy.visit('/');});
 for(const direction of ['rtl','ltr'])it(`fits 320–1920px in ${direction} without header overlap or overflow`,()=>{
  cy.get(header).should('have.attr','dir','rtl').then(el=>el[0].setAttribute('dir',direction));
  for(const width of [320,375,640,768,1024,1199,1200,1366,1920]){
   cy.viewport(width,900);
   cy.get(header).should(root=>{
    const el=root[0],w=el.ownerDocument.defaultView!,inner=el.querySelector<HTMLElement>('.header-inner')!,logo=el.querySelector<HTMLElement>('.logo-container')!,toggle=el.querySelector<HTMLElement>('.hamburger')!;
    const img=logo.querySelector<HTMLImageElement>('img')!;expect(img.getAttribute('src')).equal('/icons/logo.svg');expect(img.complete && img.naturalWidth>0,'original logo loaded').equal(true);expect(el.getBoundingClientRect().right).at.most(width+1);expect(el.getBoundingClientRect().left).at.least(-1);
    expect(el.scrollWidth).at.most(width);expect(w.getComputedStyle(inner).direction).equal(direction);
    expect(w.getComputedStyle(el.querySelector('.site-header')!).backgroundImage).contain('linear-gradient');
    expect(img.getBoundingClientRect().height).equal(width<1200?40:48);
    expect(el.querySelector('.site-header')!.getBoundingClientRect().height,'compact header').at.most(66);
    expect(inner.getBoundingClientRect().width).at.most(1600);
    if(width>=1600)expect(inner.getBoundingClientRect().width).at.least(1599);
    const other=el.querySelector<HTMLElement>(width<1200?'.hamburger':'.auth-container')!.getBoundingClientRect();const brand=logo.getBoundingClientRect();
    if(direction==='rtl')expect(brand.left).to.be.greaterThan(other.right);else expect(brand.right).to.be.lessThan(other.left);
    const boxes=(width<1200?[logo,toggle]:[logo,el.querySelector<HTMLElement>('.menu-container')!,el.querySelector<HTMLElement>('.auth-container')!]).map(n=>n.getBoundingClientRect()).sort((a,b)=>a.left-b.left);
    for(let i=1;i<boxes.length;i++){expect(boxes[i].left-boxes[i-1].right,'non-overlapping header groups').at.least(12);expect(Math.abs((boxes[i].top+boxes[i].bottom-boxes[0].top-boxes[0].bottom)/2),'vertical alignment').at.most(1);}
    if(width>=1200){for(const link of el.querySelectorAll<HTMLElement>('.desktop .public-nav-link'))expect(link.getBoundingClientRect().height,'consistent navigation target height').equal(44);}
    if(width>=1280){expect(parseFloat(w.getComputedStyle(inner).paddingInlineStart)).equal(32);}
   });
   if(width<1200){
    cy.get(`${header} .hamburger`).should('be.visible').and('have.attr','aria-expanded','false').click();
    cy.get(`${header} .mobile-menu`).should('be.visible').should(menu=>{
     const r=menu[0].getBoundingClientRect();expect(r.left).at.least(-1);expect(r.right).at.most(width+1);expect(menu[0].scrollWidth).at.most(menu[0].clientWidth);
     for(const node of menu[0].querySelectorAll<HTMLElement>('a,button')){const b=node.getBoundingClientRect();expect(b.left).at.least(r.left);expect(b.right).at.most(r.right);}
    });
    cy.get(`${header} .mobile-menu .signup`).should(el=>{const w=el[0].ownerDocument.defaultView!;expect(w.getComputedStyle(el[0]).backgroundColor).equal(color761(w,'--dw-color-primary'));});
    cy.get(`${header} .hamburger`).click();cy.get(`${header} .mobile-menu`).should('not.be.visible');
   }else{
    cy.get(`${header} .hamburger`).should('not.be.visible');
    cy.get(`${header} .auth-container .signup`).should(el=>{const w=el[0].ownerDocument.defaultView!;expect(w.getComputedStyle(el[0]).backgroundColor).equal(color761(w,'--dw-color-primary'));expect(w.getComputedStyle(el[0]).boxShadow).equal('none');expect(el[0].getBoundingClientRect().height).equal(44);expect(w.getComputedStyle(el[0]).fontSize).equal('14px');});
    cy.get(`${header} .auth-container .login`).should(el=>{const w=el[0].ownerDocument.defaultView!;expect(w.getComputedStyle(el[0]).borderColor).equal(color761(w,'--dw-color-primary'));expect(w.getComputedStyle(el[0]).backgroundColor).equal('rgba(0, 0, 0, 0)');expect(el[0].getBoundingClientRect().height).equal(44);expect(w.getComputedStyle(el[0]).fontSize).equal('14px');});
   }
   if([320,768,1366,1920].includes(width))cy.get(`${header} .site-header`).screenshot(`dw761-${direction}-${width}`);
  }
 });
 it('keeps a short blue underline on the selected section',()=>{
  cy.viewport(1366,900);cy.contains(`${header} .desktop button`,'الرئيسية').should('have.attr','aria-current','location');cy.contains(`${header} .desktop button`,'أحدث الوظائف').click();
  cy.contains(`${header} .desktop button`,'أحدث الوظائف').should('have.attr','aria-current','location').should(el=>{const w=el[0].ownerDocument.defaultView!,style=w.getComputedStyle(el[0],'::after');expect(style.width).equal('24px');expect(style.height).equal('2px');expect(style.backgroundColor).equal(color761(w,'--dw-color-primary'));});
  cy.contains(`${header} .desktop button`,'تبحث عن عمل').should('not.have.class','is-active').click().should('have.class','is-active');
 });
 it('supports keyboard opening, Escape, section activation and focus restoration',()=>{
  cy.viewport(320,800);cy.get(`${header} .hamburger`).focus();cy.press(Cypress.Keyboard.Keys.SPACE);
  cy.get(`${header} .hamburger`).should('have.attr','aria-expanded','true');
  cy.get(`${header} .mobile-menu button`).first().focus();cy.press(Cypress.Keyboard.Keys.ESC);
  cy.get(`${header} .hamburger`).should('be.focused').and('have.attr','aria-expanded','false');
  cy.press(Cypress.Keyboard.Keys.SPACE);cy.contains(`${header} .mobile-menu button`,'أحدث الوظائف').focus();cy.press(Cypress.Keyboard.Keys.ENTER);
  cy.get(`${header} .mobile-menu`).should('not.be.visible');cy.get(`${header} .hamburger`).should('be.focused');
  cy.press(Cypress.Keyboard.Keys.SPACE);cy.contains(`${header} .mobile-menu button`,'أحدث الوظائف').should('have.attr','aria-current','location');
 });
 it('preserves desktop route and authentication destinations',()=>{
  cy.viewport(1366,900);
  for(const [label,path] of [['عن منصة دوّر','/about-platform'],['تواصل معنا','/contact-us']]){cy.contains(`${header} .desktop a`,label).should('have.attr','href',path).click();cy.location('pathname').should('equal',path);cy.visit('/');}
  for(const [label,path] of [['تسجيل دخول','/login'],['تسجيل جديد','/register']]){cy.contains(`${header} .desktop button`,label).click();cy.location('pathname').should('equal',path);cy.visit('/');}
 });
 it('preserves mobile route and authentication destinations',()=>{
  cy.viewport(320,800);
  for(const [label,path] of [['عن منصة دوّر','/about-platform'],['تواصل معنا','/contact-us'],['تسجيل دخول','/login'],['تسجيل جديد','/register']]){cy.get(`${header} .hamburger`).click();cy.contains(`${header} .mobile-menu a,${header} .mobile-menu button`,label).click();cy.location('pathname').should('equal',path);cy.visit('/');}
 });
});
