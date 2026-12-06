import { insertCompletionText } from '@codemirror/autocomplete';
import { EditorState } from '@codemirror/state';
import { spaceAfterInternalLink } from './androidMarkdownLinkTools';

const link = '[note](:/0123456789abcdef0123456789abcdef)';

describe('androidMarkdownLinkTools', () => {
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
