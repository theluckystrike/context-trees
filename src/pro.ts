// Pro through GitHub Sponsors (packages/license, github.ts). product.yaml pro: holds the same values; fx check compares them.
// Every Pro check in the plugin calls isPro(); views redraw through onProChange(). main.ts binds the manager in onload.
import type { SponsorsConfig, SponsorsManager } from './license/index';
import { proNoticeKind, proValueCardUrl, showProNotice } from './license/github-obsidian';

export const PRO_PLUGIN_ID = 'context-trees';

/** Measured upgrade link routed through notemods.com/pro/go with plugin id and surface tag. */
export function proGoUrl(surface: string): string {
	return proValueCardUrl(PRO_PLUGIN_ID, surface);
}

export const SPONSORS: SponsorsConfig = {
	// Public client id of the seller's OAuth App (device flow on, no client secret anywhere).
	clientId: 'Ov23lic5UPGPZqhBlBGg',
	sponsorLogin: 'theluckystrike',
	minMonthlyUsd: 5,
	oneTimeUsd: 15,
	// 0 = a one-time sponsorship turns Pro on for life.
	oneTimeMonths: 0,
	// Read-only profile access: the sponsorship tier fields need it. No repository or write access.
	scope: 'read:user',
};

export const PRO_UI = {
	proSummary: 'Pro adds regular expression search, saved queries, export of the results with their context as a Markdown note, and a separate view state for each note.',
	priceText: 'Sponsor $5 a month, or $15 once. When you have paid $15 in total, Pro stays on.',
};

type Listener = () => void;

let manager: SponsorsManager | null = null;
let unbind: (() => void) | null = null;
const listeners = new Set<Listener>();

/** True when Pro features are on. From the cached GitHub Sponsors answer; never sends a request. */
export function isPro(): boolean {
	return manager?.isPro() ?? false;
}

/** Calls cb each time the Pro state may have changed. Returns a function that removes the listener. */
export function onProChange(cb: Listener): () => void {
	listeners.add(cb);
	return () => {
		listeners.delete(cb);
	};
}

/** Connects the facade to the plugin's GitHub Sponsors manager. */
export function bindPro(pro: SponsorsManager): void {
	unbind?.();
	manager = pro;
	unbind = pro.onChange(() => {
		for (const cb of [...listeners]) cb();
	});
}

/** Disconnects the manager and removes all listeners (plugin unload). */
export function resetPro(): void {
	unbind?.();
	unbind = null;
	manager = null;
	listeners.clear();
}

/** Shows the shared Pro notice: the lead, then the next step for this user. A free user gets a Sponsor on GitHub button and a /pro/go link. */
export function proNotice(lead: string, surface = 'notice'): void {
	const notice = showProNotice(manager, lead);
	const host = (notice as Partial<{ messageEl: HTMLElement }> | null)?.messageEl;
	if (!host || (manager && proNoticeKind(manager) !== 'pitch')) return;
	host.createDiv({ cls: 'pf-pro-notice-go' }).createEl('a', {
		cls: 'pf-pro-value-card-cta',
		text: 'See Pro options',
		href: proGoUrl(surface),
		attr: { target: '_blank', rel: 'noopener noreferrer' },
	});
}
