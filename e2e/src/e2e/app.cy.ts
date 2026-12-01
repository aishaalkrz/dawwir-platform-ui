describe('Dawwir Arabic public homepage', () => {
  const job = {
    jobId: 987654, title: 'مهندس برمجيات تجريبي', companyName: 'شركة تجريبية',
    locationCity: 'دمشق', jobType: 'Full Time', experienceLevel: 'Entry Level',
    jobStatus: 'Open', postedAt: '2026-12-01T00:00:00Z', isRemote: false, ordersCount: 0
  };
  beforeEach(() => {
    cy.intercept('**/api/**', { success: true, data: [], items: [], totalCount: 0 });
    cy.intercept('**/hubs/**', { statusCode: 503, body: {} });
    cy.intercept('GET', '**/api/jobs/latest*', { data: [job] }).as('latest');
    cy.visit('/');
  });

  it('renders the Arabic heading, assets and public job listing', () => {
    cy.get('h1.hero__title').should('be.visible').invoke('text').then(text => {
      expect(text.replace(/\s+/g, ' ').trim()).to.equal('مستقبلك المهني يبدأ هنا!');
    });
    cy.get('app-home-hero img.hero__person').should('be.visible').and(image => {
      expect((image[0] as HTMLImageElement).naturalWidth).to.be.greaterThan(0);
    });
    cy.wait('@latest');
    cy.get('.job-card').should('contain.text', job.title);
    cy.location('pathname').should('equal', '/');
  });

  it('supports primary navigation and anonymous login access', () => {
    cy.contains('app-header .desktop li', 'عن منصة دوّر').click();
    cy.location('pathname').should('equal', '/about-platform');
    cy.visit('/');
    cy.contains('app-header .desktop button', 'تسجيل دخول').click();
    cy.location('pathname').should('equal', '/login');
    cy.get('#email').should('be.visible');
    cy.get('#password').should('be.visible');
  });

  it('searches public jobs and restores latest jobs when the search is cleared', () => {
    cy.intercept('GET', '**/api/jobs/search*', request => {
      expect(request.query['keyword']).to.equal('مهندس');
      expect(Boolean(request.headers['authorization'])).to.equal(false);
      request.reply({ data: [{ ...job, jobId: 987655, title: 'نتيجة بحث تجريبية' }] });
    }).as('search');
    cy.get('app-search-job input').type('مهندس');
    cy.contains('app-search-job button', 'ابحث الآن').click();
    cy.wait('@search');
    cy.get('.job-card').should('contain.text', 'نتيجة بحث تجريبية');
    cy.get('app-search-job input').clear();
    cy.wait('@latest');
    cy.get('.job-card').should('contain.text', job.title);
  });
});
