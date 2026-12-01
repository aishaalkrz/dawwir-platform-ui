interface DebugWindow610 extends Window { ng: { getComponent(element: Element): unknown } }
interface NotificationConsumer610 {
  notifHub: { lastUserPing: { set(value: Date): void } };
  notifApi: { loadUnreadCount(): { subscribe(observer: { next(count: number): void; error(error: unknown): void }): unknown } };
  router: { navigateByUrl(url: string): Promise<boolean> };
}

describe('DW-6.10 notification integration regressions (isolated HTTP)', () => {
  let notificationGets = 0;
  let backendIconGets = 0;
  let errors: string[];
  const notices = [{ notificationId: 1, userId: 987654, companyId: 987654,
    notificationType: 'JobApplied', message: 'Synthetic notification', isRead: false, sentAt: '2026-12-01T00:00:00Z' }];
  beforeEach(() => {
    notificationGets = 0; backendIconGets = 0; errors = [];
    // Reject every unmatched backend-origin request; no local backend/database is contacted.
    cy.intercept('https://localhost:7160/**', request => {
      if (request.url.includes('/icons/')) backendIconGets++;
      request.reply({ statusCode: 503, body: {} });
    });
    cy.intercept('**/api/**', { data: [], items: [], totalCount: 0 });
    cy.intercept('GET', '**/api/companie/987654', { data: { companyId: 987654, companyName: 'Synthetic company', email: 'dw610@example.invalid', logoUrl: null } });
    cy.intercept('GET', '**/api/profiles/me', { data: { userId: 987654, fullName: 'Synthetic user', email: 'dw610@example.invalid', profilePhoto: null, skills: [], languages: [] } });
    cy.intercept('GET', '**/api/orders/**', []);
    cy.intercept('GET', '**/api/notifications*', request => {
      notificationGets++;
      expect(Boolean(request.headers['authorization']), 'authorized notification request').to.equal(true);
      request.reply({ body: notices });
    }).as('notifications');
    cy.intercept('POST', '**/hubs/notifications/negotiate*', { delay: 200, statusCode: 503, body: {} }).as('connection');
  });

  function visit(route: string) {
    cy.visit(route, { onBeforeLoad(window) {
      const token = `${btoa('{}')}.${btoa(JSON.stringify({ sub: '987654', exp: Math.floor(Date.now() / 1000) + 600 }))}.fixture`;
      window.sessionStorage.setItem('authToken', token);
      window.sessionStorage.setItem('roles', JSON.stringify([{ roleName: 'User', roleScope: 'System' }, { roleName: 'Owner', roleScope: 'Company', companyId: 987654 }]));
      window.console.error = (...args: unknown[]) => { errors.push(String(args[0])); };
    } });
  }
  function consumer() {
    return cy.window({ log: false }).then(window => {
      const element = window.document.querySelector('app-notifications');
      expect(Boolean(element)).to.equal(true);
      return (window as unknown as DebugWindow610).ng.getComponent(element!) as NotificationConsumer610;
    });
  }

  it('initializes after delayed connection completion, uses the unread-list contract and disposes old subscriptions', () => {
    visit('/company/987654/dashboard/team/add');
    cy.get('app-notifications').should('be.visible');
    cy.wait('@connection');
    consumer().then(component => new Cypress.Promise<number>((resolve, reject) => {
      component.notifApi.loadUnreadCount().subscribe({ next: resolve, error: reject });
    })).should('equal', 1);
    cy.get('@notifications').its('request.url').should('contain', 'onlyUnread=true');
    let old: NotificationConsumer610;
    let before = 0;
    consumer().then(component => { old = component; before = notificationGets; component.notifHub.lastUserPing.set(new Date()); });
    cy.wrap(null).should(() => expect(notificationGets).to.equal(before + 1));
    cy.then(() => old.router.navigateByUrl('/company/home'));
    cy.location('pathname').should('equal', '/company/home');
    cy.then(() => { before = notificationGets; old.notifHub.lastUserPing.set(new Date()); });
    cy.wait(50).then(() => expect(notificationGets).to.equal(before));
    cy.then(() => old.router.navigateByUrl('/company/987654/dashboard/team/add'));
    cy.get('app-notifications').should('be.visible');
    cy.wait('@connection'); // Finish re-entry initialization before measuring a new ping.
    cy.wait('@notifications');
    consumer().then(component => { before = notificationGets; component.notifHub.lastUserPing.set(new Date()); });
    cy.wrap(null).should(() => expect(notificationGets).to.equal(before + 1));
    cy.then(() => expect(errors.some(message => message.includes('NG0203'))).to.equal(false));
  });

  it('loads company orders without an injection error and resolves the company fallback from frontend assets', () => {
    visit('/company/987654/dashboard/orders');
    cy.get('app-notifications').should('be.visible');
    cy.wait('@connection');
    cy.get('img[src*="icons/building.svg"]').first().should(image => {
      expect((image[0] as HTMLImageElement).naturalWidth).to.be.greaterThan(0);
      expect(new URL((image[0] as HTMLImageElement).src).origin).to.equal('http://127.0.0.1:4306');
    });
    cy.then(() => { expect(backendIconGets).to.equal(0); expect(errors.some(message => message.includes('NG0203'))).to.equal(false); });
  });

  it('loads the user control panel and its default avatar without a backend-icon request', () => {
    visit('/user/987654/dashboard/control-panel');
    cy.get('app-user-control-panel').should('be.visible');
    cy.wait('@connection');
    cy.get('img[src*="icons/user.svg"]').first().should(image => {
      expect((image[0] as HTMLImageElement).naturalWidth).to.be.greaterThan(0);
      expect(new URL((image[0] as HTMLImageElement).src).origin).to.equal('http://127.0.0.1:4306');
    });
    cy.then(() => { expect(backendIconGets).to.equal(0); expect(errors.some(message => message.includes('NG0203'))).to.equal(false); });
  });

  it('keeps the equivalent user-job filter effect inside its owned injection context', () => {
    visit('/user/jobs');
    cy.get('app-user-jobs').should('be.visible');
    cy.get('app-user-jobs .search-input').type('synthetic');
    cy.location('search').should('contain', 'q=synthetic');
    cy.then(() => expect(errors.some(message => message.includes('NG0203'))).to.equal(false));
  });

});
