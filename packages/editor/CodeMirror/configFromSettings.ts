import { mergeBulletBackward, normalizeQuickLinkTrigger } from './extensions/androidEditingShortcuts';
import { EditorView, keymap } from '@codemirror/view';
import { closeBrackets, closeBracketsKeymap } from '@codemirror/autocomplete';
import { EditorKeymap, EditorLanguageType, EditorSettings } from '../types';
import createTheme from './theme';
import { EditorState, Prec, StateField } from '@codemirror/state';
import { deleteMarkupBackward, markdown, markdownLanguage } from '@codemirror/lang-markdown';
import { GFM as GitHubFlavoredMarkdownExtension } from '@lezer/markdown';
import markdownMathExtension from './extensions/markdownMathExtension';
import markdownHighlightExtension, { markdownInsertExtension } from './extensions/markdownHighlightExtension';
import markdownFrontMatterExtension from './extensions/markdownFrontMatterExtension';
import lookUpLanguage from './utils/markdown/codeBlockLanguages/lookUpLanguage';
import { html } from '@codemirror/lang-html';
import { defaultKeymap, emacsStyleKeymap } from '@codemirror/commands';
import { vim } from '@replit/codemirror-vim';
import { indentUnit } from '@codemirror/language';
import insertNewlineContinueMarkup from './editorCommands/insertNewlineContinueMarkup';
import renderingExtension from './extensions/rendering/renderingExtension';
import renderTables from './extensions/rendering/renderTables';
import { RenderedContentContext } from './extensions/rendering/types';
import highlightActiveLineExtension from './extensions/highlightActiveLineExtension';
import renderBlockImages from './extensions/rendering/renderBlockImages';
import renderTableOfContents from './extensions/rendering/renderTableOfContents';
import renderEditorBacklinks from './extensions/rendering/renderEditorBacklinks';
import renderEditorAudio from './extensions/rendering/renderEditorAudio';
import deleteWastebasketTaskLine from './extensions/rendering/deleteWastebasketTaskLine';
import { androidLinkDecorations, spaceAfterInternalLink } from './extensions/links/androidMarkdownLinkTools';

const deleteResourceIdBackward = (view: EditorView) => {
	const { doc, selection } = view.state;
	const { head, empty } = selection.main;
	if (!empty || selection.ranges.length !== 1) return false;
	const linkPrefixAndId = doc.sliceString(Math.max(0, head - 36), head);
	if (!/\]\(:\/[\da-f]{32}$/i.test(linkPrefixAndId)) return false;
	view.dispatch({ changes: { from: head - 32, to: head }, userEvent: 'delete.backward' });
	return true;
};

