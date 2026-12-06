import { syntaxTree } from '@codemirror/language';
import { Range } from '@codemirror/state';
import { Decoration, DecorationSet, EditorView, ViewPlugin, ViewUpdate, WidgetType } from '@codemirror/view';

const internalUrl = /^:\/([a-f0-9]{32})$/i;

export const androidLinkDecorations = () => {
	const buildDecorations = (view: EditorView): DecorationSet => {
		const decorations: Range<Decoration>[] = [];
		const tree = syntaxTree(view.state);
		for (const { from, to } of view.visibleRanges) {
			tree.iterate({ from, to, enter: node => {
				if (node.name !== 'Link' && node.name !== 'Autolink') return;
				const urlNode = node.node.getChild('URL');
				if (!urlNode) return;
				const url = view.state.sliceDoc(urlNode.from, urlNode.to);
				const active = view.state.selection.ranges.some(range => range.empty && range.head >= node.from && range.head <= node.to);
				if (active && internalUrl.test(url)) {
					const from = urlNode.from + 6;
					const to = urlNode.to - 4;
					decorations.push(Decoration.replace({ widget: new EllipsisWidget() }).range(from, to));
				}
			} });
		}
		return Decoration.set(decorations, true);
	};
	return ViewPlugin.fromClass(class {
		public decorations: DecorationSet;
		public constructor(view: EditorView) { this.decorations = buildDecorations(view); }
		public update(update: ViewUpdate) {
			if (update.docChanged || update.viewportChanged || update.selectionSet || syntaxTree(update.state) !== syntaxTree(update.startState)) this.decorations = buildDecorations(update.view);
		}
	}, { decorations: value => value.decorations });
};

class EllipsisWidget extends WidgetType {
	public toDOM(view: EditorView) {
		const span = view.dom.ownerDocument.createElement('span');
		span.textContent = '...';
		return span;
	}
}
