interface Select72 {
  options: (string | {label: string; value: unknown})[]; searchable: boolean; disabled: boolean;
  value: unknown; open: boolean; query: string; writeValue(value: unknown): void; select(option: string): void;
}
interface Form72 { INDUSTRIES: Select72['options']; step: number; form: { get(key: string): {value: unknown; setValue(value: unknown): void; markAsTouched(): void; disable(): void; enable(): void} } }
interface Debug72 extends Window { ng: {getComponent(element: Element): unknown; applyChanges(component: unknown): void} }

describe('DW-7.2 dropdown contracts and accessible overlay', () => {
  const widths = [320,375,390,480,640,768,1024,1280,1366,1440,1920];
  function parent() { return cy.window().then(w => (w as unknown as Debug72).ng.getComponent(w.document.querySelector('app-company-register-form')!) as Form72); }
  function component(index = 0) { return cy.window().then(w => (w as unknown as Debug72).ng.getComponent(w.document.querySelectorAll('app-custom-select')[index]) as Select72); }
  function change(action: (component: Select72) => void) { component().then(c => { action(c); parent().then(p => {p.INDUSTRIES = c.options;}); cy.window().then(w => (w as unknown as Debug72).ng.applyChanges(c)); }); }
  const trigger = () => cy.get('app-custom-select[formcontrolname=industry]').find('.dropdown__trigger');
  beforeEach(() => {
    cy.intercept('https://localhost:7160/**', {statusCode:503, body:{}});
    cy.intercept('**/api/**', {data:[], items:[], totalCount:0});
    cy.intercept('**/hubs/**', {statusCode:503, body:{}});
    cy.visit('/company-register');
    parent().then(p => { p.step = 2; cy.window().then(w => (w as unknown as Debug72).ng.applyChanges(p)); });
    trigger().should('be.visible');
  });
  it('preserves Reactive Forms strings, validation, touched state and country-dependent filtering', () => {
    trigger().focus(); cy.press(Cypress.Keyboard.Keys.TAB);
    cy.get('app-custom-select[formcontrolname=industry]').should('have.class','ng-touched');
    trigger().should('have.attr','aria-invalid','true');
    trigger().click();
    cy.contains('.dropdown__option','تصميم').click();
    parent().then(p => expect(p.form.get('industry').value).to.equal('تصميم'));
    trigger().should('have.attr','aria-expanded','false').and('contain.text','تصميم');
    cy.get('app-custom-select').eq(3).find('button').should('be.disabled');
    cy.get('app-custom-select').eq(1).find('button').click(); cy.contains('.dropdown__option','سوريا').click();
    cy.get('app-custom-select').eq(3).find('button').should('not.be.disabled').click();
    cy.contains('.dropdown__option','دمشق').click();
    parent().then(p => expect(p.form.get('state').value).to.equal('دمشق'));
    cy.get('app-custom-select').eq(1).find('button').click(); cy.contains('.dropdown__option','تركيا').click();
    cy.get('app-custom-select').eq(3).find('button').should('be.disabled');
    parent().then(p => { expect(p.form.get('state').value).to.equal(''); p.form.get('industry').setValue(''); p.form.get('industry').markAsTouched(); });
    cy.get('app-custom-select').first().should('have.class','ng-invalid').and('have.class','ng-touched');
  });
  it('supports search, empty results, numeric/object values, unique IDs and no unsafe rendering', () => {
    change(c => { c.searchable = true; c.options = [{label:'<b>خيارات</b>',value:0},{label:'آخر',value:2}]; c.writeValue(0); });
    trigger().should('contain.text','<b>خيارات</b>').find('b').should('not.exist');
    trigger().click(); cy.get('.dropdown__search-input').should('be.focused').type('missing');
    cy.get('.dropdown__empty').should('contain.text','لا نتائج');
    cy.get('.dropdown__search-input').should('not.have.attr','aria-activedescendant');
    cy.get('.dropdown__search-input').clear().type('آخر').should('have.value','آخر');
    component().then(c => {expect(c.query).to.equal('آخر'); expect(c.options).to.deep.equal([{label:'<b>خيارات</b>',value:0},{label:'آخر',value:2}]);});
    cy.get('.dropdown__option').should('have.length',1).click();
    parent().then(p => expect(p.form.get('industry').value).to.equal(2));
    cy.get('.dropdown__trigger').then(buttons => { const ids = [...buttons].map(b => b.id); expect(new Set(ids).size).to.equal(ids.length); });
  });
  it('handles keyboard selection, Escape, Tab and outside clicks without accidental form submission', () => {
    trigger().focus(); cy.press(Cypress.Keyboard.Keys.DOWN);
    cy.focused().should('have.class','dropdown__option'); cy.press(Cypress.Keyboard.Keys.END); cy.focused().should('contain.text','صحة'); cy.press(Cypress.Keyboard.Keys.ENTER);
    trigger().should('be.focused').and('contain.text','صحة');
    trigger().click(); trigger().should('be.focused'); cy.press(Cypress.Keyboard.Keys.ESC);
    trigger().should('be.focused').and('have.attr','aria-expanded','false');
    trigger().click(); trigger().should('be.focused'); cy.press(Cypress.Keyboard.Keys.TAB);
    trigger().should('have.attr','aria-expanded','false');
    trigger().click(); cy.get('h2').click(); trigger().should('have.attr','aria-expanded','false');
    cy.location('pathname').should('equal','/company-register');
  });
  it('honors independent input/form disabled states and closes on disable', () => {
    trigger().click(); parent().then(p => p.form.get('industry').disable());
    trigger().should('be.disabled').and('have.attr','aria-expanded','false');
    change(c => { c.disabled = true; }); parent().then(p => p.form.get('industry').enable());
    trigger().should('be.disabled'); change(c => { c.select('تصميم'); });
    parent().then(p => expect(p.form.get('industry').value).to.equal(''));
    change(c => { c.disabled = false; }); trigger().should('not.be.disabled');
  });
  it('repositions during ancestor scrolling/resizing and cleans up the non-Popover fallback', () => {
    cy.window().then(w => { Object.defineProperty(w.HTMLElement.prototype, 'showPopover', {value: undefined, configurable: true}); });
    cy.get('app-custom-select[formcontrolname=industry]').then(host => {
      const wrap = host[0].ownerDocument.createElement('div'); wrap.id = 'dw72-scroll';
      wrap.style.cssText = 'position:fixed;top:100px;left:0;width:260px;height:160px;overflow:auto;background:white;z-index:var(--dw-layer-dialog)';
      host[0].ownerDocument.body.append(wrap); wrap.append(host[0]); host[0].style.marginTop = '80px';
      const spacer=host[0].ownerDocument.createElement('div'); spacer.style.height='500px'; wrap.append(spacer);
    });
    trigger().click();
    cy.get('.dropdown__menu--fallback').should('be.visible').then(menu => expect(menu[0].parentElement?.tagName).to.equal('BODY'));
    cy.get('#dw72-scroll').scrollTo(0,60);
    cy.get('.dropdown__menu').should(panel => {
      const button=panel[0].ownerDocument.querySelector('app-custom-select[formcontrolname=industry] button')!;
      expect(Math.abs(panel[0].getBoundingClientRect().top-button.getBoundingClientRect().bottom-6)).to.be.lessThan(2);
    });
    cy.window().then(w => w.dispatchEvent(new Event('resize')));
    cy.get('.dropdown__menu').should('be.visible');
    cy.press(Cypress.Keyboard.Keys.END); cy.focused().should('contain.text','صحة'); cy.press(Cypress.Keyboard.Keys.ENTER);
    trigger().should('contain.text','صحة').and('have.attr','aria-expanded','false');
    cy.get('.dropdown__menu').should('not.exist');
    trigger().click(); cy.get('.dropdown__menu--fallback').should('be.visible');
    cy.get('h2').click(); cy.get('.dropdown__menu').should('not.exist');
    trigger().click(); cy.get('.dropdown__menu--fallback').should('be.visible');
    cy.get('#dw72-scroll').scrollTo(0,450); cy.get('.dropdown__menu').should('not.exist');
  });
  for (const width of widths) it(`fits top-layer panels at ${width}px in RTL/LTR and clipped dialogs`, () => {
    cy.viewport(width,800);
    change(c => { c.searchable = true; c.options = Array.from({length:60},(_,i)=>({label:'خيار طويل '.repeat(8)+i,value:i})); });
    for (const dir of ['rtl','ltr']) {
      cy.get('app-custom-select').first().then(host => {
        const dialog = host[0].ownerDocument.createElement('dialog');
        dialog.style.cssText = 'padding:0;border:0;margin:0;position:fixed;inset:0 auto auto 0;width:100%;height:100%;max-width:100%;max-height:100%';
        dialog.dir = dir; host[0].ownerDocument.body.append(dialog); dialog.append(host[0]);
        host[0].style.cssText = 'position:absolute;bottom:8px;inset-inline-end:8px;width:min(260px, calc(100% - 16px));overflow:hidden;height:52px';
        dialog.showModal();
      });
      trigger().click();
      cy.get('.dropdown__menu').should('be.visible').then(panel => {
        const r=panel[0].getBoundingClientRect(); expect(r.left).to.be.at.least(0); expect(r.right).to.be.at.most(width); expect(r.top).to.be.at.least(0); expect(r.bottom).to.be.at.most(800);
        expect(getComputedStyle(panel[0]).direction).to.equal(dir);
      });
      if (dir === 'rtl' && (width === 320 || width === 1440)) cy.screenshot(`dw72-${dir}-${width}`);
      cy.get('.dropdown__options').then(list=>expect(list[0].scrollHeight).to.be.greaterThan(list[0].clientHeight));
      cy.get('.dropdown__search-input').trigger('keydown',{key:'Escape'});
      cy.get('dialog').then(d => { const host=d[0].querySelector('app-custom-select')!; d[0].ownerDocument.querySelector('.select-wrapper')!.prepend(host); (d[0] as HTMLDialogElement).close(); d[0].remove(); });
    }
  });
});


