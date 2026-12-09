import { insertCompletionText } from '@codemirror/autocomplete';
import { EditorSelection, EditorState } from '@codemirror/state';
import createTestEditor from '../../testing/createTestEditor';
import { RenderedContentContext } from '../rendering/types';
import { androidLinkDecorations, spaceAfterInternalLink } from './androidMarkdownLinkTools';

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

	test('spaces a link inserted with an existing line prefix', () => {
		const state = EditorState.create({ doc: '@@', extensions: [spaceAfterInternalLink] });
		const transaction = state.update({ changes: { from: 0, to: 2, insert: `- [ ] ${link}` } });
		expect(transaction.newDoc.toString()).toBe(`- [ ] ${link} `);
	});

	test('places the caret after the space when completing a link before another task', () => {
		const prefix = '- [ ] ';
		const state = EditorState.create({ doc: `${prefix}@@\n- [ ] Next`, extensions: [spaceAfterInternalLink] });
		const transaction = state.update(insertCompletionText(state, link, prefix.length, prefix.length + 2));
		expect(transaction.newDoc.toString()).toBe(`${prefix}${link} \n- [ ] Next`);
		expect(transaction.newSelection.main.head).toBe(prefix.length + link.length + 1);
	});

	test.each([
		['', `${link} `],
		[' next', `${link} next`],
		['\nnext', `${link}\nnext`],
		['next', `${link} next`],
	])('inserts a separator only when needed', (rest, expected) => {
		const state = EditorState.create({ doc: rest, extensions: [spaceAfterInternalLink] });
		expect(state.update({ changes: { from: 0, insert: link } }).newDoc.toString()).toBe(expected);
	});
});
