import { EditorSelection, EditorState } from '@codemirror/state';
import createTestEditor from '../../testing/createTestEditor';
import renderEditorAudio from './renderEditorAudio';
import { RenderedContentContext } from './types';

test('places the audio controls before the entire Markdown source line', async () => {
	const id = '0123456789abcdef0123456789abcdef';
	const source = `- [ ] [Recording](:/${id}) ${'long note text '.repeat(20)}`;
	const pause = jest.spyOn(HTMLMediaElement.prototype, 'pause').mockImplementation(() => {});
	const load = jest.spyOn(HTMLMediaElement.prototype, 'load').mockImplementation(() => {});
	const editor = await createTestEditor(source, EditorSelection.cursor(0), ['Link'], [
		EditorState.readOnly.of(true),
		renderEditorAudio([{ id, size: 0 }], { resolveImageSrc: async () => '' } as unknown as RenderedContentContext),
	]);
	try {
		const player = editor.contentDOM.querySelector('.cm-fork-editor-audio');
		const line = editor.contentDOM.querySelector('.cm-line');
		expect(player).not.toBeNull();
		expect(line.textContent).toBe(source);
		expect(player.compareDocumentPosition(line) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
	} finally {
		editor.destroy();
		pause.mockRestore();
		load.mockRestore();
	}
});
