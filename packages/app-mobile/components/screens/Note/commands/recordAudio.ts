import CommandService, { CommandDeclaration, CommandRuntime } from '@joplin/lib/services/CommandService';
import { _ } from '@joplin/lib/locale';
import { AttachFileAction } from './attachFile';

export const declaration: CommandDeclaration = {
	name: 'recordAudio',
	label: () => _('Record audio'),
	iconName: 'material microphone-outline',
};

export const runtime = (): CommandRuntime => ({
	execute: async () => {
		await CommandService.instance().execute('attachFile', '', { action: AttachFileAction.RecordAudio });
	},
	enabledCondition: '!noteIsReadOnly',
});
