import { EditorSelection, EditorState } from '@codemirror/state';
import { history, undo } from '@codemirror/commands';
import createTestEditor from '../../testing/createTestEditor';
import deleteWastebasketTaskLine, { deleteMarkerBackward } from './deleteWastebasketTaskLine';

describe('deleteWastebasketTaskLine', () => {
	test('removes just the marked line and can undo the edit', async () => {
		const doc = 'before\n\n- [ ] 🗑️ remove\n- [ ] keep\n';
		const editor = await createTestEditor(doc, EditorSelection.cursor(0), ['TaskMarker'], [history(), deleteWastebasketTaskLine]);
		const button = editor.dom.querySelector<HTMLButtonElement>('button[aria-label="Delete task line"]');
		expect(button).not.toBeNull();
		button.click();
		expect(editor.state.doc.toString()).toBe('before\n\n- [ ] keep\n');
		expect(editor.state.selection.main.head).toBe(7);
		expect(undo(editor)).toBe(true);
		expect(editor.state.doc.toString()).toBe(doc);
		editor.destroy();
	});

	test.each(['followed directly', ' followed by a space'])('Backspace removes just the marker: %s', async after => {
		const prefix = '- [ ] ';
		const target = `${prefix}🗑️`;
		const editor = await createTestEditor(target + after, EditorSelection.cursor(target.length), ['TaskMarker'], [deleteWastebasketTaskLine]);
		expect(deleteMarkerBackward(editor)).toBe(true);
		expect(editor.state.doc.toString()).toBe(prefix + after);
		expect(editor.state.selection.main.head).toBe(prefix.length);
		editor.destroy();
	});

	test('handles IME beforeinput without a Backspace keydown', async () => {
		const prefix = '- [ ] ';
		const doc = `${prefix}🗑️word`;
		const editor = await createTestEditor(doc, EditorSelection.cursor(doc.indexOf('word')), ['TaskMarker'], [deleteWastebasketTaskLine]);
		try {
			const event = new InputEvent('beforeinput', { inputType: 'deleteContentBackward', bubbles: true, cancelable: true });
			editor.contentDOM.dispatchEvent(event);
			expect(event.defaultPrevented).toBe(true);
			expect(editor.state.doc.toString()).toBe(prefix + 'word');
			expect(editor.state.selection.main.head).toBe(prefix.length);
		} finally {
			editor.destroy();
		}
	});

	test.each([
		['- [x] 🗑️ completed', []],
		['~~~\n- [ ] 🗑️ example\n~~~', []],
		['- [ ] 🗑️ read only', [EditorState.readOnly.of(true)]],
	])('does not show an action for %s', async (doc, extra) => {
		const editor = await createTestEditor(doc, EditorSelection.cursor(0), [], [deleteWastebasketTaskLine, ...extra]);
		expect(editor.dom.querySelector('button[aria-label="Delete task line"]')).toBeNull();
		editor.destroy();
	});
});
