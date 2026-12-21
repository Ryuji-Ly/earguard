// settings-profile. The name requests are intercepted, so these tests never change the demo
// account's real name in Supabase (NFR-TEST-002).
const updateUserUrl = '**/auth/v1/user';

// What Supabase answers after a successful update: the user with the new metadata.
const updatedUser = (name: string) => ({
  id: 'demo-user',
  aud: 'authenticated',
  role: 'authenticated',
  email: 'demo@earguard.app',
  app_metadata: {},
  user_metadata: { name },
  created_at: '2026-10-01T10:00:00Z',
});

describe('Profile & settings', () => {
  beforeEach(() => {
    cy.loginAsDemo();
    cy.get('[data-testid="tab-profile"]').click();
    cy.get('[data-testid="profile-screen"]').should('be.visible');
  });

  it('shows the current name in the field, with Save off until it changes', () => {
    cy.get('[data-testid="profile-name"]')
      .invoke('text')
      .then((name) => {
        cy.get('[data-testid="display-name-input"]').should('have.value', name);
      });
    cy.get('[data-testid="display-name-save"]').should('have.attr', 'aria-disabled', 'true');
  });

  it('saves a new name on the account and shows it on the profile card', () => {
    cy.intercept('PUT', updateUserUrl, { statusCode: 200, body: updatedUser('Festival Fan') }).as('updateUser');

    cy.get('[data-testid="display-name-input"]').clear().type('  Festival Fan  ');
    cy.get('[data-testid="display-name-save"]').click();

    cy.wait('@updateUser').its('request.body.data').should('deep.equal', { name: 'Festival Fan' });
    cy.get('[data-testid="profile-name"]').should('have.text', 'Festival Fan');
    cy.get('[data-testid="display-name-saved"]').should('be.visible');
  });

  it('refuses an empty name without sending anything', () => {
    cy.intercept('PUT', updateUserUrl, cy.spy().as('updateUser'));

    cy.get('[data-testid="display-name-input"]').clear().type('   ');
    cy.get('[data-testid="display-name-save"]').click();

    cy.get('[data-testid="display-name-input-error"]').should('have.text', 'Enter a name.');
    cy.get('@updateUser').should('not.have.been.called');
  });

  it('keeps the old name when the server refuses', () => {
    cy.intercept('PUT', updateUserUrl, { statusCode: 500, body: { message: 'Server error' } }).as('updateUser');
    cy.get('[data-testid="profile-name"]')
      .invoke('text')
      .then((oldName) => {
        cy.get('[data-testid="display-name-input"]').clear().type('Festival Fan');
        cy.get('[data-testid="display-name-save"]').click();

        cy.wait('@updateUser');
        cy.get('[data-testid="display-name-input-error"]').should('contain.text', 'Could not save your name');
        cy.get('[data-testid="profile-name"]').should('have.text', oldName);
      });
  });

  it('explains that phone notifications are only in the Android app', () => {
    cy.get('[data-testid="warning-settings-web-note"]').should('contain.text', 'only available in the Android app');
    cy.get('[data-testid="setting-notifications"]').should('not.exist');
  });
});
