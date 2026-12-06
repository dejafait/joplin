import applyTitleShortcutSpace from './applyTitleShortcutSpace';

describe('applyTitleShortcutSpace', () => {
	test.each([
		['i', '>', '> '],
		['prefix I', 'prefix >', 'prefix > '],
		['prefix i ', 'prefix > ', 'prefix > '],
		['hi', 'h>', 'h>'],
		['', '>', '>'],
		['i', '> ', '> '],
		['ii', '>>', '>>'],
	])('title shortcut %j → %j produces %j', (previous, next, expected) => {
		expect(applyTitleShortcutSpace(previous, next)).toBe(expected);
	});
});
