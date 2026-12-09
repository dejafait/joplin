import { EditorSelection } from '@codemirror/state';
import createTestEditor from '../../testing/createTestEditor';
import { RenderedContentContext } from '../rendering/types';
import { androidLinkDecorations } from './androidMarkdownLinkTools';

const link = '[note](:/0123456789abcdef0123456789abcdef)';

describe('androidMarkdownLinkTools', () => {
	test.each([
		['https://example.com/a', 'https://example.com/a'],
		['[example](http://example.com/a)', 'http://example.com/a'],
		['<https://example.com/a>', 'https://example.com/a'],
		[link, ':/0123456789abcdef0123456789abcdef'],
		['[unsafe](javascript:alert)', null],
		['![image](https://example.com/a.png)', null],
	])('renders only the intended direct-open button for %s', async (doc, expected) => {
		const openLink = jest.fn();
		const editor = await createTestEditor(doc, EditorSelection.cursor(0), [], [
			androidLinkDecorations(false, true, { openLink } as unknown as RenderedContentContext),
		]);
		const buttons = editor.dom.querySelectorAll<HTMLButtonElement>('button[aria-label^="Follow link:"]');
		expect(buttons.length).toBe(expected ? 1 : 0);
		buttons[0]?.click();
		if (expected) expect(openLink).toHaveBeenCalledWith(expected);
		editor.destroy();
	});
});
