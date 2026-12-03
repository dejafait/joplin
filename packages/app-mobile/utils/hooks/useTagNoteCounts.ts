import { useEffect, useState } from 'react';
import { ModelType } from '@joplin/lib/BaseModel';
import eventManager, { EventName, ItemChangeEvent } from '@joplin/lib/eventManager';
import useQueuedAsyncEffect from '@joplin/lib/hooks/useQueuedAsyncEffect';
import Tag from '@joplin/lib/models/Tag';
import { reg } from '@joplin/lib/registry';

interface TagCounts {
	total: number;
	byId: Record<string, number>;
}

const useTagNoteCounts = (enabled: boolean) => {
	const [counts, setCounts] = useState<TagCounts|null>(null);
	const [revision, setRevision] = useState(0);

	useEffect(() => {
		if (!enabled) return undefined;
		const refresh = () => setRevision(previous => previous + 1);
		const onItemChange = (event: ItemChangeEvent) => {
			if ([ModelType.Tag, ModelType.NoteTag, ModelType.Note].includes(event.itemType)) refresh();
		};
		eventManager.on(EventName.ItemChange, onItemChange);
		eventManager.on(EventName.SyncComplete, refresh);
		return () => {
			eventManager.off(EventName.ItemChange, onItemChange);
			eventManager.off(EventName.SyncComplete, refresh);
		};
	}, [enabled]);

	useQueuedAsyncEffect(async event => {
		if (!enabled) {
			setCounts(null);
			return;
		}
		try {
			const [tags, counts] = await Promise.all([Tag.all({ fields: ['id'] }), Tag.allWithNotes()]);
			if (event.cancelled) return;
			setCounts({
				total: tags.length,
				byId: Object.fromEntries(counts.map(tag => [tag.id, Number(tag.note_count)])),
			});
		} catch (error) {
			reg.logger().error('Could not refresh tag counts', error);
		}
	}, [enabled, revision], { interval: 200 });

	return enabled ? counts : null;
};

export default useTagNoteCounts;
