import { EditorState, StateField } from '@codemirror/state';
import { Decoration, DecorationSet, EditorView, WidgetType } from '@codemirror/view';
import { EditorSettings } from '../../../types';
import { RenderedContentContext } from './types';

type Links = NonNullable<EditorSettings['editorBacklinks']>;

class BacklinksWidget extends WidgetType {
	public constructor(
		private readonly links: Links,
		private readonly openLink: RenderedContentContext['openLink'],
	) {
		super();
	}

	public eq(other: BacklinksWidget) {
		return this.links === other.links;
	}

	public toDOM(view: EditorView) {
		const document = view.dom.ownerDocument;
		const container = document.createElement('section');
		const heading = document.createElement('strong');
		heading.textContent = 'Backlinks';
		const list = document.createElement('ul');
		for (const link of this.links) {
			const row = document.createElement('li');
			const anchor = document.createElement('a');
			anchor.href = `:/${link.id}`;
			anchor.textContent = link.title || link.id;
			anchor.addEventListener('click', event => {
				event.preventDefault();
				this.openLink(anchor.getAttribute('href'));
			});
			row.append(anchor);
			list.append(row);
		}
		container.append(heading, list);
		return container;
	}
}

const renderEditorBacklinks = (links: Links, context: RenderedContentContext) => {
	const buildDecorations = (state: EditorState) => Decoration.set([
		Decoration.widget({ widget: new BacklinksWidget(links, context.openLink), block: true, side: 1 }).range(state.doc.length),
	]);
	return StateField.define<DecorationSet>({
		create: buildDecorations,
		update: (decorations, transaction) => transaction.docChanged ? buildDecorations(transaction.state) : decorations,
		provide: field => EditorView.decorations.from(field),
	});
};

export default renderEditorBacklinks;
