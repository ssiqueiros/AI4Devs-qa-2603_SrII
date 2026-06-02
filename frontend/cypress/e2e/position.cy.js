describe('Vista de posición (kanban) - Carga de la página', () => {
  beforeEach(() => {
    cy.intercept('GET', '**/positions/*/interviewFlow', {
      fixture: 'interviewFlow.json',
    }).as('getInterviewFlow');

    cy.intercept('GET', '**/positions/*/candidates', {
      fixture: 'candidates.json',
    }).as('getCandidates');

    cy.visit('/positions/1');
    cy.wait(['@getInterviewFlow', '@getCandidates']);
  });

  it('muestra el título de la posición', () => {
    cy.get('h2').should('contain.text', 'Senior Full-Stack Engineer');
  });

  it('muestra una columna por cada fase', () => {
    const fases = ['Initial Screening', 'Technical Interview', 'Manager Interview'];

    cy.get('.card-header').should('have.length', 3);

    cy.get('.card-header').each(($header, index) => {
      cy.wrap($header).should('contain.text', fases[index]);
    });
  });

  it('coloca cada candidato en su columna correspondiente', () => {
    cy.contains('.card-header', 'Initial Screening')
      .parent('.card')
      .within(() => {
        cy.get('.card-title').should('contain.text', 'Carlos García');
      });

    cy.contains('.card-header', 'Technical Interview')
      .parent('.card')
      .within(() => {
        cy.get('.card-title').should('contain.text', 'John Doe');
        cy.get('.card-title').should('contain.text', 'Jane Smith');
      });
  });
});

describe('Vista de posición (kanban) - Cambio de fase por drag & drop', () => {
  beforeEach(() => {
    cy.intercept('GET', '**/positions/*/interviewFlow', {
      fixture: 'interviewFlow.json',
    }).as('getInterviewFlow');

    cy.intercept('GET', '**/positions/*/candidates', {
      fixture: 'candidates.json',
    }).as('getCandidates');

    cy.intercept('PUT', '**/candidates/*', {
      statusCode: 200,
      body: { message: 'ok' },
    }).as('updateStage');

    cy.visit('/positions/1');
    cy.wait(['@getInterviewFlow', '@getCandidates']);
  });

  it('mueve un candidato de Technical Interview a Manager Interview mediante arrastre por teclado', () => {
    const SPACE = { keyCode: 32, key: ' ', which: 32 };
    const ARROW_RIGHT = { keyCode: 39, key: 'ArrowRight', which: 39 };

    cy.get('[data-rbd-drag-handle-draggable-id="1"]')
      .focus()
      .trigger('keydown', { ...SPACE, force: true })
      .trigger('keydown', { ...ARROW_RIGHT, force: true })
      .trigger('keydown', { ...SPACE, force: true });

    cy.contains('.card-header', 'Manager Interview')
      .parent('.card')
      .within(() => {
        cy.get('.card-title').should('contain.text', 'John Doe');
      });

    cy.wait('@updateStage').then((interception) => {
      expect(interception.request.url).to.match(/\/candidates\/1$/);
      expect(interception.request.body).to.deep.equal({
        applicationId: 1,
        currentInterviewStep: 3,
      });
    });
  });
});
