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

## Builds

Current target: Android `3.7.12-rc3`, with distinct **Joplin Fork** and **Joplin Fork Preview** packages. Preview uses only demo data and standard settings. The signed Preview APK, checksum and validation results are available in [Android 3.7.12-rc2](https://github.com/dejafait/joplin/releases/tag/mobile-3.7.12-rc2). No desktop or server binaries are included at this stage.

See [upstream documentation](https://joplinapp.org/help/) for general Joplin usage.
