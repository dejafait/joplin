import * as React from 'react';

import useOnMessage, { HandleMessageCallback, OnMarkForDownloadCallback } from './hooks/useOnMessage';
import { useRef, useCallback } from 'react';
import { Platform, View, ViewStyle } from 'react-native';
import ExtendedWebView from '../ExtendedWebView';
import { WebViewControl } from '../ExtendedWebView/types';
import useOnResourceLongPress from './hooks/useOnResourceLongPress';
import useRerenderHandler, { ResourceInfo } from './hooks/useRerenderHandler';
import useSource from './hooks/useSource';
import { PluginStates } from '@joplin/lib/services/plugins/reducer';
import { ContentScriptType } from '@joplin/lib/services/plugins/api/types';
import getPluginNamespacedSettingKey from '@joplin/lib/services/plugins/utils/getPluginNamespacedSettingKey';
import { MarkupLanguage } from '@joplin/renderer';
import shim from '@joplin/lib/shim';
import CommandService from '@joplin/lib/services/CommandService';
import { AppState } from '../../utils/types';
import { connect } from 'react-redux';
import useWebViewSetup from '../../contentScripts/rendererBundle/useWebViewSetup';
import { OnScrollCallback } from '../../contentScripts/rendererBundle/types';
import Logger from '@joplin/utils/Logger';
import { _ } from '@joplin/lib/locale';
import useEditorBacklinks from '../../utils/hooks/useEditorBacklinks';

const perfLogger = Logger.create('NoteBodyViewer-perf');
const automaticBacklinksPluginId = 'joplin.plugin.ambrt.backlinksToNote';
const automaticBacklinksSetting = getPluginNamespacedSettingKey(automaticBacklinksPluginId, 'myBacklinksCustomSettingAutoMarkdown');

interface Props {
	themeId: number;
	style: ViewStyle;
	fontSize: number;
	noteId?: string;
	showBacklinks: boolean;
	pluginShowsBacklinks: boolean;
	noteBody: string;
	noteMarkupLanguage: MarkupLanguage;
	highlightedKeywords: string[];
	noteResources: Record<string, ResourceInfo>;
	paddingBottom: number;
	initialScrollPercent: number|null;
	initialSourceLine?: number;
	noteHash: string;
	onCheckboxChange?: HandleMessageCallback;
	onRequestEditResource?: HandleMessageCallback;
	onMarkForDownload?: OnMarkForDownloadCallback;
	onScroll: OnScrollCallback;
	onLoadEnd?: ()=> void;
	pluginStates: PluginStates;
	showNoteLinkIcon: boolean;
}

const onJoplinLinkClick = async (message: string) => {
	try {
		await CommandService.instance().execute('openItem', message);
	} catch (error) {
		await shim.showErrorDialog(error.message);
	}
};

function NoteBodyViewer(props: Props) {
	const webviewRef = useRef<WebViewControl>(null);
	// The plugin already provides a viewer section, even when the note body is empty.
	const showEmptyNoteBacklinks = Platform.OS === 'android' && props.showBacklinks && !props.pluginShowsBacklinks && !props.noteBody?.trim()
		&& props.noteMarkupLanguage === MarkupLanguage.Markdown;
	const backlinks = useEditorBacklinks(props.noteId, showEmptyNoteBacklinks);
	const renderedBody = backlinks?.length
		? [`### ${_('Backlinks')}`, '', ...backlinks.map(link => {
			const title = (link.title || _('Untitled')).replace(/[^\S ]+/g, ' ').replace(/[\\[\]<>*_\x60&]/g, '\\$&');
			return `- [${title}](:/${link.id})`;
		})].join('\n')
		: props.noteBody;

	const onScroll = props.onScroll;

	const onResourceLongPress = useOnResourceLongPress(
		{
			onJoplinLinkClick,
			onRequestEditResource: props.onRequestEditResource,
		},
	);

	const onPostMessage = useOnMessage(props.noteBody, {
		onMarkForDownload: props.onMarkForDownload,
		onJoplinLinkClick,
		onRequestEditResource: props.onRequestEditResource,
		onCheckboxChange: props.onCheckboxChange,
		onResourceLongPress,
	});

	const { api: renderer, pageSetup, webViewEventHandlers, hasPluginScripts } = useWebViewSetup({
		webviewRef,
		onBodyScroll: onScroll,
		onPostMessage,
		pluginStates: props.pluginStates,
		themeId: props.themeId,
	});

	useRerenderHandler({
		renderer,
		fontSize: props.fontSize,
		noteBody: renderedBody,
		noteMarkupLanguage: props.noteMarkupLanguage,
		themeId: props.themeId,
		highlightedKeywords: props.highlightedKeywords,
		noteResources: props.noteResources,
		noteHash: props.noteHash,
		initialScrollPercent: props.initialScrollPercent,
		initialSourceLine: props.initialSourceLine,

		paddingBottom: props.paddingBottom,
		showNoteLinkIcon: props.showNoteLinkIcon,
	});

	const loadStartRef = useRef(Date.now());
	const onLoadStart = useCallback(() => {
		loadStartRef.current = Date.now();
	}, []);
	const onLoadEnd = useCallback(() => {
		perfLogger.info(`[perf] WebView onLoadEnd fired ${Date.now() - loadStartRef.current} ms after load start`);
		webViewEventHandlers.onLoadEnd();
		if (props.onLoadEnd) props.onLoadEnd();
	}, [props.onLoadEnd, webViewEventHandlers]);

	const { html, js } = useSource(pageSetup, props.themeId);

	return (
		<View style={props.style}>
			<ExtendedWebView
				ref={webviewRef}
				webviewInstanceId='NoteBodyViewer'
				testID='NoteBodyViewer'
				html={html}
				allowFileAccessFromJs={true}
				injectedJavaScript={js}
				mixedContentMode="always"
				onLoadStart={onLoadStart}
				onLoadEnd={onLoadEnd}
				onMessage={webViewEventHandlers.onMessage}
				hasPluginScripts={hasPluginScripts}
			/>
		</View>
	);
}

export default connect((state: AppState) => ({
	themeId: state.settings.theme,
	fontSize: state.settings['style.viewer.fontSize'],
	pluginStates: state.pluginService.plugins,
	pluginShowsBacklinks: state.settings[automaticBacklinksSetting] === true
		&& !!state.pluginService.plugins[automaticBacklinksPluginId]?.contentScripts[ContentScriptType.MarkdownItPlugin]?.length,
	showNoteLinkIcon: state.settings['notes.showNoteLinkIcon'],
	showBacklinks: state.settings['fork.showEditorBacklinks'],
}))(NoteBodyViewer);
