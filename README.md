# Spelling Quiz

An advanced, self‑contained browser-based spelling practice and quiz tool. It loads a word list from `input-words.txt`, pronounces words using the Web Speech API, tracks performance (accuracy, streak, per‑word results), and supports exporting/importing progress.

## Features
- Dynamic word loading from `input-words.txt` (one word per line)
- Shuffle mode (restart reshuffles order)
- Auto‑play word on advance (optional)
- Adjustable auto‑advance delay (manual, 1s, 2s, 3s)
- Dark mode toggle (persisted)
- Pronunciation + optional speaking of part of speech, origin heuristic, definition
- Dictionary lookup (https://api.dictionaryapi.dev) with caching
- Stats panel: current index, correct, incorrect, streak, accuracy, max streak (in summary)
- End summary with missed word list & retry missed only
- Progress & settings persistence via `localStorage`
- Export / import JSON progress (versioned schema)
- Keyboard shortcuts (minimal, see below)

## Removed Shortcuts (as requested)
The following shortcuts have been disabled/removed:
- Space = play word
- A = play all
- N / P = navigation to next / previous

## Current Shortcuts
| Key | Action |
|-----|--------|
| Enter | Submit answer |
| O | Speak origin |
| D | Speak definition |
| S | Skip current word |
| L | Toggle auto‑play word setting |
| R | Restart full quiz |

(Buttons remain available for playing word, POS, origin, definition, and navigating.)

## Quick Start
### 1. Run a simple static server (recommended to allow fetch of word list)
```bash
python3 -m http.server 8000
```
Then open:
```
http://localhost:8000/spelling-quiz.html
```

### 2. Basic Flow
1. Press the Word button (🔊 Word) to hear the pronunciation (if auto‑play isn’t enabled).
2. Type the spelling and press Enter (or click Submit).
3. Feedback shows correct/incorrect; definition/origin/POS appear after submission.
4. If auto‑advance is set to a time, it moves to the next word automatically.
5. Continue until the summary appears. Retry missed words if desired.

### 3. Add or Change Words
Edit `input-words.txt` (one word per line). Refresh the page. If the number of words changes, order resets; otherwise existing progress order persists.

## Export / Import Progress
- Export: Click Export. A file `spelling-progress.json` downloads.
- Import: Click Import and choose a previously exported JSON file (must match current version schema).

The schema (simplified):
```json
{
  "version": 2,
  "index": 42,
  "correct": 30,
  "incorrect": 12,
  "streak": 3,
  "maxStreak": 7,
  "results": { "word": { "correct": true, "attempts": 1 } },
  "settings": {"shuffle": false, "autoPlay": true, "darkMode": false, "advanceDelay": "2000"},
  "order": [0,5,2,1,...],
  "completed": false
}
```

## Data Persistence
Progress & settings are saved to `localStorage` under key `advSpellingQuizStateV2`. Clearing browser storage or changing the version will reset progress.

## Dark Mode
Toggle in toolbar; preference persists. Accessible color contrast is prioritized.

## Dictionary & Origin
The app queries the free Dictionary API; if no explicit origin is returned, a heuristic infers a probable language family based on letter patterns.

## Accessibility Notes
- Input auto‑focuses on each new word for faster typing.
- Incorrect answers (manual advance mode) reselect input text for quick correction.
- Minimal shortcuts retained to reduce accidental triggers.
- All essential actions available via buttons.

## Customization Ideas
| Enhancement | Idea |
|-------------|------|
| Voice Settings | Enumerate voices and allow user selection / rate / pitch |
| Partial Credit | Levenshtein distance threshold to show “Almost” feedback |
| Spaced Repetition | Reintroduce missed words later instead of only at end |
| Progress History | Chart accuracy & streak over sessions |
| Tagging | Categorize words by origin/difficulty & filter quizzes |
| Offline Mode | Add service worker to cache dictionary responses |

## Troubleshooting
| Issue | Fix |
|-------|-----|
| Words not loading | Ensure you ran a local server (not file://). Check console network for `input-words.txt` 200 status. |
| Speech not working | Browser must support Web Speech API (Chrome/Edge/Firefox partial). Check site permissions for audio. |
| Definitions missing | API may not have that word; heuristic origin still shows. |
| Import fails | Confirm file has `"version": 2` and valid JSON. |

## License
You can adapt and use this app for personal study or classroom environments. Add your own license file if you plan to distribute.

---
Feel free to request any of the customization ideas and they can be implemented next.
