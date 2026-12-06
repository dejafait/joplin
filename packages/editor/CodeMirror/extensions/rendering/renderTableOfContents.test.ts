import { EditorSelection } from '@codemirror/state';
import createTestEditor from '../../testing/createTestEditor';
import renderTableOfContents from './renderTableOfContents';

describe('renderTableOfContents', () => {
	test.each([
		['before\n[TOC]\nafter', 1],
		['before [TOC] after', 0],
		['~~~\n[TOC]\n~~~', 0],
	])('renders only standalone markers outside code (%s)', async (text, count) => {
		const editor = await createTestEditor(`${text}\n\n# Heading`, EditorSelection.cursor(0), ['ATXHeading1'], [renderTableOfContents]);
		expect(editor.dom.querySelectorAll('.cm-fork-table-of-contents')).toHaveLength(count);
		if (count) {
			editor.dom.querySelector<HTMLAnchorElement>('.cm-fork-table-of-contents a').click();
			expect(editor.state.selection.main.head).toBe(text.length + 2);
		}
		editor.destroy();
	});
});
