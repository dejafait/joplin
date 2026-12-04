import { RenderSettings, RendererSetupOptions } from '../Renderer';
import { WebViewLib } from '../types';

interface ExtendedWindow extends Window {
	webviewLib: WebViewLib;
}

declare const window: ExtendedWindow;

const afterFullPageRender = (
	setupOptions: RendererSetupOptions,
	renderSettings: RenderSettings,
) => {
	const readyStateCheckInterval = setInterval(() => {
		if (document.readyState === 'complete') {
			clearInterval(readyStateCheckInterval);
			if (setupOptions.settings.resourceDownloadMode === 'manual') {
				window.webviewLib.setupResourceManualDownload();
			}

			const hash = renderSettings.noteHash;
			const initialScrollPercent = renderSettings.initialScrollPercent;

			// Don't scroll to a hash if we're given initial scroll (initial scroll
			// overrides scrolling to a hash).
			if ((initialScrollPercent ?? null) !== null) {
				const scrollingElement = document.scrollingElement ?? document.documentElement;
				const sourceLine = renderSettings.initialSourceLine;
				const blocks = Array.from(document.querySelectorAll('.maps-to-line[source-line]'));
				const block = sourceLine === undefined ? undefined : blocks.find(element =>
					Number(element.getAttribute('source-line-end')) > sourceLine);
				scrollingElement.scrollTop = block
					? scrollingElement.scrollTop + block.getBoundingClientRect().top
					: initialScrollPercent * Math.max(0, scrollingElement.scrollHeight - scrollingElement.clientHeight);
			} else if (hash) {
				// Gives it a bit of time before scrolling to the anchor
				// so that images are loaded.
				setTimeout(() => {
					const e = document.getElementById(hash);
					if (!e) {
						console.warn('Cannot find hash', hash);
						return;
					}
					e.scrollIntoView();
				}, 500);
			}
		}
	}, 10);
};

export default afterFullPageRender;
