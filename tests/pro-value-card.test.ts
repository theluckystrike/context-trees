import { afterEach, describe, expect, it, vi } from 'vitest';
import { Setting } from 'obsidian';
import { App } from 'obsidian-test-mocks/obsidian';
import {
	PRO_BRAT_CTA_TEXT,
	PRO_SPONSOR_CHECKOUT_URL,
	PRO_VALUE_ACTIVATE_NOTE,
	PRO_VALUE_COMPARE_TEXT,
	PRO_VALUE_CTA_TEXT,
	PRO_VALUE_HEADLINE,
} from '../src/license/github-obsidian';
import ContextTreesPlugin from '../src/main';
import { ContextTreesSettingTab } from '../src/settings';
import { bindPro, proGoUrl, resetPro } from '../src/pro';
import manifest from '../manifest.json';

afterEach(() => resetPro());

function fakePro(active: boolean) {
	return {
		isPro: () => active,
		hasToken: () => active,
		isChecking: () => false,
		getState: () => ({ status: active ? 'pro' : 'signed-out', lastAttemptAt: 0 }),
		onChange: () => () => undefined,
	};
}

describe('ProValueCard and Rank 12 Pro upgrades', () => {
	it('renders the Pro value card in settings when free and hides it when Pro', () => {
		const app = App.createConfigured__({ files: { 'a.md': '' } });
		const plugin = new ContextTreesPlugin(app as never, manifest as never);
		const tab = new ContextTreesSettingTab(app as never, plugin);
		const row = tab.getSettingDefinitions().find((item) => 'name' in item && item.name === 'Pro catalog value');
		expect(row).toBeDefined();
		if (!row || !('render' in row) || !row.render || !('visible' in row) || !row.visible) throw new Error('Missing Pro value card row');
		expect(row.visible()).toBe(true);
		const setting = new Setting(document.createElement('div'));
		row.render(setting, {} as never);
		expect(setting.settingEl.textContent).toContain(PRO_VALUE_HEADLINE);
		expect(PRO_VALUE_HEADLINE).toContain('278+');
		expect(PRO_VALUE_COMPARE_TEXT).toContain('278+');
		expect(PRO_BRAT_CTA_TEXT).toContain('141+');
		const primaryCta = setting.settingEl.querySelector<HTMLAnchorElement>('a.pf-pro-value-card-cta-primary');
		expect(primaryCta?.getAttribute('href')).toBe(PRO_SPONSOR_CHECKOUT_URL);
		expect(primaryCta?.getAttribute('href')).toContain('tier_id=690565');
		expect(primaryCta?.textContent).toBe(PRO_VALUE_CTA_TEXT);
		const link = setting.settingEl.querySelector<HTMLAnchorElement>('a.pf-pro-value-card-cta');
		expect(link?.getAttribute('href')).toBe('https://notemods.com/pro/go?p=context-trees&s=settings');
		expect(link?.textContent).toBe(PRO_VALUE_COMPARE_TEXT);
		const bratLink = setting.settingEl.querySelector<HTMLAnchorElement>('a.pf-pro-value-card-brat');
		expect(bratLink?.textContent).toBe(PRO_BRAT_CTA_TEXT);
		const features = setting.settingEl.querySelectorAll('ul.pf-pro-value-card-features li');
		expect(features).toHaveLength(3);
		const activate = setting.settingEl.querySelector<HTMLParagraphElement>('p.pf-pro-value-card-activate');
		expect(activate?.textContent).toBe(PRO_VALUE_ACTIVATE_NOTE);

		plugin.pro = fakePro(true) as never;
		expect(row.visible()).toBe(false);
	});

	it('gates openRegexSearch and runSavedQuery when free and executes them when Pro', async () => {
		const app = App.createConfigured__({ files: { 'a.md': '# Heading\n- item 42' } });
		const plugin = new ContextTreesPlugin(app as never, manifest as never);
		expect(proGoUrl('regex-search')).toBe('https://notemods.com/pro/go?p=context-trees&s=regex-search');
		expect(await plugin.openRegexSearch('item \\d+')).toBeNull();
		expect(await plugin.runSavedQuery({ name: 'Items', query: 'item \\d+', regex: true, caseSensitive: false })).toBeNull();

		bindPro(fakePro(true) as never);
		const setQuery = vi.fn();
		const runNow = vi.fn().mockResolvedValue(null);
		vi.spyOn(plugin, 'open').mockResolvedValue({ setQuery, runNow } as never);

		await plugin.openRegexSearch('item \\d+');
		expect(setQuery).toHaveBeenCalledWith('item \\d+', { regex: true });
		expect(runNow).toHaveBeenCalledTimes(1);

		await plugin.runSavedQuery({ name: 'Items', query: 'item \\d+', regex: true, caseSensitive: true });
		expect(setQuery).toHaveBeenCalledWith('item \\d+', { regex: true, caseSensitive: true });
		expect(runNow).toHaveBeenCalledTimes(2);
	});
});
