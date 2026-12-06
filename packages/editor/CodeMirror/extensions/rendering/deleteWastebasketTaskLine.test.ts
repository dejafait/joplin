import { EditorSelection, EditorState } from '@codemirror/state';
import { history, undo } from '@codemirror/commands';
import createTestEditor from '../../testing/createTestEditor';
import deleteWastebasketTaskLine from './deleteWastebasketTaskLine';

describe('deleteWastebasketTaskLine', () => {
	test('removes just the marked line and can undo the edit', async () => {
		const doc = 'before\n\n- [ ] 🗑️ remove\n- [ ] keep\n';
		const editor = await createTestEditor(doc, EditorSelection.cursor(0), ['TaskMarker'], [history(), deleteWastebasketTaskLine]);
		const button = editor.dom.querySelector<HTMLButtonElement>('button[aria-label="Delete task line"]');
		expect(button).not.toBeNull();
		button.click();
		expect(editor.state.doc.toString()).toBe('before\n\n- [ ] keep\n');
		expect(undo(editor)).toBe(true);
		expect(editor.state.doc.toString()).toBe(doc);
		editor.destroy();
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