describe('DW-7.2 existing application-status ngModel consumer', () => {
  it('keeps status label mapping and filtering in the company dashboard', () => {
    cy.intercept('https://localhost:7160/**', {statusCode:503, body:{}});
    cy.intercept('**/api/**', {data:[], items:[], totalCount:0});
    cy.intercept('GET','**/api/orders/**', []);
    cy.intercept('GET','**/api/notifications*', []);
    cy.intercept('**/hubs/**', {statusCode:503, body:{}});
    cy.visit('/company/987654/dashboard/orders', {onBeforeLoad(w) {
      w.sessionStorage.setItem('authToken', `${btoa('{}')}.${btoa(JSON.stringify({sub:'987654',exp:Math.floor(Date.now()/1000)+600}))}.fixture`);
      w.sessionStorage.setItem('roles', JSON.stringify([{roleName:'User',roleScope:'System'},{roleName:'Owner',roleScope:'Company',companyId:987654}]));
    }});
    cy.get('app-custom-select .dropdown__trigger').should('contain.text','الكل').click();
    cy.contains('.dropdown__option','تم التوظيف').click();
    cy.get('app-custom-select .dropdown__trigger').should('contain.text','تم التوظيف');
    cy.window().then(w => {
      const c=(w as unknown as Debug72).ng.getComponent(w.document.querySelector('app-company-orders')!) as {st():string};
      expect(c.st()).to.equal('Hired');
    });
  });
});
