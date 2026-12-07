# Privacy and security

Resume Studio is a single-user desktop workflow served over local HTTP. It binds to `127.0.0.1` and checks the request host and origin. It has no account system, encryption at rest or access controls for other processes on your computer. Don't expose it through a public tunnel or a shared server.

## What leaves the computer?

Installing dependencies contacts the npm registry. Once installed, editing, matching, cover letters and PDF generation work without a provider. Job URLs are stored as references. The app doesn't fetch their contents. Opening a link yourself can take you to an external site.

**Optional OpenAI ranking** requires `STUDIO_API_KEY` and `STUDIO_MODEL` in the server's environment. Select a model that supports JSON responses through Chat Completions. The app asks for consent each time you choose **Ask configured provider**.

The request includes the selected model, ranking instructions, option IDs, field paths, requirement counts and a list of requirement categories, weights and match labels. It excludes contact details, resume text, job text, cover letters and attachments. Only IDs from the local option list are accepted. API usage may incur charges. Leave both variables unset to work entirely without this integration.

## What stays on disk?

- `data/` includes profile history, pasted jobs, working drafts, review decisions and extracted PDF text.
- `tmp/` includes previews, browser test files and temporary documents.
- `exports/` contains the PDFs you approve and their manifests.

These directories are ignored by Git. Ignore rules cannot protect files you force-add, copy elsewhere or previously tracked. Keep private records out of `examples/`, screenshots, test fixtures, issues and pull requests. Use a private encrypted backup if you need to move between computers.

## Reporting an issue

For a privacy or security problem, use the repository's private vulnerability reporting option if available, or contact the maintainer privately. Share a minimal fictional example, the affected version and the steps to reproduce it. Never include an API key, a real application folder or an unredacted screenshot.
