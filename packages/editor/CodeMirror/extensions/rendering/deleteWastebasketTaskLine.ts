import { syntaxTree } from '@codemirror/language';
import { Prec } from '@codemirror/state';
import { EditorView, keymap, WidgetType } from '@codemirror/view';
import makeReplaceExtension from './utils/makeInlineReplaceExtension';

const prefix = '- [ ] ';
const marker = /^- \[ \] 🗑\uFE0F?/u;

class WastebasketWidget extends WidgetType {
	public toDOM(view: EditorView) {
		const button = view.dom.ownerDocument.createElement('button');
		button.type = 'button';
		button.textContent = '🗑️';
		button.setAttribute('aria-label', view.state.phrase('Delete task line'));
		button.style.cssText = 'background:transparent;border:0;padding:0;font:inherit;cursor:pointer';
		button.onmousedown = event => event.preventDefault();
		button.onclick = () => {
			if (view.state.readOnly) return;
			const doc = view.state.doc;
			const line = doc.lineAt(view.posAtDOM(button));
			if (!marker.test(line.text)) return;
			const from = line.to === doc.length && line.from > 0 ? line.from - 1 : line.from;
			const to = Math.min(line.to + 1, doc.length);
			const anchor = line.number > 1 ? doc.line(line.number - 1).to : 0;
			view.dispatch({ changes: { from, to }, selection: { anchor }, scrollIntoView: true, userEvent: 'delete.line' });
		};
		return button;
	}
}

export const deleteMarkerBackward = (view: EditorView) => {
	const { state } = view;
	const cursor = state.selection.main;
	if (state.readOnly || !cursor.empty || state.selection.ranges.length !== 1) return false;
	const line = state.doc.lineAt(cursor.head);
	const matched = marker.exec(line.text);
	if (!matched || cursor.head !== line.from + matched[0].length) return false;
	const from = line.from + prefix.length;
	if (syntaxTree(state).resolveInner(from - 2, 1).name !== 'TaskMarker') return false;
	view.dispatch({
		changes: { from, to: cursor.head },
		selection: { anchor: from },
		scrollIntoView: true,
		userEvent: 'delete.backward',
	});
	return true;
};

export default [
	Prec.highest([
		EditorView.domEventHandlers({
			beforeinput: (event, view) => {
				// Android IMEs can delete through beforeinput without a Backspace keydown.
				if (event.inputType !== 'deleteContentBackward' || !event.cancelable || event.isComposing) return false;
				return deleteMarkerBackward(view);
			},
		}),
		keymap.of([{ key: 'Backspace', run: deleteMarkerBackward }]),
	]),
	makeReplaceExtension({
		getRevealStrategy: () => false,
		createDecoration(node, state) {
			if (node.name !== 'TaskMarker' || state.readOnly) return null;
			return marker.test(state.doc.lineAt(node.from).text) ? new WastebasketWidget() : null;
		},
		getDecorationRange(node, state) {
			const line = state.doc.lineAt(node.from);
			const matched = marker.exec(line.text);
			return matched ? [line.from + prefix.length, line.from + matched[0].length] : null;
		},
	}),
];
