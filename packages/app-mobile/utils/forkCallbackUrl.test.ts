import normalizeForkCallbackUrl from './forkCallbackUrl';

describe('forkCallbackUrl', () => {
	test.each(['joplin-fork', 'joplin-fork-preview'])('normalizes %s callbacks without modifying their parameters', scheme => {
		expect(normalizeForkCallbackUrl(`${scheme}://x-callback-url/openNote?id=demo`)).toBe('joplin://x-callback-url/openNote?id=demo');
	});
	test.each(['joplin://x-callback-url/openNote?id=demo', 'https://example.com/joplin-fork://x-callback-url/openNote?id=demo'])('preserves other URLs', url => {
		expect(normalizeForkCallbackUrl(url)).toBe(url);
	});
});
