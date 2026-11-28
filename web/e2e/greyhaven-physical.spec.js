import { test, expect } from '@playwright/test';
import { once } from 'node:events';
import { greyhaven } from '../../src/cases/greyhaven.js';
import { createCaseRegistry } from '../../src/cases/registry.js';
import { createSessionStore } from '../../src/investigation-sessions.js';
import { createInvestigationServer } from '../../src/http-api.js';

let server;
test.beforeAll(async () => {
  const registry = createCaseRegistry({ definitions: [greyhaven], defaultCaseId: greyhaven.id });
  server = createInvestigationServer({ store: createSessionStore({ registry }) });
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
});
test.afterAll(() => new Promise(resolve => { server.closeAllConnections(); server.close(resolve); }));

for (const first of ['Desk and blotter','Fixed telephone','Chart weight']) {
  test('physical exploration starting at ' + first, async ({ page }) => {
    const inspections = [];
    await page.route('**/api/**', async route => {
      const request = route.request();
      const path = new URL(request.url()).pathname;
      if (!path.startsWith('/api/')) return route.continue();
      if (path.endsWith('/evidence/inspect')) inspections.push(request.postDataJSON().evidenceId);
      const response = await fetch('http://127.0.0.1:' + server.address().port + path, { method: request.method(),
        headers: request.method() === 'POST' ? { 'Content-Type': 'application/json' } : {}, body: request.postData() ?? undefined });
      await route.fulfill({ status: response.status, json: await response.json() });
    });
    await page.goto('/');
    await page.getByRole('button', { name:'Start investigation' }).click();
    await expect(page.getByText(/The constable meets you/)).toBeVisible();
    await expect(page.getByText(/Wet coats and lifeboat photographs/)).toBeVisible();
    await expect(page.getByRole('button',{name:/Go to Ferry office/})).toHaveCount(0);
    await expect(page.getByRole('button',{name:/Make an accusation/})).toHaveCount(0);
    for (const person of ['Mara Vale','Ruth Bell']) {
      await page.getByRole('button',{name:'Speak with '+person}).click();
      await page.getByRole('button',{name:'Please introduce yourself.'}).click();
      await expect(page.locator('blockquote')).toContainText(person === 'Mara Vale' ? 'guesthouse' : 'district nurse');
      await page.getByRole('button',{name:'Return to room'}).click();
    }
    await page.getByRole('button',{name:/Go to Chart room/}).click();
    await page.locator('.room-object').filter({hasText:first}).click();
    const sheet = page.locator('.room-observation');
    for (const detail of ['clean patch','Ferry office—direct line','beside the chair']) await expect(sheet).toContainText(detail);
    await page.getByRole('button',{name:'Close observation'}).click();
    await page.locator('.room-object').filter({hasText:'Fixed telephone'}).click();
    await expect(page.getByRole('dialog')).toContainText('Ferry office—direct line');
    await expect(page.getByRole('dialog')).not.toContainText('clean patch');
    await page.keyboard.press('Escape');
    await page.getByRole('button',{name:/Go to Upper terrace/}).click();
    await page.getByRole('button',{name:'Speak with Bea Lorne'}).click();
    await page.getByRole('button',{name:'Please introduce yourself.'}).click();
    await expect(page.locator('blockquote')).toContainText('local history');
    await page.getByRole('button',{name:'Return to room'}).click();
    await page.getByRole('button',{name:/Go to Ferry office/}).click();
    await expect(page.getByRole('button',{name:'Speak with Nell Pike'})).toBeVisible();
    await page.getByRole('button',{name:/Go to Boathouse/}).click();
    await expect(page.getByRole('button',{name:'Speak with Owen Vale'})).toBeVisible();
    expect(inspections).toEqual(['chart-room-desk']);
  });
}
