# Course planning

Material for the instructor and for whoever writes lessons. Nothing here is served to students (only `web/` is).

| Path | What it is |
|---|---|
| `syllabus/CMP-1011-master.md` | Official master syllabus, in Spanish. Don't edit it: each instructor adapts their own copy. |
| `coverage.md` | Every topic to teach, the lesson that covers it and its status. |
| `reference/slides/` | Slides from earlier editions (pptx/pdf). **Local only, ignored by git**: this repo is public. |
| `reference/notes/` | Text extracted from the slides, for searching and comparing. Also local only. |

## What takes priority

1. The **master syllabus** says what must be taught.
2. **`coverage.md`** records our decisions: order, extra topics, and what we drop and why.
3. The **slides** are a reference only. The course is being redesigned, so don't copy their structure; use them to
   notice essential topics we may be forgetting. They are also incomplete: a topic missing from them may still matter.

Git doesn't back up `reference/`, so keep the original slides somewhere else too.

## Adding slides

1. Copy the files to `reference/slides/`.
2. Extract their text to `reference/notes/`, one file per deck.
3. Compare each topic with `coverage.md`. Add the missing ones as `planned`, or as `dropped` with the reason.
