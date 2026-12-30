# Stack Drill

Stack Drill is a web app for technical assessment practice. It covers cloud design, DevOps, Python, SQL, AI and AWS. It runs in the browser, works offline after setup, and needs no account.

**Open the app: https://priya-dikey.github.io/stack-drill/**

| Quiz home | Question feedback | Coding | Patterns |
|---|---|---|---|
| <img src="docs/screenshots/home.png" width="200" alt="Quiz home screen with progress, difficulty and topic selection"> | <img src="docs/screenshots/quiz.png" width="200" alt="A Python question with the correct answer marked and an explanation"> | <img src="docs/screenshots/coding.png" width="200" alt="A Python solution that passes all sample and hidden tests"> | <img src="docs/screenshots/patterns.png" width="200" alt="Patterns screen with a list of the weakest patterns"> |

## Features

### Quiz

There are 167 multiple-choice questions. Some questions have more than one correct answer.

| Topic | Easy | Medium | Hard | Total |
|---|---:|---:|---:|---:|
| Cloud design | 8 | 5 | 4 | 17 |
| DevOps, Linux and Kubernetes | 7 | 12 | 10 | 29 |
| Python | 7 | 14 | 9 | 30 |
| SQL and data modeling | 8 | 11 | 9 | 28 |
| AI and machine learning | 10 | 8 | 5 | 23 |
| AWS architecture scenarios | 15 | 12 | 13 | 40 |
| **Total** | **55** | **62** | **50** | **167** |

- **Practice mode** shows the answer and an explanation after each question.
- **Exam mode** allows 75 seconds per question, as one total for the round. It shows results only at the end. Unanswered questions count as wrong.
- Each round selects unseen questions first, then the questions with your lowest accuracy.
- **Review missed** starts a round with the questions that you last answered incorrectly.

Keyboard: press `A` to `F` to select an option. Press `Enter` to continue.

### Coding

There are 18 problems: 12 in Python and 6 in SQL. **Run samples** uses the visible tests. **Submit** also uses the hidden tests. Each problem has a reference solution.

Your code runs in your browser, not on a server. Python runs in [Pyodide](https://pyodide.org/). SQL runs in SQLite, so syntax from other databases can fail.

### Patterns

There are 100 short rules, such as "`NOT IN` + `NULL` returns nothing". The app shows your record for each pattern and lists your weakest ones. You can start a drill from a pattern.

## Install and use offline

1. Open the app in your browser.
2. Use the browser menu to install it or add it to the home screen.
3. Run one Python problem while you are online.
4. Run one SQL problem while you are online.

Steps 3 and 4 store the Python runtime (about 10 MB) and the SQLite package. The quiz and patterns do not need them.

## Your data

The app stores progress, code drafts and settings in `localStorage` in your browser. It does not send them to a server or sync them between devices. If you clear the site data, you delete your progress.

The app loads fonts from Google Fonts and Pyodide from jsDelivr.

## Run locally

There is no build step and there are no packages to install. You need a local web server, because the code runner does not work reliably from a `file://` address.

```bash
git clone https://github.com/priya-dikey/stack-drill.git
cd stack-drill
python3 -m http.server 8000
```

Open http://localhost:8000.

## Project structure

| Path | Purpose |
|---|---|
| `index.html` | Page, styles and app logic |
| `runner-worker.js` | Web Worker that runs Python and SQL |
| `sw.js` | Service worker for offline use |
| `manifest.webmanifest` | Install settings |
| `data/base.js` | Easy and medium questions |
| `data/hard-python-data.js` | Python and SQL questions, with patterns |
| `data/hard-ops-cloud-ai-aws.js` | DevOps, cloud, AI and AWS questions, with patterns |
| `data/coding.js` | Coding problems, with patterns |
| `docs/screenshots/` | Images for this README |

## Add content

### Add a question

Add an object to a `Q.push(...)` call in a `data/` file:

```js
{id:"cl99", d:"m", t:"cloud", p:"pattern-key",
 q:"Question text. Use `backticks` for code.",
 o:["Option 1", "Option 2", "Option 3", "Option 4"],
 a:1,
 e:"Explanation of the answer."}
```

| Field | Value |
|---|---|
| `id` | Unique ID. Do not change it later, because progress is stored by ID. |
| `d` | `e`, `m` or `h` |
| `t` | `cloud`, `devops`, `python`, `data`, `ai` or `aws` |
| `q` | Question text |
| `o` | Two to six options. The app shuffles them. |
| `a` | Index of the correct option, from 0. Use an array for more than one, for example `[0, 2]`. |
| `e` | Explanation |
| `code` | Optional code block |
| `p` | Optional key of a pattern in `P` |

### Add a coding problem

Copy an existing entry in `data/coding.js`. These fields need care:

- `visible` is the number of tests to show as samples. The other tests are hidden.
- Python tests have the form `[[arguments], expected]`. Values must be valid JSON.
- SQL tests have the form `{data, expected}`. Set `ordered: true` if row order matters.
- `p` is required and must be an existing pattern key.

### Publish a change

The service worker serves cached files first and updates them in the background. A returning user can see the old version once after a release.

If you add a file that the app needs offline, add it to `SHELL` in `sw.js` and change `VERSION`. A new `VERSION` also deletes the stored Python runtime, so users must download it again.
