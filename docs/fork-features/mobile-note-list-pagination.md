# Paginated Android note lists

Android can load All Notes and regular notebooks in batches of 50. The next batch is requested as you scroll. This lets the first notes appear after a bounded query even in a large notebook.

Enable or disable **Configuration → Fork → Load large note lists in pages**. Pagination applies to creation-date and update-date sorting. Title and manual sorting, search, tags, trash, conflicts, and multi-selection retain the existing full-list behavior.

For Preview validation, compare the toggle on and off on the same Android device with the same 15,000-note synthetic profile. Measure time from tapping the view to the first changed row, cold and warm. Scroll across several page boundaries and check ordering, duplicates, missing rows, rapid notebook switching, edits and deletes while loading, and tasks pinned at the top.
