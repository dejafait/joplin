import CommandService, { CommandDeclaration, CommandRuntime } from '@joplin/lib/services/CommandService';
import { _ } from '@joplin/lib/locale';
import { AttachFileAction } from './attachFile';
import { CommandRuntimeProps } from '../types';

export const declaration: CommandDeclaration = {
	name: 'recordAudio',
	label: () => _('Record audio'),
	iconName: 'material microphone-outline',
};

export const runtime = (props: CommandRuntimeProps): CommandRuntime => ({
	execute: async () => {
		if (props.finishAudioRecording?.()) return;
		await CommandService.instance().execute('attachFile', '', { action: AttachFileAction.RecordAudio });
	},
	enabledCondition: '!noteIsReadOnly',
});
