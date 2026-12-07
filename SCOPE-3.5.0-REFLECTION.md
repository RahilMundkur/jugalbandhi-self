# Scope — 3.5.0 "Reflection" features (iOS + Android)

Inspired by AI self-reflection apps, but built to fit Jugalbandhi Self: offline, no account, no server, no new data collection. No privacy-label, Data safety or permission changes.

Target: version 3.5.0, build 102 on both platforms (identical code, one shared web bundle).

## What we are building

### 1. Reflection prompts per chapter
- A short "Reflect" card at the end of each chapter, above "My Notes" and the prev/next buttons.
- Shows 1 inquiry question (or 2–3 if you choose, see Decisions) written for that chapter, e.g. "Who is aware of this thought?"
- Prompts are fixed text bundled with the app (not AI generated), so they work offline and read identically on both platforms.
- Translated into all 35 languages (sa/gom/my already have UI strings; prompts follow the same pipeline as other text).
- Card text uses the app's language setting and respects RTL languages.

### 2. Journal linked to a passage
- A "Write a reflection" button on the Reflect card opens the existing note sheet (`promptNote`), with the prompt shown as the context line above the text box.
- The entry is saved as a normal annotation (`annotations` array: `chNum`, `paraIdx:null`, `note`, `ts`) plus a flag `reflect: true` and the prompt id, so it appears in the chapter's My Notes list with a small "Reflection" label.
- A new "My reflections" view (optional, phase 2) lists all reflections across chapters, newest first, with search from the existing note search.
- Backup/restore already covers annotations, so reflections are included automatically.
- Long-press a reflection to share it as an image card (reuses the existing share-as-image code).

### 3. Prompt with the daily reminder
- The daily notification body becomes the passage as now, followed by a line with that chapter's prompt ("Reflect: …"), within the notification length limit (about 150 characters shown; the full prompt appears in the app).
- Tapping the notification opens the chapter and scrolls to the Reflect card.
- Remains opt-in; schedules locally for 14 days, as now.

## Code touchpoints (all in `reader.html`, copied to `index.html` and the three bundles)
- Data: new `_REFLECT` object, `{en:{1:["…"], …}, es:{…}}`, loaded lazily per language so startup size doesn't grow; English fallback.
- UI strings: add keys to `_EN_UI` and `_NEW_UI` for "Reflect", "Write a reflection", "Reflection", "My reflections", "Reflect:" (33 languages).
- `openChapter()` / `renderChapterNotes()` — render the Reflect card; `promptNote()` already supports a context line.
- `_passageForDay()` / `_scheduleReminders()` — append the prompt; `localNotificationActionPerformed` handler — scroll to the card.
- `BACKUP_KEYS` — no change (uses `annotations`); add test that the `reflect` flag survives backup and restore.
- `sw.js` cache bump; `verify.js` lockstep check; new jsdom tests in `tests/suite8.js` (card renders in all languages, saves, appears in notes, survives backup, reminder body contains prompt, tap scrolls).

## Content work (the long pole)
1. **You write** the English prompts: 32 chapters × 1–3 questions (32–96 prompts). Short (under 100 characters), open, non-leading, in the book's voice.
2. **Translation:** I translate and review into the 35 languages with the same quality pass used for the UI strings; flag low-confidence ones for you to check (Sanskrit, Konkani, Burmese especially).
3. **Optional:** a "Reflection of the day" prompt pool for days when the reminder's chapter has no prompt.

## Out of scope
- AI conversation, any server, accounts, subscriptions, analytics, or sharing user text off the device.
- Lock-screen/native audio player (stays parked for a later release).

## Effort and order
1. Prompt wording agreed and English drafts supplied (you).
2. Code for cards, journaling, reminder; tests; sync to all bundles (about one working session).
3. Translations and review (about one session; bulk of the time).
4. Device testing on iPhone (TestFlight) and Nokia (Play internal test): card layout in RTL and long-text languages, reminder text, note sheet, backup/restore.
5. Release notes, store text, review notes. Release 3.5.0 (102) to both stores.

## Risks
- Apple review is unpredictable (see the 4.2 rejection on 3.4.1). These features add interactive functionality, which helps, but nothing here guarantees approval. Don't describe the features as AI.
- Prompt quality matters more than code. Poorly worded questions can feel preachy, so keep them few and spare.
- Notification text length differs by phone; test on both.

## Decisions needed from you
1. Prompts per chapter: **1 (simplest)** or 3 (more to explore, three times the translation work)?
2. Who writes the English prompts: you, or I draft and you edit?
3. Include the prompt in the daily notification, or only in the app?
4. Do you want the cross-chapter "My reflections" list in 3.5.0 or later?
