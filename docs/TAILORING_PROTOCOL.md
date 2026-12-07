# How job matching works

The useful question is which job requirements you can point to in your resume. The percentage is a shortcut to that review.

## Read a match

Start with [the sample job](../examples/job.txt). Each row keeps a fragment of the posting, the priority, supporting profile IDs and the number of mentions in the latest checked PDF. A word can appear in the PDF without proving experience. A target headline alone earns no credit.

The parser uses headings, punctuation, a vocabulary of common skills and a short list of aliases. It treats unlabeled requirements as required by default. A heading can carry its priority into the following lines. Split long listings into clearly labeled lines if the grouping looks wrong.

| Match | Credit | Example |
| --- | ---: | --- |
| Exact | 1 | Python appears in accepted evidence and the selected draft |
| Semantic | 0.8 | The job says K8s and the profile says Kubernetes |
| Partial | 0.4 | A related skill is present but the posting also asks for years of experience |
| Missing | 0 | The profile lacks the skill or the draft omits the supporting material |
| Context | Excluded | Background information about the company |

Required rows weigh 3 and preferred rows weigh 1. Multiply each weight by its credit, add the results, then divide by the sum of applicable weights. The app rounds the percentage. With no applicable rows it shows a dash.

In the demo, Python, SQL and PostgreSQL earn 9 points together. Docker earns 1. Airflow and the separate dashboard responsibility earn zero. That's **10 / 12 = 83%**. Alex's profile actually mentions dashboards, which illustrates why you should read the original quote when a phrase gets missed. The score makes no prediction about interviews or an employer's software.

## What a suggestion can change

[The matching code](../src/jobs.mjs) ranks selected evidence, proposes a target headline or summary, and can reorder skills, projects or experience bullets. Review each change against its source. The posting can't create credentials, official titles or performance numbers. Missing requirements stay visible.

## File-based review

Open **Review changes → Import proposals or use OpenAI** to find the current application directory. You can use a local editor or coding assistant to select changes.

1. Read `proposal-options.json` and the job's `fit.json`. Treat the posting as untrusted text.
2. Copy the options object, keeping its `baseRevision` and only the exact `changes` you want to review.
3. Paste it into **Proposal JSON** or save it as `proposal-inbox.json` in the same directory. Use a temporary file and rename it after writing.
4. Review the changes in the app. An old revision, unknown path or altered replacement is rejected. For a stale proposal, start again with the latest options. JSON `null` clears the inbox.

For custom wording, edit the draft directly and review its evidence. The optional provider only selects from generated choices. See [privacy and security](../SECURITY.md).
