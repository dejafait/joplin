import * as React from 'react';
import { memo, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { connect } from 'react-redux';
import { Text, StyleSheet, TextStyle, View, ViewStyle, AccessibilityInfo, Platform, Pressable } from 'react-native';
import Checkbox from './Checkbox';
import IconButton from './IconButton';
import Icon from './Icon';
import shim from '@joplin/lib/shim';
import Note from '@joplin/lib/models/Note';
import time from '@joplin/lib/time';
import { themeStyle } from './global-style';
import { _ } from '@joplin/lib/locale';
import { AppState } from '../utils/types';
import { Dispatch } from 'redux';
import { NoteEntity } from '@joplin/lib/services/database/types';
import useOnLongPressProps from '../utils/hooks/useOnLongPressProps';
import MultiTouchableOpacity from './buttons/MultiTouchableOpacity';
import { escapeRegExp } from '@joplin/lib/string-utils';
import isNoteLockEnabled from '@joplin/lib/services/noteLock/isNoteLockEnabled';
import NoteLockNote from '@joplin/lib/services/noteLock/NoteLockNote';
import NoteLockSession from '@joplin/lib/services/noteLock/NoteLockSession';

export const NoteBubbleUpButton = ({ noteId, themeId, dispatch, inTitle = false }: { noteId: string; themeId: number; dispatch: Dispatch; inTitle?: boolean }) => {
	const bubbleUp = useCallback(async () => {
		try {
			const stored = await Note.load(noteId, { fields: ['id', 'is_locked', 'user_updated_time', 'encryption_applied'] });
			if (!stored || stored.encryption_applied) return;
			if (isNoteLockEnabled() && NoteLockNote.isLocked(stored) && !NoteLockSession.instance().isUnlocked()) return;
			await Note.save({ id: noteId, user_updated_time: Math.max(Date.now(), (stored.user_updated_time ?? 0) + 1) });
			dispatch({ type: 'NOTE_SORT' });
		} catch (error) {
			await shim.showErrorDialog(error.message);
		}
	}, [noteId, dispatch]);

	return <IconButton themeId={themeId} iconName='ionicon arrow-up-circle-outline' iconStyle={{ fontSize: themeStyle(themeId).icon.fontSize, transform: [{ scale: inTitle ? 1.25 : 1.12 }] }} containerStyle={{ padding: 0, alignSelf: 'center', marginLeft: inTitle ? 6 : 0, marginRight: 4 }} description={_('Bubble up note')} onPress={() => { void bubbleUp(); }} />;
};

interface Props {
	showBubbleUp?: boolean;
	showTrashWShortcut?: boolean;
	markEmptyNotes?: boolean;
	defaultNoteBody?: string;
	dispatch: Dispatch;
	themeId: number;
	note: NoteEntity;
	noteSelectionEnabled: boolean;
	selectedNoteIds: string[];
	selectedNoteColor?: string;
	highlightedWord?: string;
	index?: number;
}

const useStyles = (themeId: number, showTopBorder: boolean, selectedNoteColor: string) => {
	return useMemo(() => {
		const theme = themeStyle(themeId);

		const listItemDivider: ViewStyle = {
			borderTopWidth: showTopBorder ? 1 : 0,
			borderTopColor: theme.dividerColor,
			marginLeft: theme.marginLeft,
			marginRight: theme.marginRight,
		};

		const selectionWrapper: ViewStyle = {
			flexDirection: 'row',
			// backgroundColor: theme.backgroundColor,
		};

		const listItemPressable: ViewStyle = {
			flexGrow: 1,
			flexShrink: 1,
			alignSelf: 'stretch',
			paddingTop: theme.marginTop,
			paddingBottom: theme.marginBottom,
		};
		const listItemPressableWithCheckbox: ViewStyle = {
			...listItemPressable,
			paddingRight: theme.marginRight,
		};
		const listItemPressableWithoutCheckbox: ViewStyle = {
			...listItemPressable,
			paddingLeft: theme.marginLeft,
			paddingRight: theme.marginRight,
		};

		const listItemText: TextStyle = {
			flexShrink: 1,
			color: theme.color,
			fontSize: theme.fontSize,
		};

		const listItemTextWithCheckbox = { ...listItemText };

		const selectionWrapperSelected = { ...selectionWrapper };
		const selectionColor = /^#[0-9a-f]{6}$/i.test(selectedNoteColor) ? selectedNoteColor : theme.selectedColor;
		selectionWrapperSelected.backgroundColor = selectionColor;
		selectionWrapperSelected.borderColor = selectionColor;
		selectionWrapperSelected.borderTopWidth = 1;
		selectionWrapperSelected.borderBottomWidth = 1;
		selectionWrapperSelected.marginVertical = -1;

		return StyleSheet.create({
			listItemDivider,
			listItemText,
			selectionWrapper,
			listItemPressableWithoutCheckbox,
			listItemPressableWithCheckbox,
			listItemTextWithCheckbox,
			highlightedText: {
				backgroundColor: theme.searchMarkerBackgroundColor,
				color: theme.searchMarkerColor,
			},
			selectionWrapperSelected,
			checkboxStyle: {
				color: theme.color,
				paddingLeft: theme.marginLeft,
				paddingRight: 10,
			},
			checkedOpacityStyle: {
				opacity: 0.4,
			},
			uncheckedOpacityStyle: { },
		});
	}, [themeId, showTopBorder, selectedNoteColor]);
};

const NoteItemComponent: React.FC<Props> = memo(props => {
	const styles = useStyles(props.themeId, props.index !== 0, props.selectedNoteColor ?? '');
	const suppressPressUntilRef = useRef(0);

	const { markEmptyNotes, defaultNoteBody, dispatch } = props;
	const note = props.note ?? {};
	const [emptyNoteId, setEmptyNoteId] = useState<string>(null);
	useEffect(() => {
		let cancelled = false;
		setEmptyNoteId(null);
		if (Platform.OS !== 'android' || !markEmptyNotes || !note?.id || note.encryption_applied) return undefined;
		const updateEmptyMarker = async () => {
			try {
				const result = await Note.load(note.id, { fields: ['id', 'body', 'is_locked'] });
				if (cancelled || !result) return;
				if (isNoteLockEnabled() && NoteLockNote.isLocked(result) && !NoteLockSession.instance().isUnlocked()) return;
				const body = result.body ?? '';
				const trimmed = body.trim();
				const title = note.title ?? '';
				if (!trimmed || body === defaultNoteBody || body === '- [ ] o' || body === title || body === `- [ ] ${title}`) {
					setEmptyNoteId(note.id);
				}
			} catch {
				// Keep the marker hidden if the body is unavailable.
			}
		};
		void updateEmptyMarker();
		return () => { cancelled = true; };
	}, [defaultNoteBody, markEmptyNotes, note?.id, note?.title, note?.updated_time, note?.encryption_applied]);

	const showTrashW = props.showTrashWShortcut && note.title === 'w' && !note.deleted_time;
	const trashW = useCallback(async () => {
		try {
			const stored = await Note.load(note.id, { fields: ['id', 'title', 'deleted_time', 'is_locked', 'encryption_applied'] });
			if (!stored || stored.title !== 'w' || stored.deleted_time || stored.encryption_applied) return;
			if (isNoteLockEnabled() && NoteLockNote.isLocked(stored) && !NoteLockSession.instance().isUnlocked()) return;
			await Note.batchDelete([note.id], { toTrash: true, sourceDescription: 'Trash w shortcut' });
		} catch (error) {
			await shim.showErrorDialog(error.message);
		}
	}, [note.id]);

	const todoCheckbox_change = useCallback(async (checked: boolean) => {
		if (!props.note) return;

		// Duplicates the locked-note guard in app-desktop/gui/NoteListItem/NoteListItem.tsx.
		if (isNoteLockEnabled()) {
			const lockState = await Note.load(props.note.id, { fields: ['is_locked'] });
			if (NoteLockNote.isLocked(lockState) && !NoteLockSession.instance().isUnlocked()) {
				throw new Error('Cannot change a locked note while the session is locked');
			}
		}

		const newNote = {
			id: props.note.id,
			todo_completed: checked ? time.unixMs() : 0,
		};
		await Note.save(newNote);

		props.dispatch({ type: 'NOTE_SORT' });
	}, [props.note, props.dispatch]);

	const onPress = useCallback(() => {
		// Suppress touch release triggers during interval, to avoid conflicting with right click event handling on web
		if (Date.now() < suppressPressUntilRef.current) return;
		if (!props.note) return;
		if (props.note.encryption_applied) return;

		if (props.noteSelectionEnabled) {
			props.dispatch({
				type: 'NOTE_SELECTION_TOGGLE',
				id: props.note.id,
			});
		} else {
			props.dispatch({
				type: 'NAV_GO',
				routeName: 'Note',
				noteId: props.note.id,
			});
		}
	}, [props.note, props.noteSelectionEnabled, props.dispatch]);

	const onLongPress = useCallback(() => {
		const now = Date.now();
		// Suppress duplicate long press triggers during interval, to avoid conflicting with right click event handling on web
		if (now < suppressPressUntilRef.current) return;
		suppressPressUntilRef.current = now + 500;

		if (!props.note) return;

		if (!props.noteSelectionEnabled) {
			AccessibilityInfo.announceForAccessibility(_('Entering selection mode'));
		}

		props.dispatch({
			type: props.noteSelectionEnabled ? 'NOTE_SELECTION_TOGGLE' : 'NOTE_SELECTION_START',
			id: props.note.id,
		});
	}, [props.dispatch, props.note, props.noteSelectionEnabled]);


	const isTodo = !!Number(note.is_todo);
	const checkboxChecked = !!Number(note.todo_completed);

	const checkboxStyle = styles.checkboxStyle;
	const listItemTextStyle = isTodo ? styles.listItemTextWithCheckbox : styles.listItemText;
	const opacityStyle = isTodo && checkboxChecked ? styles.checkedOpacityStyle : styles.uncheckedOpacityStyle;
	const isSelected = props.noteSelectionEnabled && props.selectedNoteIds.includes(note.id);

	const selectionWrapperStyle = isSelected ? styles.selectionWrapperSelected : styles.selectionWrapper;

	const noteTitle = Note.displayTitle(note);
	const highlightedWord = props.highlightedWord;
	const displayedNoteTitle = highlightedWord ? noteTitle.split(new RegExp(`(${escapeRegExp(highlightedWord)})`, 'i')).map((part, index) => {
		return part.toLowerCase() === highlightedWord.toLowerCase() ? <Text key={index} style={styles.highlightedText}>{part}</Text> : part;
	}) : noteTitle;
	const selectDeselectLabel = isSelected ? _('Deselect') : _('Select');
	const onLongPressProps = useOnLongPressProps({ onLongPress, actionDescription: selectDeselectLabel });

	const todoCheckbox = isTodo ? <Checkbox
		style={checkboxStyle}
		checked={checkboxChecked}
		onChange={todoCheckbox_change}
		accessibilityLabel={_('to-do: %s', noteTitle)}
	/> : null;

	const pressableProps = {
		style: isTodo ? styles.listItemPressableWithCheckbox : styles.listItemPressableWithoutCheckbox,
		accessibilityHint: props.noteSelectionEnabled ? '' : _('Opens note'),
		'aria-pressed': props.noteSelectionEnabled ? isSelected : undefined,
		accessibilityState: { selected: isSelected },
		...onLongPressProps,
	};
	return (
		<View style={opacityStyle}>
			<View style={styles.listItemDivider}/>
			<MultiTouchableOpacity
				{...pressableProps}
				containerProps={{
					style: selectionWrapperStyle,
				}}
				onPress={onPress}
				beforePressable={todoCheckbox}
				afterPressable={Platform.OS === 'android' && !props.noteSelectionEnabled && !note.encryption_applied && <>
					{showTrashW && <Pressable
						accessibilityRole='button'
						accessibilityLabel={_('Move note to trash')}
						style={{ alignSelf: 'center', marginRight: 4, alignItems: 'center', justifyContent: 'center' }}
						onPress={() => { void trashW(); }}
					>
						<Icon name='ionicon ellipse-outline' style={{ transform: [{ scale: 1.12 }], fontSize: themeStyle(props.themeId).icon.fontSize, color: themeStyle(props.themeId).color }} accessibilityLabel={null}/>
						<Text style={{ position: 'absolute', includeFontPadding: false, fontWeight: 'bold', color: themeStyle(props.themeId).color }}>W</Text>
					</Pressable>}
					{showTrashW && note.id !== emptyNoteId && <View style={{ width: themeStyle(props.themeId).icon.fontSize, marginRight: 4 }}/>}
					{note.id === emptyNoteId && <Icon name='ionicon document-outline' style={{ fontSize: themeStyle(props.themeId).icon.fontSize, color: themeStyle(props.themeId).color, marginRight: 4, alignSelf: 'center' }} accessibilityLabel={_('Empty note')} />}
					{props.showBubbleUp && <NoteBubbleUpButton noteId={note.id} themeId={props.themeId} dispatch={dispatch} />}
				</>}
			>
				<Text style={listItemTextStyle}>{displayedNoteTitle}</Text>
			</MultiTouchableOpacity>
		</View>
	);
});

export default connect((state: AppState) => {
	return {
		themeId: state.settings.theme,
		noteSelectionEnabled: state.noteSelectionEnabled,
		selectedNoteIds: state.selectedNoteIds,
		selectedNoteColor: state.settings['fork.selectedNoteColor'],
		showBubbleUp: state.settings['fork.showBubbleUp'],
		markEmptyNotes: state.settings['fork.markEmptyNotes'],
		showTrashWShortcut: state.settings['fork.showTrashWShortcut'],
		defaultNoteBody: state.settings['fork.newNoteBody'],
	};
})(NoteItemComponent);
