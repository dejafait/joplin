import { useEffect, useState } from 'react';
import Folder from '@joplin/lib/models/Folder';
import eventManager, { EventName, ItemChangeEvent } from '@joplin/lib/eventManager';
import { ModelType } from '@joplin/lib/BaseModel';
import { reg } from '@joplin/lib/registry';

export const notebookCountSuffix = (count: number|undefined) => count === undefined ? '' : ` (${count})`;

const useNotebookNoteCounts = (enabled = true) => {
	const [counts, setCounts] = useState<Record<string, number>|null>(null);

	useEffect(() => {
		if (!enabled) {
			setCounts(null);
			return undefined;
		}

		let mounted = true;
		let running = false;
		let pending = false;
		let timer: ReturnType<typeof setTimeout>|null = null;

		const refresh = async () => {
			if (running) {
				pending = true;
				return;
			}
			running = true;
			try {
				do {
					pending = false;
					const updated = await Folder.noteCountsByFolderId();
					if (mounted) setCounts(updated);
				} while (mounted && pending);
			} catch (error) {
				reg.logger().error('Could not refresh notebook note counts', error);
			} finally {
				running = false;
			}
		};

		const scheduleRefresh = () => {
			if (timer !== null) return;
			timer = setTimeout(() => {
				timer = null;
				void refresh();
			}, 150);
		};
		const onItemChange = (event: ItemChangeEvent) => {
			if (event.itemType === ModelType.Note || event.itemType === ModelType.Folder) scheduleRefresh();
		};

		eventManager.on(EventName.ItemChange, onItemChange);
		eventManager.on(EventName.SyncComplete, scheduleRefresh);
		eventManager.on(EventName.SessionEstablished, scheduleRefresh);
		void refresh();

		return () => {
			mounted = false;
			if (timer !== null) clearTimeout(timer);
			eventManager.off(EventName.ItemChange, onItemChange);
			eventManager.off(EventName.SyncComplete, scheduleRefresh);
			eventManager.off(EventName.SessionEstablished, scheduleRefresh);
		};
	}, [enabled]);

	return enabled ? counts : null;
};

export default useNotebookNoteCounts;
