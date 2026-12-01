describe('DW-7.1 opt-in design foundation', () => {
  const widths = [320, 375, 390, 480, 768, 1024, 1280, 1366, 1440, 1920];
  function fixture() {
    cy.document().then(document => {
      const host = document.createElement('section');
      host.id = 'dw71-fixture'; host.dir = 'rtl'; host.className = 'dw-page dw-stack dw-gap-fluid';
      // Synthetic DOM is test-only; no preview route or component catalog is shipped.
      host.innerHTML = `<div class="dw-cluster" id="dw-actions">
        <button type="button" id="dw-primary" class="dw-button">إجراء أساسي</button>
        <button type="button" id="dw-secondary" class="dw-button dw-button--secondary">إجراء ثانوي</button>
        <button type="button" class="dw-button dw-button--outline dw-button--sm">إطار</button>
        <button type="button" class="dw-button dw-button--ghost">هادئ</button>
        <button type="button" class="dw-button dw-button--danger">حذف</button>
        <button type="button" id="dw-disabled" class="dw-button" disabled>معطّل</button>
        <button type="button" class="dw-button dw-button--icon" aria-label="إضافة">+</button>
        <button type="button" class="dw-button dw-button--lg" disabled aria-busy="true">جارٍ التحميل</button>
      </div>
      <div class="dw-grid dw-gap-fluid" id="dw-grid">
        <form class="dw-card dw-stack" id="dw-form">
          <div class="dw-field"><label class="dw-label" for="dw-name">الاسم</label><input id="dw-name" class="dw-input" required autocomplete="off" aria-describedby="dw-hint"><p class="dw-hint" id="dw-hint">بيانات اختبار فقط</p></div>
          <div class="dw-field"><label class="dw-label" for="dw-select">اختيار</label><select id="dw-select" class="dw-select"><option value="one">الأول</option><option value="two">الثاني</option></select></div>
          <div class="dw-field"><label class="dw-label" for="dw-text">تفاصيل</label><textarea id="dw-text" class="dw-textarea" aria-invalid="true" aria-describedby="dw-error"></textarea><p id="dw-error" class="dw-error">رسالة تحقق تجريبية</p></div>
          <label class="dw-choice"><input id="dw-check" class="dw-check" type="checkbox">اختيار</label>
          <label class="dw-choice"><input id="dw-radio" class="dw-radio" name="demo" type="radio" value="one">خيار أول</label>
        </form>
        <article class="dw-card dw-stack"><span class="dw-badge dw-badge--success">نجاح</span><span class="dw-badge dw-badge--warning">تنبيه</span><span class="dw-badge dw-badge--danger">خطأ</span><span class="dw-badge dw-badge--info">معلومة</span><p>${'مرجعطويل'.repeat(30)}</p></article>
      </div>
      <div class="dw-dashboard" id="dw-dashboard"><aside class="dw-card">قائمة جانبية</aside><main class="dw-card">محتوى</main></div>`;
      host.querySelector('form')!.addEventListener('submit', event => event.preventDefault());
      document.body.prepend(host);
    });
    cy.document().then(document => document.fonts.ready);
  }
  beforeEach(() => {
    cy.intercept('https://localhost:7160/**', { statusCode: 503, body: {} });
    cy.intercept('**/api/**', { data: [], items: [], totalCount: 0 });
    cy.intercept('**/hubs/**', { statusCode: 503, body: {} });
    cy.visit('/');
    fixture();
  });

  for (const width of widths) {
    it(`contains content at ${width}px in RTL and LTR without changing the homepage`, () => {
      cy.viewport(width, 900);
      cy.get('h1.hero__title').should('contain.text', 'مستقبلك');
      cy.get('#dw71-fixture').should(host => {
        const element = host[0]; const styles = getComputedStyle(element);
        expect(element.scrollWidth).to.be.at.most(element.clientWidth + 1);
        expect(element.getBoundingClientRect().width).to.be.at.most(width);
        expect(styles.paddingInlineStart).to.equal(width >= 1280 ? '32px' : width >= 768 ? '24px' : '16px');
        expect(styles.direction).to.equal('rtl');
      });
      cy.get('#dw-grid').should(grid => expect(grid[0].scrollWidth).to.be.at.most(grid[0].clientWidth + 1));
      cy.get('#dw-dashboard').should(dashboard => {
        const columns = getComputedStyle(dashboard[0]).gridTemplateColumns.split(' ');
        expect(columns.length).to.equal(width >= 1024 ? 2 : 1);
        if (width >= 1024) expect(dashboard[0].children[0].getBoundingClientRect().right).to.be.greaterThan(dashboard[0].children[1].getBoundingClientRect().right);
      });
      if (width === 320 || width === 1440) cy.get('#dw71-fixture').screenshot(`dw71-rtl-${width}`);
      cy.get('#dw71-fixture').invoke('attr', 'dir', 'ltr');
      cy.get('#dw71-fixture').should(host => {
        expect(getComputedStyle(host[0]).direction).to.equal('ltr');
        expect(host[0].scrollWidth).to.be.at.most(host[0].clientWidth + 1);
      });
      if (width >= 1024) cy.get('#dw-dashboard').should(dashboard => expect(dashboard[0].children[0].getBoundingClientRect().left).to.be.lessThan(dashboard[0].children[1].getBoundingClientRect().left));
    });
  }

  it('preserves Dawwir identity, native form behavior, focus, disabled and loading states', () => {
    cy.document().then(document => expect(document.fonts.check('16px Tajawal')).to.equal(true));
    cy.get('#dw-primary').should('have.css', 'background-color', 'rgb(0, 52, 167)').and('have.css', 'font-family', 'Tajawal, sans-serif');
    cy.get('#dw-secondary').should('have.css', 'background-color', 'rgb(27, 87, 170)');
    cy.get('#dw-disabled').should('be.disabled');
    cy.get('[aria-busy=true]').should('have.css', 'cursor', 'progress');
    cy.get('#dw-form').should(form => expect((form[0] as HTMLFormElement).checkValidity()).to.equal(false));
    cy.get('#dw-primary').focus();
    cy.press(Cypress.Keyboard.Keys.TAB);
    cy.focused().should('have.id', 'dw-secondary').and('have.css', 'outline-width', '2px');
    cy.get('#dw-name').type('اختبار').should('have.value', 'اختبار');
    cy.get('#dw-select').select('two').should('have.value', 'two');
    cy.get('#dw-check').focus(); cy.press(Cypress.Keyboard.Keys.SPACE);
    cy.get('#dw-check').should('be.checked');
    cy.get('#dw-radio').focus(); cy.press(Cypress.Keyboard.Keys.SPACE);
    cy.get('#dw-radio').should('be.checked');
    cy.get('#dw-form').should(form => expect((form[0] as HTMLFormElement).checkValidity()).to.equal(true));
    cy.get('#dw-text').should('have.css', 'border-color', 'rgb(169, 17, 0)');
  });
});
