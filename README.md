# The Gooseverse Field Codex

A living index of themes, moods and imagery drawn from the Goose song catalog, kept by [Moon Cabin Collective](https://mooncabincollective.com/) for original artwork. *Rooted in Nature, Driven by Sound.*

## What's here

| File | What it does |
| --- | --- |
| `index.html` | The public page: masthead, night cabin mode, reading mode, footer. |
| `codex/current.html` | The Codex build itself, exactly as it comes out of the build chat. |
| `assets/codex-polish.css` | The look: palette, night mode, mobile layout, print sheet. |
| `assets/codex-shell.js` | Loads the build into the page and keeps edits in the visitor's browser. |
| `gooseverse_codex.html` | Sends old links to the new page. |

## Putting a new Codex build online

1. Approve the build you want public.
2. On GitHub, open the `codex` folder, choose **Add file → Upload files**, and upload the new build **renamed to `current.html`** so it replaces the old one.
3. Write a commit message such as `Codex v3.0 (approved Nov 28)` and commit.

The page picks the new build up on its next load. Older builds stay in the commit history, so any version can be brought back.

## Reading mode and edit mode

Visitors see a clean reading view. **Edit mode** (top right, or add `?edit` to the address) shows the editing tools; those edits are saved only in that browser and never change the published Codex.