const closingFencedBlock = StateField.define<boolean>({
	create: () => false,
	update: (_, tr) => {
		const pos = tr.state.selection.main.from;
		const textBefore = tr.state.doc.sliceString(Math.max(0, pos - 2), pos);
		const backticksBefore = textBefore.length - textBefore.replace(/`+$/, '').length;
		return backticksBefore >= 2;
	},
});

const configFromSettings = (settings: EditorSettings, context: RenderedContentContext) => {
	const languageExtension = (() => {
		const openingBrackets = '`([{\'"‘“（《「『【〔〖〘〚'.split('');

		const language = settings.language;
		if (language === EditorLanguageType.Markdown) {
			return [
				markdown({
					extensions: [
						GitHubFlavoredMarkdownExtension,

						// FrontMatter support (YAML blocks at start of document)
						markdownFrontMatterExtension,

						settings.markdownMarkEnabled ? markdownHighlightExtension : [],
						settings.markdownInsertEnabled ? markdownInsertExtension : [],
						// Don't highlight KaTeX if the user disabled it
						settings.katexEnabled ? markdownMathExtension : [],
					],
					codeLanguages: lookUpLanguage,

					...(settings.autocompleteMarkup ? {
						// Most Markup completion is enabled by default
						addKeymap: false, // However, we have our own keymap
					} : {
						addKeymap: false,
						completeHTMLTags: false,
						htmlTagLanguage: html({ matchClosingTags: false, autoCloseTags: false }),
					}),
				}),
				markdownLanguage.data.compute([closingFencedBlock], state => {
					// Don't auto-complete `s when closing a code block.
					// See https://github.com/laurent22/joplin/issues/12569.
					if (state.field(closingFencedBlock)) {
						return { closeBrackets: { brackets: openingBrackets.filter(b => b !== '`') } };
					}
					return { closeBrackets: { brackets: openingBrackets } };
				}),
				...(settings.deleteResourceIdOnBackspace ? [keymap.of([
					{ key: 'Backspace', run: mergeBulletBackward },
					{ key: 'Backspace', run: deleteResourceIdBackward },
				])] : []),
				keymap.of(settings.autocompleteMarkup ? [
					{ key: 'Enter', run: view => insertNewlineContinueMarkup(view, settings.preserveTrailingWhitespace) },
					{ key: 'Backspace', run: deleteMarkupBackward },
				] : []),
			];
		} else if (language === EditorLanguageType.Html) {
			return html({ autoCloseTags: settings.autocompleteMarkup });
		} else {
			const exhaustivenessCheck: never = language;
			return exhaustivenessCheck;
		}
	})();

	const extensions = [
		languageExtension,
		closingFencedBlock,
		createTheme(settings.themeData),
		EditorView.contentAttributes.of({
			autocapitalize: 'sentence',
			autocorrect: settings.spellcheckEnabled ? 'true' : 'false',
			spellcheck: settings.spellcheckEnabled ? 'true' : 'false',
			'aria-label': settings.editorLabel,
		}),
		EditorView.contentAttributes.of(view => view.state.doc.length || settings.readOnly ? null : { class: 'joplin-empty-editor' }),
		EditorState.readOnly.of(settings.readOnly),
		indentUnit.of(settings.indentWithTabs ? '\t' : '    '),
	];

	if (settings.automatchBraces) {
		extensions.push(closeBrackets());
		extensions.push(keymap.of(closeBracketsKeymap));
	}

	if (settings.keymap === EditorKeymap.Vim) {
		extensions.push(Prec.high(vim()));
	} else if (settings.keymap === EditorKeymap.Emacs) {
		extensions.push(keymap.of(emacsStyleKeymap));
	}

	if (!settings.ignoreModifiers) {
		extensions.push(Prec.low(keymap.of(defaultKeymap)));
	}

	// Only enable in-editor rendering for Markdown notes. In-editor rendering can result in
	// confusing output in HTML notes (e.g. some, but not most, tags hidden).
	if (settings.inlineRenderingEnabled && settings.language === EditorLanguageType.Markdown) {
		extensions.push(renderingExtension(context, settings.tableEditingEnabled));
	} else if (settings.tableEditingEnabled && settings.language === EditorLanguageType.Markdown) {
		// Table editing can work independently of inline rendering so users
		// who disable inline rendering can still use the interactive widget.
		extensions.push(renderTables(context));
	}

	if (settings.editorAudioResources?.length && settings.language === EditorLanguageType.Markdown) {
		extensions.push(renderEditorAudio(settings.editorAudioResources, context));
	}

	if (settings.editorBacklinks?.length && settings.language === EditorLanguageType.Markdown) {
		extensions.push(renderEditorBacklinks(settings.editorBacklinks, context));
	}

	if (settings.language === EditorLanguageType.Markdown) {
		if (settings.shortenInternalIds || settings.directOpenLinks) {
			extensions.push(androidLinkDecorations(settings.shortenInternalIds, settings.directOpenLinks, context));
		}
		if (settings.deleteResourceIdOnBackspace) extensions.push(normalizeQuickLinkTrigger);
		if (settings.spaceAfterInternalLink) extensions.push(spaceAfterInternalLink);
		if (settings.deleteWastebasketTaskLine) extensions.push(deleteWastebasketTaskLine);
	}

	if (settings.renderTableOfContents && settings.language === EditorLanguageType.Markdown) {
		extensions.push(renderTableOfContents);
	}

	if (settings.imageRenderingEnabled) {
		extensions.push(renderBlockImages(context));
	}

	if (settings.highlightActiveLine) {
		extensions.push(highlightActiveLineExtension());
	}

	return extensions;
};

export default configFromSettings;
