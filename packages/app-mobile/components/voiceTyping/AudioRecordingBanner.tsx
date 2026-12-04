import * as React from 'react';
import { PrimaryButton, SecondaryButton } from '../buttons';
import { _ } from '@joplin/lib/locale';
import { useCallback, useEffect, useRef, useState } from 'react';
import { AudioQuality, getRecordingPermissionsAsync, IOSOutputFormat, requestRecordingPermissionsAsync, setAudioModeAsync, type RecordingOptions, useAudioRecorder as useExpoAudioRecorder, useAudioRecorderState } from 'expo-audio';
import Logger from '@joplin/utils/Logger';
import { OnFileSavedCallback, RecorderState } from './types';
import { Platform } from 'react-native';
import shim from '@joplin/lib/shim';
import FsDriverWeb from '../../utils/fs-driver/fs-driver-rn.web';
import uuid from '@joplin/lib/uuid';
import RecordingControls from './RecordingControls';
import { Text } from 'react-native-paper';
import time from '@joplin/lib/time';
import { toFileExtension } from '@joplin/lib/mime-utils';
import { formatMsToDurationCompat, msleep } from '@joplin/utils/time';

const logger = Logger.create('AudioRecording');

interface Props {
	onFileSaved: OnFileSavedCallback;
	onDismiss: ()=> void;
	finishRequest?: number;
}

// Modified from the Expo default recording options to create
// .m4a recordings on both Android and iOS (rather than .3gp on Android).
const recordingOptions: RecordingOptions = {
	extension: '.m4a',
	isMeteringEnabled: true,
	sampleRate: 44100,
	numberOfChannels: 2,
	bitRate: 64000,
	android: {
		extension: '.m4a',
		outputFormat: 'mpeg4',
		audioEncoder: 'aac',
	},
	ios: {
		extension: '.m4a',
		audioQuality: AudioQuality.MIN,
		outputFormat: IOSOutputFormat.MPEG4AAC,
		linearPCMBitDepth: 16,
		linearPCMIsBigEndian: false,
		linearPCMIsFloat: false,
	},
	web: Platform.OS === 'web' ? {
		mimeType: [
			// Different browsers support different audio formats.
			// In most cases, prefer audio/ogg and audio/mp4 to audio/webm because
			// Chrome and Firefox create .webm files without duration information.
			// See https://issues.chromium.org/issues/40482588
			'audio/ogg', 'audio/mp4', 'audio/webm',
		].find(type => MediaRecorder.isTypeSupported(type)) ?? 'audio/webm',
		bitsPerSecond: 128000,
	} : {},
};

const getRecordingFileName = (extension: string) => {
	return `${time.formatDateToLocal(new Date(), 'YYYY-MM-DD HH-mm-ss')} JOP${extension}`;
};

const recordingToSaveData = async (recordingUri: string|null) => {
	if (!recordingUri) throw new Error(_('Unable to access the recording file.'));

	let uri = recordingUri;
	let type: string|undefined;
	let fileName;

	if (Platform.OS === 'web') {
		// On web, we need to fetch the result (which is a blob URL) and save it in our
		// virtual file system so that it can be processed elsewhere.
		const fetchResult = await fetch(uri);
		const blob = await fetchResult.blob();

		type = recordingOptions.web.mimeType;
		const extension = `.${toFileExtension(type)}`;
		fileName = getRecordingFileName(extension);
		const file = new File([blob], fileName);

		const path = `/tmp/${uuid.create()}-${fileName}`;
		await (shim.fsDriver() as FsDriverWeb).createReadOnlyVirtualFile(path, file);
		uri = path;
	} else {
		const extension = Platform.select({
			android: recordingOptions.android.extension,
			ios: recordingOptions.ios.extension,
			default: '',
		});
		fileName = getRecordingFileName(extension);
	}

	return { uri, fileName, type };
};

const resetAudioMode = async () => {
	await setAudioModeAsync({
		allowsRecording: false,
		allowsBackgroundRecording: false,
		playsInSilentMode: false,
		shouldPlayInBackground: false,
	});
};

