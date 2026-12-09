import { syntaxTree } from '@codemirror/language';
import { EditorState, Range, StateField } from '@codemirror/state';
import { Decoration, DecorationSet, EditorView, WidgetType } from '@codemirror/view';
import { RenderedContentContext } from './types';

const formatTime = (seconds: number) => {
	const total = Number.isFinite(seconds) ? Math.max(0, Math.floor(seconds)) : 0;
	return `${Math.floor(total / 60)}:${String(total % 60).padStart(2, '0')}`;
};

const svgNamespace = 'http://www.w3.org/2000/svg';

const makeControlIcon = (doc: Document) => {
	const icon = doc.createElementNS(svgNamespace, 'svg');
	icon.setAttribute('viewBox', '0 0 24 24');
	icon.setAttribute('aria-hidden', 'true');
	icon.style.cssText = 'display:block;width:1em;height:1em;fill:currentColor;';
	const path = doc.createElementNS(svgNamespace, 'path');
	icon.append(path);
	return { icon, path };
};

const playIconPath = 'M8 5v14l11-7z';
const pauseIconPath = 'M6 5h4v14H6zm8 0h4v14h-4z';
const speakerIconPath = 'M3 9v6h4l5 4V5L7 9zm11 0v6a3 3 0 0 0 0-6zm0-4v2a5 5 0 0 1 0 10v2a7 7 0 0 0 0-14z';
const muteIconPath = 'M3 9v6h4l5 4V5L7 9zm12 0l2 2 2-2 1 1-2 2 2 2-1 1-2-2-2 2-1-1 2-2-2-2z';
const activeResizeObservers = new WeakMap<HTMLElement, ResizeObserver>();

class AudioWidget extends WidgetType {
	public constructor(
		private readonly resourceId: string,
		private readonly label: string,
		private readonly size: number,
		private readonly context: RenderedContentContext,
	) {
		super();
	}

	public eq(other: AudioWidget) {
		return this.resourceId === other.resourceId && this.label === other.label && this.size === other.size;
	}

	public ignoreEvent() {
		return true;
	}

	public toDOM(view: EditorView) {
		const doc = view.dom.ownerDocument;
		const container = doc.createElement('div');
		container.setAttribute('role', 'group');
		container.setAttribute('aria-label', this.label);
		container.className = 'cm-fork-editor-audio';
		container.style.cssText = 'display:flex;flex-wrap:wrap;align-items:center;gap:0.5em;box-sizing:border-box;max-width:calc(100vw - 3em);';
		const fitViewport = () => {
			const gutterWidth = view.scrollDOM.querySelector('.cm-gutters')?.getBoundingClientRect().width ?? 0;
			const width = view.scrollDOM.clientWidth - gutterWidth - 12;
			if (width > 0) container.style.maxWidth = `${width}px`;
		};
		fitViewport();
		if (typeof ResizeObserver !== 'undefined') {
			const observer = new ResizeObserver(fitViewport);
			observer.observe(view.scrollDOM);
			activeResizeObservers.set(container, observer);
		}
		const audio = doc.createElement('audio');
		audio.preload = 'metadata';
		audio.hidden = true;
		audio.disableRemotePlayback = true;

		const makeButton = () => {
			const button = doc.createElement('button');
			button.type = 'button';
			button.style.cssText = 'font:inherit;font-size:2em;line-height:1;min-width:1.25em;padding:0.1em;background:transparent;color:inherit;border:0;';
			return button;
		};
		const play = makeButton();
		const playIcon = makeControlIcon(doc);
		play.append(playIcon.icon);
		const mute = makeButton();
		const muteIcon = makeControlIcon(doc);
		mute.append(muteIcon.icon);
		const progress = doc.createElement('input');
		progress.type = 'range';
		progress.min = '0';
		progress.max = '0';
		progress.step = '0.1';
		progress.value = '0';
		progress.style.cssText = 'flex:1 1 4em;min-width:2em;max-width:100%;';
		progress.setAttribute('aria-label', 'Audio position');

		const duration = doc.createElement('span');
		duration.style.whiteSpace = 'nowrap';
		const update = () => {
			playIcon.path.setAttribute('d', audio.paused ? playIconPath : pauseIconPath);
			play.setAttribute('aria-label', audio.paused ? 'Play' : 'Pause');
			muteIcon.path.setAttribute('d', audio.muted ? muteIconPath : speakerIconPath);
			mute.setAttribute('aria-label', audio.muted ? 'Unmute' : 'Mute');
			progress.max = String(Number.isFinite(audio.duration) ? audio.duration : 0);
			progress.value = String(audio.currentTime);
			progress.disabled = !Number.isFinite(audio.duration);
			duration.textContent = `${formatTime(audio.currentTime)} / ${formatTime(audio.duration)}`;
		};
		for (const event of ['timeupdate', 'loadedmetadata', 'durationchange', 'play', 'pause', 'ended', 'volumechange']) {
			audio.addEventListener(event, update);
		}
		play.addEventListener('click', async () => {
			if (!audio.paused) {
				audio.pause();
				return;
			}
			try {
				await audio.play();
			} catch {
				update();
			}
		});
		mute.addEventListener('click', () => { audio.muted = !audio.muted; });
		progress.addEventListener('input', () => { audio.currentTime = Number(progress.value); });
		update();
		container.append(audio, play, duration, progress, mute);

		if (this.size > 0) {
			const sizeLabel = doc.createElement('span');
			const unit = this.size >= 1000000 ? 'MB' : this.size >= 1000 ? 'KB' : 'B';
			const divisor = unit === 'MB' ? 1000000 : unit === 'KB' ? 1000 : 1;
			sizeLabel.textContent = `${Number((this.size / divisor).toPrecision(2))} ${unit}`;
			sizeLabel.style.whiteSpace = 'nowrap';
			container.append(sizeLabel);
		}
		void (async () => {
			try {
				const path = await this.context.resolveImageSrc(`:/${this.resourceId}`, 0);
				if (path && audio.dataset.detached !== 'true') audio.src = path;
			} catch {
				audio.removeAttribute('src');
			}
		})();

		return container;
	}

	public destroy(container: HTMLElement) {
		activeResizeObservers.get(container)?.disconnect();
		activeResizeObservers.delete(container);
		const audio = container.querySelector('audio');
		if (!audio) return;
		audio.dataset.detached = 'true';
		audio.pause();
		audio.removeAttribute('src');
		audio.load();
	}
}

const renderEditorAudio = (resourceInfo: readonly { id: string; size: number }[], context: RenderedContentContext) => {
	const resources = new Map(resourceInfo.map(({ id, size }) => [id, size]));
	const buildDecorations = (state: EditorState): DecorationSet => {
		const widgets: Range<Decoration>[] = [];
		syntaxTree(state).iterate({
			enter: node => {
				if (node.name !== 'Link' && node.name !== 'Image') return;
				const link = /^!?\[([^\]]*)\]\(:\/([a-f0-9]{32})(?:\s+"[^"]*")?\)$/i.exec(state.sliceDoc(node.from, node.to));
				if (!link || !resources.has(link[2])) return;
				// A block before the source line cannot split its wrapped text.
				const position = state.doc.lineAt(node.from).from;
				widgets.push(Decoration.widget({
					widget: new AudioWidget(link[2], link[1] || link[2], resources.get(link[2]), context),
					block: true,
					side: -1,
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
