import Note, { PreviewsOptions, PreviewsOrder } from '@joplin/lib/models/Note';
import { NoteEntity } from '@joplin/lib/services/database/types';

export const notePageSize = 50;
const dateFields = ['user_updated_time', 'user_created_time'] as const;

export function canPageNotes(order: PreviewsOrder[]): boolean {
	return order.length === 1 && dateFields.some(field => field === order[0].by) &&
		(order[0].dir === 'ASC' || order[0].dir === 'DESC');
}

export interface NotePageCursor {
	note: NoteEntity;
	openTodos: boolean;
}

export default async function noteListPage(folderId: string, options: PreviewsOptions, size: number, cursor: NotePageCursor = null) {
	const { by, dir } = options.order[0];
	const field = dateFields.find(field => field === by);
	const comparison = dir === 'ASC' ? '>' : '<';
	const order = [...options.order, { by: 'id', dir }];
	const groupTodos = options.uncompletedTodosOnTop;
	const groups = groupTodos && (!cursor || cursor.openTodos) ? [true, false] : [false];
	const notes: NoteEntity[] = [];

	for (const openTodos of groups) {
		const conditions: string[] = [];
		const conditionsParams: (number|string)[] = [];
		if (groupTodos) {
			conditions.push(openTodos ? '(is_todo = 1 AND (todo_completed <= 0 OR todo_completed IS NULL))' :
				'(is_todo = 0 OR (is_todo = 1 AND todo_completed > 0))');
		}
		if (cursor && cursor.openTodos === openTodos) {
			const timestamp = cursor.note[field] ?? null;
			let dateCondition = `${field} > ?`;
			if (timestamp === null) {
				dateCondition = dir === 'ASC' ? `${field} IS NOT NULL` : '0';
			} else if (dir === 'DESC') {
				dateCondition = `(${field} < ? OR ${field} IS NULL)`;
			}
			conditions.push(`(${dateCondition} OR (${field} IS ? AND id ${comparison} ?))`);
			if (timestamp !== null) conditionsParams.push(timestamp);
			conditionsParams.push(timestamp, cursor.note.id);
		}
		const batch = await Note.previews(folderId, {
			...options,
			order,
			conditions,
			conditionsParams,
			uncompletedTodosOnTop: false,
			limit: size + 1 - notes.length,
		});
		if (notes.length + batch.length > size) {
			notes.push(...batch.slice(0, size - notes.length));
			// A full preceding group can use its last row as the boundary
			// while the next query moves into this group.
			const last = notes[notes.length - 1];
			const lastInOpenTodos = !!groupTodos && !!last.is_todo && !(last.todo_completed > 0);
			return { notes, cursor: { note: last, openTodos: lastInOpenTodos } };
		}
		notes.push(...batch);
	}
	return { notes, cursor: null };
}
