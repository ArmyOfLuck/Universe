# Migration Log — Project Restructuring

**Date:** 2026-05-20
**Commit (pre-migration):** `0d60564`

## Summary

Reorganized the project from a flat root structure into a clean `src/` layout with dedicated directories for scripts, docs, logs, and temp.

## Before (root-level mess)

```
/ (root)
├── css/            # Stylesheets
├── js/             # JavaScript
├── pages/          # HTML pages
├── components/     # UI components
├── scripts/        # Python scripts
├── anhviet109K.txt
├── english Dictionary.txt
├── new vocab.txt
├── vietnamese meaning.txt
├── sound.ogg
├── generate-documents-manifest.ps1
├── watch-documents-manifest.ps1
├── tailwind-config.js
├── README.md
├── NEXT_SESSION_LOG.md
├── db/             # (kept)
├── documents/      # (kept)
├── dev/            # (kept)
├── index.html, referenced.html, docx files
```

## After (src/ layout)

```
/ (root)
├── src/
│   ├── assets/
│   │   ├── audio/sound.ogg
│   │   └── data/{anhviet109K.txt, english-dictionary.txt, new-vocab.txt, vietnamese-meaning.txt}
│   ├── components/
│   │   └── navbar.html
│   ├── css/
│   │   ├── main.css, neon-math-viz.css
│   │   └── base/, components/, layouts/
│   ├── js/
│   │   ├── navbar.js, neon-cortex.js, main.js, math-visualizer.js
│   │   └── pages/{home.js, documents.js, pomodoro.js, vocabulary.js}
│   ├── pages/
│   │   ├── pdf.html, math-summary.html, math-viz.html
│   │   ├── vocabulary.html, pomodoro.html, personal.html
│   │   └── index.html (redundant entry)
│   └── scripts/
│       ├── powershell/{generate-documents-manifest.ps1, watch-documents-manifest.ps1}
│       ├── bash/{updater.sh}
│       ├── node/tailwind-config.js
│       └── python/{fix_vocab_notebook*.ipynb, merge_dict_vocab.py, ...}
├── docs/
│   ├── README.md
│   └── NEXT_SESSION_LOG.md
├── db/            # (unchanged)
├── documents/     # (unchanged)
├── dev/           # (unchanged)
├── logs/
├── temp/
├── index.html     # (at root — entry point)
├── referenced.html
├── HCMUE.docx
├── Tuyen_Sinh_2026_HCMUE_KHTN.docx
├── .gitignore
```

## Path Changes

### index.html (root)
| Old | New |
|-----|-----|
| `./tailwind-config.js` | `./src/scripts/node/tailwind-config.js` |
| `./css/main.css` | `./src/css/main.css` |
| `./js/pages/home.js` | `./src/js/pages/home.js` |
| `./js/navbar.js` | `./src/js/navbar.js` |
| `./js/neon-cortex.js` | `./src/js/neon-cortex.js` |

### navbar.js
- `/pages/` regex → `/src/pages/`
- `rootBase` from pages: `../` → `../../`
- `pageBase` from root: `pages/` → `src/pages/`

### documents.js
- `baseDocumentsPath()`: `/pages/` → `/src/pages/`

### page HTML files (src/pages/*.html)
| File | Change |
|------|--------|
| pdf.html | `../tailwind-config.js` → `../scripts/node/tailwind-config.js` |
| math-summary.html | `../tailwind-config.js` → `../scripts/node/tailwind-config.js`; fetch path updated for `Tong Hop Toan.md` → `../../documents/...` |
| math-viz.html | `../tailwind-config.js` → `../scripts/node/tailwind-config.js` |
| vocabulary.html | All `../db/vocab_*.json` → `../../db/vocab_*.json` |
| pomodoro.html | `sound.ogg` → `../assets/audio/sound.ogg`; `./js/pages/pomodoro.js` → `../js/pages/pomodoro.js` (bugfix) |
| personal.html | `./documents/` → `../../documents/`; `../documents/personal-manifest.json` → `../../documents/personal-manifest.json` |

### PowerShell scripts
- `watch-documents-manifest.ps1`: `Get-Location` → `$PSScriptRoot` for sibling script reference

### referenced.html
- `./js/neon-cortex.js` → `./src/js/neon-cortex.js`

### Bugfixes discovered during migration
- pomodoro.html had `./js/pages/pomodoro.js` (broken relative path from pages/), corrected to `../js/pages/pomodoro.js`

## Untracked / ignored
- `logs/` and `temp/` should be added to `.gitignore`
