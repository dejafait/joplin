# Joplin Fork

Personal modifications to [Joplin](https://github.com/laurent22/joplin), retaining upstream credits and applicable licenses. This fork currently targets Android. Desktop is planned next; server modifications await license clarification.

Each feature has its own branch and internal pull request. `main` is the chosen upstream Android stable base; `release` points to the integrated feature stack. Upstream pull requests are separate and optional. Platform-scoped feature branches use `feature/mobile-...`, `feature/desktop-...`, or `feature/server-...`.

## Features
- [Mobile: notebook note counts in the sidebar and selected-notebook header](docs/fork-features/mobile-notebook-note-counts.md)
- [Mobile: Fork settings section](docs/fork-features/mobile-fork-settings.md)
- [Mobile: version in the notes header](docs/fork-features/mobile-fork-version.md)
- [Mobile: create a note in one tap](docs/fork-features/mobile-quick-note.md)
- [Mobile: configure the default note body](docs/fork-features/mobile-default-note-body.md)
- [Mobile: create a note from the clipboard](docs/fork-features/mobile-note-from-clipboard.md)
- [Mobile: add an always-visible sync button](docs/fork-features/mobile-quick-sync.md)
- [Mobile: configure selection contrast](docs/fork-features/mobile-note-selection.md)
- [Mobile: show the selection count when moving notes](docs/fork-features/mobile-move-selection-count.md)
- [Mobile: open a search result on the first tap](docs/fork-features/mobile-search-first-tap.md)
- [Mobile: keep the Markdown toolbar above the keyboard](docs/fork-features/mobile-android-ime-insets.md)
- [Mobile: show tag and tagged note counts](docs/fork-features/mobile-tag-counts.md)
- [Mobile: Preserve trailing spaces in Markdown lists](docs/fork-features/mobile-markdown-trailing-spaces.md)
- [Mobile: Play attached audio in the Markdown editor](docs/fork-features/mobile-editor-audio.md)
- [Mobile: Show a clickable table of contents in the editor](docs/fork-features/mobile-editor-toc.md)
- [Mobile: Show clickable backlinks in the editor](docs/fork-features/mobile-editor-backlinks.md)

- [Paginated Android note lists](docs/fork-features/mobile-note-list-pagination.md)

- [Mobile: Drag to reorder the editor toolbar](docs/fork-features/mobile-toolbar-drag.md)

- [Mobile: Bubble up a note](docs/fork-features/mobile-bubble-up.md)

- [Mobile: Mark empty notes](docs/fork-features/mobile-empty-note-indicator.md)

- [Mobile: Select the whole note title](docs/fork-features/mobile-select-title.md)

- [Mobile: Rename a note to w](docs/fork-features/mobile-rename-to-w.md)

- [Mobile: Undo and redo title changes](docs/fork-features/mobile-title-history.md)

- [Mobile: Separate the i → > title shortcut](docs/fork-features/mobile-title-shortcut-space.md)

- [Mobile: Distinguish Android builds in the launcher](docs/fork-features/mobile-launcher-labels.md)

- [Mobile: Display compact internal link UUIDs](docs/fork-features/mobile-link-uuid.md)

- [Mobile: Open Markdown links with one tap](docs/fork-features/mobile-editor-open-link.md)

- [Mobile: Separate newly inserted internal links](docs/fork-features/mobile-link-space.md)

- [Mobile: Start editing at the end of the first line](docs/fork-features/mobile-first-line-edit-cursor.md)

- [Mobile: Delete a marked task line in the editor](docs/fork-features/mobile-wastebasket-task-line.md)

- [Mobile: Move notes titled w to the trash](docs/fork-features/mobile-trash-w-shortcut.md)

- [Mobile: Dismiss the keyboard when leaving a note](docs/fork-features/mobile-dismiss-note-keyboard.md)

## Builds

Current Android source version `3.7.14-rc10` (upstream `android-v3.7.14`). Joplin Fork and Joplin Fork Preview have distinct package IDs. See the [RC10 release](https://github.com/dejafait/joplin/releases/tag/mobile-3.7.14-rc10).

See [upstream documentation](https://joplinapp.org/help/) for general Joplin usage.
