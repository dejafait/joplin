import { CommandContext, CommandDeclaration, CommandRuntime } from '@joplin/lib/services/CommandService';
import { CommandRuntimeProps } from '../types';
import { AccessibilityInfo } from 'react-native';
import { _ } from '@joplin/lib/locale';

export const declaration: CommandDeclaration = {
	// For compatibility with the desktop app, this command is called "toggleVisiblePanes".
	name: 'toggleVisiblePanes',
	label: () => 'Start/stop editing',
};

export const runtime = (props: CommandRuntimeProps): CommandRuntime => {
	return {
		execute: async (_context: CommandContext) => {
			const newMode = props.getMode() === 'edit' ? 'view' : 'edit';
			props.dispatch({
				type: 'NOTE_VISIBLE_PANES_SET',
				panes: newMode === 'edit' ? ['editor'] : ['viewer'],
			});
			props.setMode(newMode);

			AccessibilityInfo.announceForAccessibility(newMode === 'view' ? _('Viewing') : _('Editing'));
		},
	};
};
