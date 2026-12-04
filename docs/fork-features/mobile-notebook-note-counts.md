<!-- cspell:ignore dejafait -->
# Mobile: notebook note counts

[Back to the fork](../../README.md)

## Purpose and behavior

Show each notebook's direct note total immediately after its name, with one space, as `Notebook (12)` in the mobile notebook sidebar and in the selected notebook's notes-list header. Empty notebooks show `(0)`. Notes and to-do notes are included, including completed to-dos; trashed notes and conflict copies are excluded. Subnotebooks have their own counts and are not added to their parent. Notebook titles stored in the database are never changed. Search, tag, configuration and note-editor headers retain their original behavior.

## Activation

Enable **Show note counts next to notebooks** under **Configuration → Fork**. The option is off by default and changes apply immediately. It uses the existing grouped local database count; no server changes or schema migrations are required. Changes are refreshed after note/folder item events and synchronization, with a short coalescing delay. The count is the local notebook total, not the filtered or paginated visible list size.

## Build identities

Android upstream base: `android-v3.7.12`, commit `dcfdc8f5c72fccfa515c917c1dd3ccbbe1fc5039`. Fork version: `3.7.12-rc2`, Android versionCode `209782102`. Gradle flavors: `fork` → `net.cozic.joplin.fork`; `preview` → `net.cozic.joplin.fork.preview`. The original icons and native code namespace are preserved. Fork-specific deep-link schemes avoid registering for the official application's links.

Preview must start with the upstream welcome/demo notes and standard settings. Never import real notes or production synchronization credentials. Initial device scope: the test tablet only, Preview first. Installation is by explicit ADB operation, not an automatic updater.

[Internal pull request](https://github.com/dejafait/joplin/pull/1)

## RC2 validation

Seven Jest tests, TypeScript, ESLint and the native ARM64 Release build pass. The APK manifest confirms 3.7.12-rc2 / 209782102 and the isolated Preview identity. The signed candidate verifies with APK signature schemes v2/v3 and is installed on the Android 11 test tablet, preserving application data. Both actual screens show `Welcome! (5)` immediately after the name. Only the five default welcome notes appear in the captures. The side menu is closed after validation, Preview remains in the foreground and the original rotation settings are unchanged. The initially open empty editor was exited before updating; no note text was entered.

The signed clean-source APK and SHA-256 are available in [Android 3.7.12-rc2](https://github.com/dejafait/joplin/releases/tag/mobile-3.7.12-rc2). The tagged source is the exact functional commit; subsequent documentation commits refresh this page and its captures. The installed candidate and published clean rebuild share the same application code but have separate binary hashes.

## RC1 validation

Seven Jest tests pass across two suites: count loading, empty notebooks, moves, coalescing events, synchronization refresh, listener cleanup and fork callback URL handling. TypeScript compilation and ESLint on all changed TypeScript files pass. Native Preview Release compilation and packaging pass. The unsigned APK manifest confirms version 3.7.12-rc1, the isolated Preview identity and ARM64-only libraries, with the JavaScript bundle embedded. The Preview APK signature is verified, and installation on an Android 11 test tablet succeeds. Both counters show (5) for the five default welcome notes. No production synchronization account or real notes were imported. The original home screen and rotation were restored after validation. The signed ARM64 Preview APK and SHA-256 are available in [Android 3.7.12-rc1](https://github.com/dejafait/joplin/releases/tag/mobile-3.7.12-rc1).

## RC2 screenshots

These are unmodified screenshots of the actual Android Preview, using only the upstream welcome/demo data and standard settings.

### Notebook sidebar

![Notebook sidebar showing Welcome! (5)](images/mobile-notebook-note-counts/notebooks-sidebar-rc2.png)

### Selected notebook header

![Selected notebook notes-list header showing the count (5)](images/mobile-notebook-note-counts/notes-header-rc2.png)
