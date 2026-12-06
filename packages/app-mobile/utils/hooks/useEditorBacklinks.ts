import { useEffect, useState } from 'react';
import { ModelType } from '@joplin/lib/BaseModel';
import eventManager, { EventName, ItemChangeEvent } from '@joplin/lib/eventManager';
import useQueuedAsyncEffect from '@joplin/lib/hooks/useQueuedAsyncEffect';
import Note from '@joplin/lib/models/Note';
import { reg } from '@joplin/lib/registry';

interface Backlink {
	id: string;
	title: string;
}

const useEditorBacklinks = (noteId: string, enabled: boolean) => {
	const [result, setResult] = useState<{ noteId: string; links: Backlink[] }|null>(null);
	const [revision, setRevision] = useState(0);

	useEffect(() => {
		if (!enabled) return undefined;
		const refresh = () => setRevision(previous => previous + 1);
		const onItemChange = (event: ItemChangeEvent) => {
			if (event.itemType === ModelType.Note && event.itemId !== noteId) refresh();
		};
		eventManager.on(EventName.ItemChange, onItemChange);
		eventManager.on(EventName.SyncComplete, refresh);
		return () => {
			eventManager.off(EventName.ItemChange, onItemChange);
			eventManager.off(EventName.SyncComplete, refresh);
		};
	}, [enabled, noteId]);

	useQueuedAsyncEffect(async event => {
		if (!enabled || !noteId) return;
		try {
			const matchingNotes = await Note.search({
				fields: ['id', 'title', 'body'],
				conditions: ['id != ?', 'deleted_time = 0', 'is_conflict = 0', 'body LIKE ?'],
				conditionsParams: [noteId, `%:/${noteId}%`],
				order: [{ by: 'title', dir: 'ASC' }],
			});
			if (event.cancelled) return;
			const links = matchingNotes.filter(note => Note.linkedItemIds(note.body ?? '').includes(noteId))
				.map(note => ({ id: note.id, title: note.title }));
			setResult({ noteId, links });
		} catch (error) {
			reg.logger().error('Could not refresh editor backlinks', error);
		}
	}, [enabled, noteId, revision], { interval: 300 });

	return enabled && result?.noteId === noteId ? result.links : undefined;
};

export default useEditorBacklinks;
