import { EditorState } from '@codemirror/state';
import { spaceAfterInternalLink } from './androidMarkdownLinkTools';

const link = '[note](:/0123456789abcdef0123456789abcdef)';

describe('androidMarkdownLinkTools', () => {
	test('spaces a link inserted with an existing line prefix', () => {
		const state = EditorState.create({ doc: '@@', extensions: [spaceAfterInternalLink] });
		const transaction = state.update({ changes: { from: 0, to: 2, insert: `- [ ] ${link}` } });
		expect(transaction.newDoc.toString()).toBe(`- [ ] ${link} `);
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
