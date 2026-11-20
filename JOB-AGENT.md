# Job Agent

Our copy of [career-ops](https://github.com/career-ops-hq/career-ops) (MIT licence, v1.40.0), set up for job hunting from India.

It finds jobs, scores each one against your CV, writes a tailored CV, cover letter and form answers, and tracks every application. **It never applies for you.** You check everything and press Submit yourself.

## Install on a Windows laptop

1. Make a GitHub account and send your username to Prajin. Accept the invite email from GitHub.
2. Sign up for **Claude Pro** at claude.ai.
3. Download `windows/Install-Job-Agent.bat` (Prajin will send it) and double-click it.
4. Click **Yes** on the Windows prompts. Sign in to GitHub when the browser asks.
5. At the end a Claude window opens: sign in with your Claude Pro account, then type `/exit`.

You'll get two icons on your desktop:

- **Job Agent** opens the app in your browser. A small window stays open while it runs; close it when you're done.
- **Update Job Agent** gets the latest version. Your CV and data are not touched.

## Where your data lives

Your CV, profile, job list, reports and PDFs are in `C:\Users\<you>\Job-Agent-Data`. They stay on your laptop. They're only sent to Claude when it scores a job or writes a document. Back this folder up now and then.

## First steps in the app

1. **CV**: upload your CV (PDF), check the converted text, then press **Update cv.md**.
2. **Config**: fill in your target roles, city, salary range and deal-breakers.
3. **Today**: paste a job link and press **Evaluate**, or press **Find new roles**.
4. **Job alerts** (on Today): paste a whole alert email from LinkedIn, Naukri, Foundit, Instahyre, Indeed, Cutshort or Wellfound. All its jobs go into your Pipeline.
5. **Pipeline**: your list of jobs and their status.

Naukri pages often block automatic reading. If a Naukri job won't evaluate, copy the job description text and paste that instead.

## What we changed from career-ops

- The job alert paste box also takes Naukri, Foundit, Instahyre, Indeed (India), Cutshort and Wellfound links (`lib/india-job-links.mjs`, `linkedin-import.mjs`).
- The Windows skill files are real files instead of symlinks, so `/career-ops` works in Claude Code on Windows.
- Next.js was updated to 16.4.6 for security fixes.
- A Windows installer, launcher and updater were added in `windows/`.

### India market rules

To get Indian salary terms (CTC vs in-hand pay, notice period, bond, PF) in reports while everything stays in English, set this in `config/profile.yml`:

```yaml
language:
  output: en
  modes_dir: modes/hi
```

Leave it out if you're applying mainly abroad.
