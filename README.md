# Resume Studio

Built by [Sunny Jha](https://github.com/sunny-stare) · [Official repository](https://github.com/sunny-stare/Resume-Studio) · [Personal use only](LICENSE)

**Stop pasting your resume into ChatGPT every time you find a job.**

You know the routine. Paste your resume. Paste the job description. Ask for a rewrite. Remind it that you never used Kubernetes. Spend twenty minutes getting the last bullet back onto page one.

Then another job opens up.

Resume Studio keeps your work history in one place. Give each job its own draft, see which requirements you can back up, and review the changes beside the actual page. When a recruiter calls three weeks later, you can find the exact PDF you sent.

**Runs locally · No account · No API key required · One-page A4 PDFs**

[Get started](#get-started) · [Try the demo](#try-the-demo) · [Use your own profile](docs/PROFILE.md) · [Report a bug](CONTRIBUTING.md) · [License](#license-and-credit)

![Resume Studio with a fictional profile open beside its live A4 preview](docs/images/editor.png)

## Get started

You'll need **Node.js 22.14 or newer**, npm, and **Google Chrome**. Windows is the tested platform. With Git installed, run the commands below. If you already downloaded the project, open its folder and start at `npm ci`.

```sh
git clone https://github.com/sunny-stare/Resume-Studio.git
cd Resume-Studio
npm ci
npm start
```

Open [127.0.0.1:4186](http://127.0.0.1:4186). Keep the terminal running while you work. Press **Ctrl+C** to stop. Next time, just run `npm start`.

The first launch creates a fictional profile for Alex Morgan. You can explore the whole workflow before entering anything personal. If you prefer to start with your own details, follow the [profile guide](docs/PROFILE.md) before launching.

<details>
<summary>Using Edge or getting a port error?</summary>

On Windows, set either option in PowerShell before starting. Chrome and Edge use their installed desktop versions.

```powershell
$env:STUDIO_BROWSER = "msedge"
$env:PORT = "4190"
npm start
```

With that port, open [127.0.0.1:4190](http://127.0.0.1:4190). The settings apply to this terminal session.

</details>

## Try the demo

Alex is a data analyst applying for an analytics engineering job. The company wants Python, SQL and PostgreSQL. Docker and Airflow would be a plus.

1. Choose **New application** and import [the sample job](examples/job.txt). Click **Create & analyze**.
2. Open **Fit analysis**. Read the evidence for Python, then find Airflow. Alex has used Docker. There's no record of Airflow, so it stays a gap.
3. Click **Suggest changes**. Read the before and after, uncheck anything you dislike, then click **Apply selected**. The original resume stays available.
4. Open **Cover letter** to draft a letter from the same experience. Edit it in your own voice.
5. In **Export**, read the text extracted from the PDF. Approve the revision you reviewed, then export it. The letter has its own approval.

![Fit analysis for Example Rail showing weighted coverage, a quoted requirement and the supporting records](docs/images/fit.png)

The demo scores **10 out of 12 weighted points**. Open [the scoring guide](docs/TAILORING_PROTOCOL.md) to see the math. A missing requirement is a reason to think about your application. It doesn't prevent you from sending an honest one.

## What changes from job to job?

| Keep once | Customize per application |
| --- | --- |
| Employers, official titles and dates | Target headline and summary |
| Projects you actually built | Which projects lead the page |
| Skills and supporting details | Skill order and emphasis |
| Education and credentials | Cover letter and selected content |

The master profile is the starting point for each new application. Earlier drafts keep their own copy. **Versions** lets you search by company or role, restore an older draft, and download previous exports. Restoring a draft adds a version, so you can change your mind.

## Skip a few clicks

The assistant understands short local commands. Try these in the editor.

| Type | What happens |
| --- | --- |
| `headline: Analytics Engineer` | Updates the target title on this draft |
| `bold Python` | Emphasizes matching text in the summary and bullets |
| `rank skills` | Proposes a new order based on the job |
| `hide achievements`, then `undo` | Shows how much space the section takes |
| `ATS plain` | Removes icons and decorative shapes |
| `/cover` | Opens the letter editor |
| `/export` | Opens the checks for the current draft |

The assistant uses a fixed set of commands. You can edit other wording directly. The optional OpenAI integration can choose among existing suggestions with your permission. [See exactly what it receives](SECURITY.md).

## Before you send it

- **Read the page.** Preview and PDF use the same layout. If the content spills over, trim it. The exporter won't quietly shrink the page.
- **Read the extracted text.** Check that the names, dates, symbols and links make sense. A successful check can't guarantee how a particular employer will parse your file.
- **Review the letter separately.** It's a starting draft. Add a real reason you want the job and remove anything you wouldn't say in an interview.

## Where does my resume go?

Your profile and drafts live in `data/`. Temporary previews live in `tmp/`. Approved files live in `exports/`. These folders are ignored by Git and stored as ordinary, unencrypted files. Keep private backups. Never put personal information in `examples/`, which ships with the project.

The app listens on your computer's loopback address. It doesn't submit applications, scrape job links or require a cloud account.

[Profile setup](docs/PROFILE.md) · [How the app works](docs/PRODUCT_SPEC.md) · [PDF layout and checks](docs/LAYOUT_SPEC.md) · [Privacy and security](SECURITY.md)


## License and credit

Copyright © 2026 [Sunny Jha (@sunny-stare)](https://github.com/sunny-stare).

You're welcome to run Resume Studio locally and adapt it privately for your own job search. Your resumes and letters are yours to share. They don't need a credit line.

The [personal-use license](LICENSE) requires written permission to redistribute, rebrand, host for others, or use the software commercially. If you want to show a friend, send them [the original project](https://github.com/sunny-stare/Resume-Studio). For other uses, [request permission](https://github.com/sunny-stare/Resume-Studio/issues/new?title=Permission%20request) with a short description. Keep private details out of public issues.
