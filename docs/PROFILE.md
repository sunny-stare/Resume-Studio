# Bring your own resume

Resume Studio works from structured facts. There is no automatic PDF import. Start with the document you already use and enter the details you want to reuse.

## If you've opened the demo

1. Open **Master profile** and replace the contact details, including the portfolio URL and source.
2. Replace Alex's example records with your own, or mark them **retired**. Check every section, including the summary and activities. Changing the name alone leaves the fictional work history in place.
3. Choose **+ Fact** for new entries. Set the type, source and value. A source can be “My work history” or “Degree certificate”. You don't need to upload proof.
4. Mark accurate records **confirmed**, then click **Save for confirmation**. Review the pending changes and select **Confirm profile**.
5. Create a **New application** from the updated profile. An existing draft keeps its earlier facts. **Rebuild draft from master** replaces its working content and saves a version first.

Keep at least one confirmed summary, role, project or group of skills. A pending record is useful for a date you want to check. A planned project belongs in your notes until you finish it.

## If you haven't started the server yet

For a clean first run, copy [the sample profile](../examples/master.json) to `data/master.json` and edit only the copy. The following PowerShell commands stop if a data folder already exists.

```powershell
if (Test-Path ./data) { throw "Use the profile editor for an existing workspace." }
New-Item -ItemType Directory ./data
Copy-Item ./examples/master.json ./data/master.json
```

Replace the identity, source, links and all sample records before starting. Keep each fact ID unique and stable. The first draft uses the first accepted role as its headline when available. Don't edit the tracked example with personal information.

## What goes into a fact?

The **Fact value** box accepts JSON. Use double quotes around a single text value. Skills take a list such as `["Python", "SQL"]`. For a role, paste just the object below.

```json
{
  "role": "Research Assistant",
  "organization": "Example City Lab",
  "start": "2021-06",
  "end": "2023-03",
  "work": "Cleaned survey responses and mapped gaps in bus service."
}
```

Use `null` for an ongoing role's end date. For education, keep `actualGraduation` empty until you know the date. Projects use `name`, `details` and `stack`. Each item in `details` becomes a bullet. Links take a label and an HTTPS URL.

## Correcting a mistake

For a typo in one draft, edit it directly. For an incorrect employer or degree, correct the master and rebuild the affected draft. If the app detects an external edit while you're typing, copy your unsaved text, reload, and merge the changes manually. **Versions** restores a saved draft as a new revision.