const useAudioRecorder = (onFileSaved: OnFileSavedCallback, onDismiss: ()=> void) => {
	const [recordingState, setRecordingState] = useState<RecorderState>(RecorderState.Idle);
	const [error, setError] = useState('');
	const recorder = useExpoAudioRecorder(recordingOptions);
	const recorderStatus = useAudioRecorderState(recorder, 100);
	const isRecordingRef = useRef(false);

	const onStartRecording = useCallback(async () => {
		try {
			setRecordingState(RecorderState.Loading);
			setError('');

			const permissionResponse = await getRecordingPermissionsAsync();
			if (permissionResponse.status !== 'granted') {
				const response = await requestRecordingPermissionsAsync();
				if (!response.granted) {
					throw new Error(_('Missing permission to record audio.'));
				}

				// Work around "This experience is currently in the background, so the audio session could not be activated"
				// See https://github.com/expo/expo/issues/21782
				await msleep(500);
			}

			await setAudioModeAsync({
				allowsRecording: true,
				allowsBackgroundRecording: true,
				playsInSilentMode: true,
				shouldPlayInBackground: true,
				// Fixes an issue where opening a recording in the iOS audio player
				// breaks creating new recordings.
				// See https://github.com/expo/expo/issues/31152#issuecomment-2341811087
				interruptionMode: 'doNotMix',
			});
			await recorder.prepareToRecordAsync();
			isRecordingRef.current = true;
			recorder.record();
			setRecordingState(RecorderState.Recording);
		} catch (error) {
			logger.error('Error starting recording:', error);
			setError(`Recording error: ${error}`);
			setRecordingState(RecorderState.Error);

			if (isRecordingRef.current) {
				isRecordingRef.current = false;
				void recorder.stop();
			}
		}
	}, [recorder]);

	const onStopRecording = useCallback(async () => {
		if (!isRecordingRef.current) return;
		isRecordingRef.current = false;
		try {
			setRecordingState(RecorderState.Processing);
			await recorder.stop();
			await resetAudioMode();

			const saveEvent = await recordingToSaveData(recorder.uri);
			onFileSaved(saveEvent);
			onDismiss();
		} catch (error) {
			logger.error('Error saving recording:', error);
			setError(`Save error: ${error}`);
			setRecordingState(RecorderState.Error);
		}
	}, [onFileSaved, onDismiss, recorder]);

	const onStartStopRecording = useCallback(async () => {
		if (recordingState === RecorderState.Idle) {
			await onStartRecording();
		} else if (recordingState === RecorderState.Recording) {
			await onStopRecording();
		}
	}, [recordingState, onStartRecording, onStopRecording]);

	useEffect(() => () => {
		if (isRecordingRef.current) {
			isRecordingRef.current = false;

			const stopRecorderOnCleanup = async () => {
				try {
					await recorder.stop();
				} catch (error) {
					logger.warn('Error stopping recorder during cleanup:', error);
				}

				await resetAudioMode();
			};

			void stopRecorderOnCleanup();
		}
	}, [recorder]);

	return { onStartRecording, onStartStopRecording, error, duration: recorderStatus.durationMillis, recordingState };
};

const AudioRecordingBanner: React.FC<Props> = props => {
	const { recordingState, onStartRecording, onStartStopRecording, duration, error } = useAudioRecorder(props.onFileSaved, props.onDismiss);
	const lastFinishRequest = useRef(props.finishRequest);
	useEffect(() => {
		if (lastFinishRequest.current === props.finishRequest) return;
		lastFinishRequest.current = props.finishRequest;
		if (recordingState === RecorderState.Recording) void onStartStopRecording();
	}, [onStartStopRecording, props.finishRequest, recordingState]);
	const startedAutomatically = useRef(false);
	const autoStart = Platform.OS === 'android';
	useEffect(() => {
		if (!autoStart || startedAutomatically.current) return;
		startedAutomatically.current = true;
		void onStartRecording();
	}, [autoStart, onStartRecording]);

	const onCancelPress = useCallback(async () => {
		if (recordingState === RecorderState.Recording) {
			const message = _('Cancelling will discard the recording. This cannot be undone. Are you sure you want to proceed?');
			if (!await shim.showConfirmationDialog(message)) return;
		}
		props.onDismiss();
	}, [recordingState, props.onDismiss]);

	const startStopButtonLabel = recordingState === RecorderState.Idle ? _('Start recording') : _('Done');
	const allowStartStop = (!autoStart && recordingState === RecorderState.Idle) || recordingState === RecorderState.Recording;
	const actions = <>
		<SecondaryButton disabled={recordingState === RecorderState.Loading || recordingState === RecorderState.Processing} onPress={onCancelPress}>{_('Cancel')}</SecondaryButton>
		<PrimaryButton
			disabled={!allowStartStop}
			onPress={onStartStopRecording}
			// Add additional accessibility information to make it clear that "Done" is
			// associated with the voice recording banner:
			accessibilityHint={recordingState === RecorderState.Recording ? _('Finishes recording') : undefined}
		>{startStopButtonLabel}</PrimaryButton>
	</>;

	const renderDuration = () => {
		if (recordingState !== RecorderState.Recording) return null;

		const durationValue = formatMsToDurationCompat(duration);
		return <Text
			accessibilityLabel={_('Duration: %s', durationValue)}
			accessibilityRole='timer'
		>{durationValue}</Text>;
	};

	return <RecordingControls
		recorderState={recordingState}
		heading={recordingState === RecorderState.Recording ? _('Recording...') : _('Voice recorder')}
		content={
			!autoStart && recordingState === RecorderState.Idle
				? _('Click "start" to attach a new voice memo to the note.')
				: error
		}
		preview={renderDuration()}
		actions={actions}
	/>;
};

export default AudioRecordingBanner;
