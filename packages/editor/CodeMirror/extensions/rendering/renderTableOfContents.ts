import { language } from '@codemirror/language';
import { EditorState, StateField } from '@codemirror/state';
import { Decoration, DecorationSet, EditorView, WidgetType } from '@codemirror/view';

interface Heading {
	position: number;
	level: number;
	title: string;
}

class TableOfContentsWidget extends WidgetType {
	public constructor(private readonly headings: readonly Heading[]) {
		super();
	}

	public eq(other: TableOfContentsWidget) {
		return this.headings.length === other.headings.length && this.headings.every((heading, index) => {
			const next = other.headings[index];
			return heading.position === next.position && heading.level === next.level && heading.title === next.title;
		});
	}

	public toDOM(view: EditorView) {
		const list = view.dom.ownerDocument.createElement('ul');
		list.className = 'cm-fork-table-of-contents';
		for (const heading of this.headings) {
			const item = list.ownerDocument.createElement('li');
			item.style.marginInlineStart = `${heading.level - 1}em`;
			const link = list.ownerDocument.createElement('a');
			link.href = '#';
			link.textContent = heading.title;
			link.addEventListener('click', event => {
				event.preventDefault();
				view.dispatch({
					selection: { anchor: heading.position },
					effects: EditorView.scrollIntoView(heading.position, { y: 'start' }),
				});
			});
			item.append(link);
			list.append(item);
		}
		return list;
	}
}

const tocMarker = /^\s*\[toc\]\s*$/im;

const buildDecorations = (state: EditorState): DecorationSet => {
	const source = state.doc.toString();
	if (!tocMarker.test(source)) return Decoration.none;

	const markers: number[] = [];
	const headings: Heading[] = [];
	// Viewport parsing can temporarily omit headings below the viewport.
	const parser = state.facet(language)?.parser;
	if (!parser) return Decoration.none;
	parser.parse(source).iterate({
		enter: node => {
			if (node.name === 'Paragraph') {
				const firstLine = state.doc.lineAt(node.from).number;
				const lastLine = state.doc.lineAt(node.to).number;
				for (let lineNumber = firstLine; lineNumber <= lastLine; lineNumber++) {
					const line = state.doc.line(lineNumber);
					if (line.from < node.to && tocMarker.test(line.text)) markers.push(line.to);
				}
			}
			const match = /^(ATX|Setext)Heading([1-6])$/.exec(node.name);
			if (!match) return;
			const line = state.doc.lineAt(node.from);
			const title = line.text.trim().replace(/^#{1,6}\s+|\s+#+$/g, '').trim();
			if (title) headings.push({ position: node.from, level: Number(match[2]), title });
		},
	});
	if (!headings.length) return Decoration.none;
	return Decoration.set(markers.map(position => Decoration.widget({
		widget: new TableOfContentsWidget(headings),
		block: true,
		side: 1,
	}).range(position)), true);
};

const renderTableOfContents = StateField.define<DecorationSet>({
	create: buildDecorations,
	update: (decorations, transaction) => {
		if (transaction.docChanged || transaction.state.facet(language) !== transaction.startState.facet(language)) {
			return buildDecorations(transaction.state);
		}
		return decorations;
	},
	provide: field => EditorView.decorations.from(field),
});

export default renderTableOfContents;
