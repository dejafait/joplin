import { EditorSelection, EditorState } from '@codemirror/state';
import createTestEditor from '../testing/createTestEditor';
import { mergeBulletBackward, normalizeQuickLinkTrigger } from './androidEditingShortcuts';

describe('Android editing shortcuts', () => {
	test('normalizes a keyboard shortcut expansion without removing manually typed spaces', () => {
		const state = EditorState.create({ extensions: [normalizeQuickLinkTrigger] });
		const expanded = state.update({
			changes: { from: 0, insert: '@@ ' },
			selection: { anchor: 3 },
			userEvent: 'input.type',
		}).state;
		expect(expanded.doc.toString()).toBe('@@');
		expect(expanded.selection.main.head).toBe(2);

		const manualSpace = expanded.update({
			changes: { from: 2, insert: ' ' },
			selection: { anchor: 3 },
			userEvent: 'input.type',
		}).state;
		expect(manualSpace.doc.toString()).toBe('@@ ');
	});

	test('merges two sibling bullets with one Backspace at the start of the second item', async () => {
		const editor = await createTestEditor('- first\n- second', EditorSelection.cursor(10), ['ListItem']);
		expect(mergeBulletBackward(editor)).toBe(true);
		expect(editor.state.doc.toString()).toBe('- first second');
		expect(editor.state.selection.main.head).toBe(8);
	});

	test('does not merge literal bullets inside a code block', async () => {
		const editor = await createTestEditor('~~~\n- first\n- second\n~~~', EditorSelection.cursor(14), ['FencedCode']);
		expect(mergeBulletBackward(editor)).toBe(false);
	});
});
