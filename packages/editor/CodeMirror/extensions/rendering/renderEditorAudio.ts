import { syntaxTree } from '@codemirror/language';
import { EditorState, Range, StateField } from '@codemirror/state';
import { Decoration, DecorationSet, EditorView, WidgetType } from '@codemirror/view';
import { RenderedContentContext } from './types';

class AudioWidget extends WidgetType {
	public constructor(
		private readonly resourceId: string,
		private readonly label: string,
		private readonly context: RenderedContentContext,
	) {
		super();
	}

	public eq(other: AudioWidget) {
		return this.resourceId === other.resourceId && this.label === other.label;
	}

	public toDOM(view: EditorView) {
		const audio = view.dom.ownerDocument.createElement('audio');
		audio.controls = true;
		audio.preload = 'metadata';
		audio.style.maxWidth = '100%';
		audio.setAttribute('aria-label', this.label);
		void (async () => {
			try {
				const path = await this.context.resolveImageSrc(`:/${this.resourceId}`, 0);
				if (path) audio.src = path;
			} catch {
				audio.removeAttribute('src');
			}
		})();
		return audio;
	}

	public destroy(audio: HTMLAudioElement) {
		audio.pause();
		audio.removeAttribute('src');
		audio.load();
	}
}

const renderEditorAudio = (resourceIds: readonly string[], context: RenderedContentContext) => {
	const resources = new Set(resourceIds);
	const buildDecorations = (state: EditorState): DecorationSet => {
		const widgets: Range<Decoration>[] = [];
		syntaxTree(state).iterate({
			enter: node => {
				if (node.name !== 'Link' && node.name !== 'Image') return;
				const link = /^!?\[([^\]]*)\]\(:\/([a-f0-9]{32})(?:\s+"[^"]*")?\)$/i.exec(state.sliceDoc(node.from, node.to));
				if (!link || !resources.has(link[2])) return;
				const position = state.doc.lineAt(node.to).to;
				widgets.push(Decoration.widget({
					widget: new AudioWidget(link[2], link[1] || link[2], context),
					block: true,
					side: 1,
				}).range(position));
			},
		});
		return Decoration.set(widgets, true);
	};
	return StateField.define<DecorationSet>({
		create: buildDecorations,
		update: (decorations, transaction) => {
			if (transaction.docChanged || syntaxTree(transaction.state) !== syntaxTree(transaction.startState)) {
				return buildDecorations(transaction.state);
			}
			return decorations;
		},
		provide: field => EditorView.decorations.from(field),
	});
};

export default renderEditorAudio;
