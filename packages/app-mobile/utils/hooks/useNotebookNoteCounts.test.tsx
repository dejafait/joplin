import { act, renderHook, waitFor } from '@testing-library/react-native';
import Folder from '@joplin/lib/models/Folder';
import eventManager, { EventName } from '@joplin/lib/eventManager';
import { ModelType } from '@joplin/lib/BaseModel';
import useNotebookNoteCounts, { notebookCountSuffix } from './useNotebookNoteCounts';

describe('useNotebookNoteCounts', () => {
	afterEach(() => jest.restoreAllMocks());

	test('loads all direct counts and formats empty notebooks after loading', async () => {
		const load = jest.spyOn(Folder, 'noteCountsByFolderId').mockResolvedValue({ parent: 2, child: 3 });
		const { result, unmount } = renderHook(() => useNotebookNoteCounts());
		expect(result.current).toBeNull();
		await waitFor(() => expect(result.current).toEqual({ parent: 2, child: 3 }));
		expect(notebookCountSuffix(result.current.parent)).toBe(' (2)');
		expect(notebookCountSuffix(result.current.empty ?? 0)).toBe(' (0)');
		expect(notebookCountSuffix(undefined)).toBe('');
		expect(load).toHaveBeenCalledTimes(1);
		unmount();
	});

	test('refreshes both source and destination after note moves and coalesces events', async () => {
		const load = jest.spyOn(Folder, 'noteCountsByFolderId').mockResolvedValue({ source: 2 });
		const { result, unmount } = renderHook(() => useNotebookNoteCounts());
		await waitFor(() => expect(result.current).toEqual({ source: 2 }));
		load.mockResolvedValue({ source: 1, destination: 1 });
		act(() => {
			for (let i = 0; i < 10; i++) eventManager.emit(EventName.ItemChange, { itemType: ModelType.Note, itemId: 'moved', changeId: '', eventType: 2 });
		});
		await waitFor(() => expect(result.current).toEqual({ source: 1, destination: 1 }));
		expect(load).toHaveBeenCalledTimes(2);
		unmount();
	});

	test('refreshes after synchronization and removes listeners on unmount', async () => {
		const load = jest.spyOn(Folder, 'noteCountsByFolderId').mockResolvedValue({ folder: 1 });
		const { result, unmount } = renderHook(() => useNotebookNoteCounts());
		await waitFor(() => expect(result.current).toEqual({ folder: 1 }));
		load.mockResolvedValue({});
		act(() => { eventManager.emit(EventName.SyncComplete, { withErrors: false }); });
		await waitFor(() => expect(result.current).toEqual({}));
		unmount();
		const calls = load.mock.calls.length;
		act(() => { eventManager.emit(EventName.SyncComplete, { withErrors: false }); });
		await new Promise(resolve => setTimeout(resolve, 200));
		expect(load).toHaveBeenCalledTimes(calls);
	});
});
