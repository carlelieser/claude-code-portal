import { test, expect } from 'playwright/test';

/**
 * E2E Test Plan: Basic Page Load Tests
 *
 * User Stories Covered:
 * - US-001: As a user, I can view the projects list page
 * - US-002: As a user, I can view the agents list page
 * - US-003: As a user, I can view the history page
 * - US-004: As a user, I can view the file history page
 * - US-005: As a user, I can view the plans page
 * - US-006: As a user, I can view the todos page
 * - US-007: As a user, I can view the debug logs page
 * - US-008: As a user, I can view the statistics page
 * - US-009: As a user, I can view the settings page
 */

// Increase timeout for data-heavy pages
test.setTimeout(30000);

test.describe('Page Load Tests - List Pages', () => {
	test('US-001: Projects page loads successfully', async ({ page }) => {
		await page.goto('/projects', { waitUntil: 'domcontentloaded' });
		await expect(page).toHaveURL('/projects');
		await expect(page.locator('body')).toBeVisible();
	});

	test('US-002: Agents page loads successfully', async ({ page }) => {
		await page.goto('/agents', { waitUntil: 'domcontentloaded' });
		await expect(page).toHaveURL('/agents');
		await expect(page.locator('body')).toBeVisible();
	});

	test('US-003: History page loads successfully', async ({ page }) => {
		await page.goto('/history', { waitUntil: 'domcontentloaded' });
		await expect(page).toHaveURL('/history');
		await expect(page.locator('body')).toBeVisible();
	});

	test('US-004: File History page loads successfully', async ({ page }) => {
		await page.goto('/file-history', { waitUntil: 'domcontentloaded' });
		await expect(page).toHaveURL('/file-history');
		await expect(page.locator('body')).toBeVisible();
	});

	test('US-005: Plans page loads successfully', async ({ page }) => {
		await page.goto('/plans', { waitUntil: 'domcontentloaded' });
		await expect(page).toHaveURL('/plans');
		await expect(page.locator('body')).toBeVisible();
	});

	test('US-006: Todos page loads successfully', async ({ page }) => {
		await page.goto('/todos', { waitUntil: 'domcontentloaded' });
		await expect(page).toHaveURL('/todos');
		await expect(page.locator('body')).toBeVisible();
	});

	test('US-007: Debug logs page loads successfully', async ({ page }) => {
		await page.goto('/debug', { waitUntil: 'domcontentloaded' });
		await expect(page).toHaveURL('/debug');
		await expect(page.locator('body')).toBeVisible();
	});

	test('US-008: Statistics page loads successfully', async ({ page }) => {
		await page.goto('/stats', { waitUntil: 'domcontentloaded' });
		await expect(page).toHaveURL('/stats');
		await expect(page.locator('body')).toBeVisible();
	});

	test('US-009: Settings page loads successfully', async ({ page }) => {
		await page.goto('/settings', { waitUntil: 'domcontentloaded' });
		await expect(page).toHaveURL('/settings');
		await expect(page.locator('body')).toBeVisible();
	});
});

test.describe('Page Load Tests - Navigation', () => {
	test('Root redirects or loads default page', async ({ page }) => {
		await page.goto('/', { waitUntil: 'domcontentloaded' });
		await expect(page.locator('body')).toBeVisible();
	});

	test('Sidebar navigation is visible', async ({ page }) => {
		await page.goto('/stats', { waitUntil: 'domcontentloaded' });
		// Look for sidebar content - navigation links
		await expect(page.getByRole('link', { name: 'Projects' })).toBeVisible();
	});
});
