interface ProfileGateFixture { blockHomeUntilComplete(): void; ensureCompleteOrPrompt(inline: boolean): Promise<boolean> }
interface AngularDebugWindow extends Window { ng: { getComponent(element: Element): unknown } }

function session(window: Window, owner = false) {
  const token = `${btoa('{}')}.${btoa(JSON.stringify({ sub: '987654', exp: Math.floor(Date.now() / 1000) + 600 }))}.fixture`;
  window.sessionStorage.setItem('authToken', token);
  window.sessionStorage.setItem('roles', JSON.stringify(owner
    ? [{ roleName: 'Owner', roleScope: 'Company', companyId: 987654 }]
    : [{ roleName: 'User', roleScope: 'System' }]));
}

describe('DW-6 focused correctness regressions', () => {
  beforeEach(() => {
    cy.intercept('**/api/**', { success: true, data: [], items: [], totalCount: 0 });
    cy.intercept('**/hubs/**', { statusCode: 503, body: {} });
  });

  it('renders company jobs and synchronizes filters without an injection-context error', () => {
    cy.intercept('GET', '**/api/companies/987654/jobs*', request => {
      expect(Boolean(request.headers['authorization'])).to.equal(true);
      request.reply({ data: { items: [], totalCount: 0, pageIndex: 1, pageSize: 12 } });
    }).as('jobs');
    cy.visit('/company/987654/jobs', { onBeforeLoad: window => session(window, true) });
    cy.contains('app-company-jobs h2', 'وظائف الشركة').should('be.visible');
    cy.wait('@jobs');
    cy.get('app-company-jobs .title-search__input').type('synthetic');
    cy.location('search').should('contain', 'q=synthetic');
  });

  it('renders floating and blocking completeness prompts, validates their data and restores body scrolling', () => {
    cy.intercept('GET', '**/api/profiles/me', { data: { userId: 987654, fullName: 'Synthetic', skills: [], languages: [] } });
    cy.intercept('GET', '**/api/profiles/completeness', { userId: 987654, percent: 50, missing: ['resume'], canApply: false });
    cy.visit('/user/home', { onBeforeLoad: window => session(window) });
    cy.get('.cpp-modal--floating').should('be.visible');
    cy.contains('.cpp-btn-text', 'تخطي الآن').click();
    cy.get('.cpp-modal').should('not.exist');
    cy.window({ log: false }).then(window => {
      const element = window.document.querySelector('app-user-home');
      expect(Boolean(element)).to.equal(true);
      const consumer = (window as unknown as AngularDebugWindow).ng.getComponent(element!) as { gate: ProfileGateFixture };
      consumer.gate.blockHomeUntilComplete();
    });
    cy.get('.cpp-modal[role=dialog]').should('have.attr', 'aria-modal', 'true');
    cy.get('.cpp-backdrop').should('be.visible');
    cy.get('body').should('have.class', 'no-scroll');
    cy.intercept('GET', '**/api/profiles/completeness', { userId: 987654, percent: 100, missing: [], canApply: true });
    cy.get('.cpp-icon-btn').click();
    cy.get('.cpp-modal').should('not.exist');
    cy.get('body').should('not.have.class', 'no-scroll');
  });
});
