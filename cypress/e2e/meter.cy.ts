// The real microphone can't be used in CI, so each test replaces getUserMedia:
// either with a fake microphone (a steady tone from an oscillator) or with a refusal.
// Fake microphone: a steady tone, so every reading is the same loud level.
function fakeMicrophone() {
  cy.window().then((win) => {
    const context = new win.AudioContext();
    const oscillator = context.createOscillator();
    const destination = context.createMediaStreamDestination();
    oscillator.connect(destination);
    oscillator.start();
    cy.stub(win.navigator.mediaDevices, 'getUserMedia').resolves(destination.stream);
  });
}

const sessionsUrl = '**/rest/v1/measurement_sessions*';

describe('Live sound meter', () => {
  beforeEach(() => {
    // The Meter tab loads the history for the daily dose. An empty one keeps these tests independent
    // of the demo account's real sessions (which could otherwise trigger a break reminder).
    cy.intercept('GET', sessionsUrl, { body: [] });
    cy.loginAsDemo();
  });

  it('measures with the microphone and stops again', () => {
    fakeMicrophone();
    cy.get('[data-testid="live-privacy-note"]').should('be.visible');

    cy.get('[data-testid="live-start-button"]').click();
    cy.get('[data-testid="live-badge"]').should('be.visible');
    cy.get('[data-testid="sound-level-value"]').invoke('text').should('match', /^\d+$/);
    cy.get('[data-testid="live-estimate-note"]').should('be.visible');
    cy.get('[data-testid="demo-reading-front"]').should('not.exist');

    cy.get('[data-testid="live-stop-button"]').click();
    cy.get('[data-testid="demo-badge"]').should('be.visible');
    cy.get('[data-testid="demo-reading-front"]').scrollIntoView().should('be.visible');
  });

  it('explains when microphone access is blocked and keeps the demo', () => {
    cy.window().then((win) => {
      cy.stub(win.navigator.mediaDevices, 'getUserMedia').rejects(new win.DOMException('Permission denied', 'NotAllowedError'));
    });

    cy.get('[data-testid="live-start-button"]').click();
    cy.get('[data-testid="mic-error"]').should('be.visible');
    cy.get('[data-testid="mic-error-message"]').should('contain.text', 'Allow microphone access');
    cy.get('[data-testid="live-retry-button"]').should('be.visible');
    cy.get('[data-testid="demo-badge"]').should('be.visible');
    cy.get('[data-testid="demo-reading-front"]').scrollIntoView().should('be.visible');
  });

  // cy.clock() fakes time: tick(15000) runs 15 s of readings instantly.
  // cy.intercept() answers the save request, so tests don't fill the demo account's history.
  it('saves the session when measuring stops', () => {
    cy.intercept('POST', sessionsUrl, (request) => {
      request.reply(201, {
        id: 'test-session',
        user_id: 'test-user',
        created_at: new Date().toISOString(),
        ...request.body,
      });
    }).as('saveSession');
    fakeMicrophone();
    cy.clock();

    cy.get('[data-testid="live-start-button"]').click();
    cy.tick(15000);
    cy.get('[data-testid="live-session-progress"]').should('contain.text', 'of daily dose');
    cy.get('[data-testid="live-stop-button"]').click();

    cy.wait('@saveSession').its('request.body.duration_seconds').should('be.gte', 10);
    cy.get('[data-testid="session-summary-status"]').should('have.text', 'Session saved');
    cy.get('[data-testid="session-summary-stats-dose"]').should('be.visible');
  });

  // offline-sessions: the connection is switched off and on by answering the upload request in the test.
  describe('without a connection', () => {
    let online: boolean;
    let uploadedIds: string[];
    // Ids that reached the server while it was online.
    let receivedIds: string[];

    // Measures 15 s and stops, with no connection for the upload.
    const measureOffline = () => {
      fakeMicrophone();
      cy.clock();
      cy.get('[data-testid="live-start-button"]').click();
      cy.tick(15000);
      cy.get('[data-testid="live-stop-button"]').click();
      cy.get('[data-testid="session-summary-status"]').should('have.text', 'Saved on this phone');
      // Back to real time, so the rest of the app (requests, navigation) runs normally.
      cy.clock().then((clock) => clock.restore());
    };

    beforeEach(() => {
      online = false;
      uploadedIds = [];
      receivedIds = [];
      cy.intercept('POST', sessionsUrl, (request) => {
        uploadedIds.push(request.body.id);
        if (online) {
          receivedIds.push(request.body.id);
          request.reply(201);
        } else {
          request.reply({ forceNetworkError: true });
        }
      }).as('uploadSession');
    });

    it('keeps the session on the phone and uploads it with "Upload now"', () => {
      measureOffline();
      cy.get('[data-testid="session-summary-waiting"]').should('contain.text', 'not lost');
      cy.get('[data-testid="session-summary-error"]').should('contain.text', 'offline');

      cy.then(() => {
        online = true;
      });
      cy.get('[data-testid="session-upload-button"]').click();

      cy.get('[data-testid="session-summary-status"]').should('have.text', 'Session saved');
      // Every attempt sent the same id, made on the phone, so it can't be stored twice.
      // (The browser may resend a failed request by itself, so the number of attempts isn't fixed.)
      cy.then(() => {
        expect(uploadedIds.length).to.be.gte(2);
        expect(uploadedIds[0]).to.match(/^[0-9a-f-]{36}$/);
        expect(new Set(uploadedIds).size).to.equal(1);
      });
    });

    it('shows the waiting session in the History tab', () => {
      cy.intercept('GET', sessionsUrl, { body: [] });
      measureOffline();

      cy.get('[data-testid="tab-history"]').click();

      cy.get('[data-testid="sessions-list"] [data-testid$="-waiting"]')
        .should('have.length', 1)
        .and('have.text', 'Waiting to upload');
    });

    it('still has the session after closing the app, and uploads it at the next start', () => {
      measureOffline();

      cy.then(() => {
        online = true;
      });
      cy.reload();

      cy.get('[data-testid="meter-screen"]').should('be.visible');
      // The same session (same id) arrived after the restart, not lost and not a new one.
      cy.wrap(receivedIds).should('have.length', 1);
      cy.then(() => {
        expect(receivedIds[0]).to.equal(uploadedIds[0]);
      });
      // Uploaded at the start, so the History tab shows it as a normal session (nothing waiting).
      cy.intercept('GET', sessionsUrl, { body: [] });
      cy.get('[data-testid="tab-history"]').click();
      cy.get('[data-testid="sessions-empty"]').should('be.visible');
    });
  });

  it("doesn't keep sessions that are too short", () => {
    fakeMicrophone();
    cy.clock();

    cy.get('[data-testid="live-start-button"]').click();
    cy.tick(3000);
    cy.get('[data-testid="live-stop-button"]').click();

    cy.get('[data-testid="session-summary-status"]').should('have.text', 'Too short to save');
  });

  // The fake microphone's tone reads about 97 dB; the warning comes after 30 s of it.
  it('warns to put earplugs in when it stays loud, until dismissed', () => {
    fakeMicrophone();
    cy.clock();

    cy.get('[data-testid="live-start-button"]').click();
    // Let the fake tone reach the analyser in real time first (cy.wait isn't affected by cy.clock).
    // Fast-forwarding straight away read silence when the computer was busy, so the average stayed low.
    cy.wait(1000);
    cy.tick(15000);
    cy.get('[data-testid="live-session-progress"]').should('be.visible');
    cy.get('[data-testid="exposure-alert"]').should('not.exist');

    cy.tick(20000);
    cy.get('[data-testid="exposure-alert-title"]').should('have.text', 'Put your earplugs in');
    cy.get('[data-testid="exposure-alert-message"]').should('be.visible');

    cy.get('[data-testid="exposure-alert-dismiss"]').click();
    cy.get('[data-testid="exposure-alert"]').should('not.exist');
    cy.get('[data-testid="live-badge"]').should('be.visible');
  });
});

