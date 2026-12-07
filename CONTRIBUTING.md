# Feedback and local development

[Report a bug or suggest a feature](https://github.com/sunny-stare/Resume-Studio/issues). Describe what you expected and what actually happened. For security concerns, follow [the private reporting guidance](SECURITY.md).

The [license](LICENSE) permits private changes for personal use. Please discuss a proposed code contribution and obtain written permission before posting a patch, sharing a modified copy or opening a pull request. A feature request alone does not grant redistribution rights.

The fastest way to explain a bug is with a small fictional resume and the job text that triggers it. Start with [Alex's profile](examples/master.json). Keep personal resumes and employer documents out of issues and patches.

## Make a change

Use Node.js 22.14 or newer and an installed Chrome browser. Run `npm ci` once, then `npm start`. Restart after changing the server, UI or renderer. The server bundles the React application in memory at startup.

| I want to change… | Start here |
| --- | --- |
| Editor controls or assistant commands | [UI](src/ui.tsx) and [styles](src/ui.css) |
| First-run behavior | [Workspace setup](src/bootstrap.mjs) |
| Profile validation or evidence rules | [Model](src/model.mjs) and [schema](schemas/resume.schema.json) |
| Matching or cover letters | [Job analysis](src/jobs.mjs) and [scoring guide](docs/TAILORING_PROTOCOL.md) |
| Autosave, history or approval | [Store](src/store.mjs) and [server](server.mjs) |
| Print layout or PDF checks | [Rendering guide](docs/LAYOUT_SPEC.md) |

## Verify the change

```sh
npm run check
```

This runs the UI type check, Node tests, Chrome workflow and PDF fixtures. The browser tests need a free loopback port and permission to run Chrome. They create isolated workspaces under `tmp/`. They don't need API credentials.

For a narrower run, use `npm test` for the application or `npm run test:pdf` for print fixtures. For a UI change, run `node tests/screenshots.mjs` to regenerate both README images from a new fictional workspace. Inspect the images before including them.

A good patch explains the problem, what changed and how you checked it. Add a regression case for fixes that touch evidence, approval, conflicts or PDF output. Before sharing a diff, check that it contains no candidate files, private paths, keys, generated exports or real job descriptions.
