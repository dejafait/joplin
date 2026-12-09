import { syntaxTree } from '@codemirror/language';
import { ChangeSet, EditorState, Range } from '@codemirror/state';
import { Decoration, DecorationSet, EditorView, ViewPlugin, ViewUpdate, WidgetType } from '@codemirror/view';
import { RenderedContentContext } from '../rendering/types';

const internalUrl = /^:\/([a-f0-9]{32})$/i;

class OpenLinkWidget extends WidgetType {
	public constructor(private readonly url: string, private readonly context: RenderedContentContext) { super(); }
	public eq(other: OpenLinkWidget) { return this.url === other.url; }
	public toDOM(view: EditorView) {
		const button = view.dom.ownerDocument.createElement('button');
		button.type = 'button';
		button.textContent = '🔗';
		button.setAttribute('aria-label', view.state.phrase('Follow link: $1', this.url));
		button.style.cssText = 'background:transparent;border:0;padding:0;margin-inline-end:.25em;font:inherit;cursor:pointer';
		button.onmousedown = event => event.preventDefault();
		button.onclick = () => this.context.openLink(this.url);
		return button;
	}
}

export const androidLinkDecorations = (shortenIds: boolean, directOpen: boolean, context: RenderedContentContext) => {
	const buildDecorations = (view: EditorView): DecorationSet => {
		const decorations: Range<Decoration>[] = [];
		const tree = syntaxTree(view.state);
		for (const { from, to } of view.visibleRanges) {
			tree.iterate({ from, to, enter: node => {
				const linked = node.name === 'Link' || node.name === 'Autolink';
				const bare = node.name === 'URL' && !['Link', 'Autolink', 'Image', 'LinkReference'].includes(node.node.parent?.name ?? '');
				if (!linked && !bare) return;
				const urlNode = bare ? node.node : node.node.getChild('URL');
				if (!urlNode) return;
				const url = view.state.sliceDoc(urlNode.from, urlNode.to);
				if (directOpen && (internalUrl.test(url) || /^(https?:|mailto:)/i.test(url))) {
					decorations.push(Decoration.widget({ widget: new OpenLinkWidget(url, context), side: -1 }).range(node.from));
				}
				const active = view.state.selection.ranges.some(range => range.empty && range.head >= node.from && range.head <= node.to);
				if (shortenIds && active && internalUrl.test(url)) {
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

export const spaceAfterInternalLink = EditorState.transactionFilter.of(transaction => {
	if (!transaction.docChanged || transaction.isUserEvent('undo') || transaction.isUserEvent('redo')) return transaction;
	const insertions: { from: number; insert: string }[] = [];
	transaction.changes.iterChanges((_from, _to, _newFrom, newTo, text) => {
		if (!/(?:^|[^!\\])\[(?:\\.|[^\]\n])+\]\(:\/[a-f0-9]{32}\)$/i.test(text.toString())) return;
		const nextCharacter = transaction.newDoc.sliceString(newTo, newTo + 1);
		const separator = transaction.isUserEvent('input.complete') ? /^[ \t]/ : /^\s/;
		if (separator.test(nextCharacter)) return;
		insertions.push({ from: newTo, insert: ' ' });
	});
	if (!insertions.length) return transaction;
	const changes = ChangeSet.of(insertions, transaction.newDoc.length);
	return [transaction, { changes, selection: transaction.newSelection.map(changes, 1), sequential: true }];
});