// daily-dose Story_001. The history request is answered by the test, with times relative to now.
describe('Daily dose of the last 24 hours', () => {
  const hoursAgo = (hours: number) => new Date(Date.now() - hours * 60 * 60 * 1000).toISOString();
  const row = (id: string, startedAt: string, dosePercent: number) => ({
    id,
    user_id: 'demo',
    started_at: startedAt,
    duration_seconds: 3600,
    average_db: 95,
    peak_db: 104,
    dose_percent: dosePercent,
    created_at: startedAt,
  });

  it('adds up the sessions of the last 24 hours on the Meter tab', () => {
    cy.intercept('GET', sessionsUrl, {
      body: [row('act-2', hoursAgo(1), 40), row('act-1', hoursAgo(3), 20), row('yesterday', hoursAgo(30), 80)],
    });
    cy.loginAsDemo();

    cy.get('[data-testid="daily-dose-value"]').should('have.text', '60%');
    cy.get('[data-testid="daily-dose-advice"]').should('contain.text', 'More than half used');
    cy.get('[data-testid="daily-dose-offline"]').should('not.exist');
  });

  it('shows 0% without sessions', () => {
    cy.intercept('GET', sessionsUrl, { body: [] });
    cy.loginAsDemo();

    cy.get('[data-testid="daily-dose-value"]').should('have.text', '0.0%');
    cy.get('[data-testid="daily-dose-advice"]').should('contain.text', 'Plenty left');
  });

  it('says only sessions on this phone are counted when the history cannot load', () => {
    cy.intercept('GET', sessionsUrl, { forceNetworkError: true });
    cy.loginAsDemo();

    // supabase-js retries failed reads 3 times (after 1, 2 and 4 s) before reporting an error.
    cy.get('[data-testid="daily-dose-offline"]', { timeout: 15000 }).should('be.visible');
  });
});
