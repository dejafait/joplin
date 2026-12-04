import Note, { PreviewsOptions } from '@joplin/lib/models/Note';
import Folder from '@joplin/lib/models/Folder';
import { setupDatabaseAndSynchronizer } from '@joplin/lib/testing/test-utils';
import noteListPage, { canPageNotes, NotePageCursor } from './noteListPage';

describe('noteListPage', () => {
	beforeEach(async () => {
		await setupDatabaseAndSynchronizer(0);
	});

	test.each([
		['ASC', true, true, true],
		['DESC', true, true, false],
		['DESC', true, false, false],
		['ASC', false, true, false],
	] as const)('matches a complete query (%s, todos first %s, show completed %s, single notebook %s)', async (dir, uncompletedTodosOnTop, showCompletedTodos, singleNotebook) => {
		const folder = await Folder.save({ title: 'Folder' });
		const other = await Folder.save({ title: 'Other' });
		for (let i = 0; i < 13; i++) {
			await Note.save({
				parent_id: i % 2 ? folder.id : other.id,
				title: `Note ${i}`,
				is_todo: i < 8 ? 1 : 0,
				todo_completed: i < 2 ? 3000 : 0,
				user_updated_time: 1000 + i % 3,
				updated_time: 1000 + i % 3,
			}, { autoTimestamp: false });
		}
		const folderId = singleNotebook ? folder.id : null;
		const options: PreviewsOptions = {
			order: [{ by: 'user_updated_time', dir }],
			uncompletedTodosOnTop,
			showCompletedTodos,
		};
		const expected = await Note.previews(folderId, {
			...options,
			order: [...options.order, { by: 'id', dir }],
		});
		const ids: string[] = [];
		let cursor: NotePageCursor = null;
		for (let i = 0; i < 10; i++) {
			const batch = await noteListPage(folderId, options, 3, cursor);
			expect(batch.notes.length).toBeLessThanOrEqual(3);
			ids.push(...batch.notes.map(note => note.id));
			cursor = batch.cursor;
			if (!cursor) break;
		}
		expect(cursor).toBeNull();
		expect(ids).toEqual(expected.map(note => note.id));
		expect(new Set(ids).size).toBe(ids.length);
	});

	test('keeps natural title sorting on the full-list path', () => {
		expect(canPageNotes([{ by: 'title', dir: 'ASC' }])).toBe(false);
		expect(canPageNotes([{ by: 'order', dir: 'DESC' }])).toBe(false);
	});
});
