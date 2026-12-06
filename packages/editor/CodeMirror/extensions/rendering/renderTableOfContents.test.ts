import { EditorSelection, EditorState } from '@codemirror/state';
import { EditorView } from '@codemirror/view';
import { markdown } from '@codemirror/lang-markdown';
import createTestEditor from '../../testing/createTestEditor';
import renderTableOfContents from './renderTableOfContents';

describe('renderTableOfContents', () => {
	test('includes headings below the viewport during initial rendering', () => {
		const gap = 'A paragraph outside the visible viewport.\n\n'.repeat(1200);
		const doc = [
			'[TOC]', '', '# First heading', '', gap, '# Last heading',
		].join('\n');
		const editor = new EditorView({ state: EditorState.create({ doc, extensions: [markdown(), renderTableOfContents] }) });
		const toc = editor.dom.querySelector('.cm-fork-table-of-contents');
		expect(Array.from(toc.querySelectorAll('a'), item => item.textContent)).toEqual(['First heading', 'Last heading']);
		editor.destroy();
	});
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
