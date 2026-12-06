import { EditorView, WidgetType } from '@codemirror/view';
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
			view.dispatch({ changes: { from, to }, userEvent: 'delete.line' });
		};
		return button;
	}
}

export default makeReplaceExtension({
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
});
