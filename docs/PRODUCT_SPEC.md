# How Resume Studio works

A profile answers “What have I done?” An application answers “Which parts matter for this job?” The distinction is why changing a target headline doesn't rename a past role.

## Follow one edit

1. The React editor in [ui.tsx](../src/ui.tsx) updates the page immediately. After a short pause it posts the draft and the revision it started from.
2. [The local server](../server.mjs) checks the origin and request size. [The model](../src/model.mjs) validates the [resume schema](../schemas/resume.schema.json), IDs, links and evidence references.
3. [The store](../src/store.mjs) rejects stale edits, records a snapshot with its parent and changes, then replaces each working file through a temporary file. A new revision clears prior approvals.
4. A background job renders the page in Chrome. A newer edit supersedes older work. Failed checks leave the last good preview available.
5. The UI polls for changes about once a second. External edits to the active draft appear automatically unless there is unsaved work.

## Files worth knowing

| Path | Purpose |
| --- | --- |
| `data/master.json` | Current profile |
| `data/pending.json` and `data/profile-history/` | Changes awaiting confirmation and previous profile records |
| `data/draft.json` | Initial draft used to create the first application |
| `data/applications/<id>/draft.json` | Active working copy for one application |
| `data/applications/<id>/versions/` | Saved snapshots with source profile, parent, timestamp and diff |
| `data/applications/<id>/state.json` | Server-owned application state, approvals and export history |
| `data/applications/<id>/progress.json` | Recent events and PDF check results |
| `tmp/<id>/` | Last successful draft PDF and page image |
| `exports/<id>/<export-id>/` | Approved PDF and its manifest |

A profile change only affects an existing application after a rebuild. Undo, redo and restore each create a new revision. A cover letter records the resume hash that informed it. Changing that resume means the letter needs another review.

## Local interface

The server bundles the UI with esbuild on startup. Restart it after changing source files. `GET /state` reads an application and its current checks. `POST /action` handles edits and review decisions. PDF and PNG routes serve previews, and `GET /export` downloads a recorded export. These routes serve the included UI and may change with it.

For file-based edits, only change the application draft or the [proposal inbox](TAILORING_PROTOCOL.md). Use a temporary file and rename it into place to avoid partial reads. Stop the server before restoring a backup. Restore the whole data directory together so revisions and approvals stay consistent.
