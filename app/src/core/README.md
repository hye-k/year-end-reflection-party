# core

Pure logic (no React, DOM or network). Every state update returns a new object.

- `text.ts`: `graphemeLength`, `clampGraphemes`, `isBlank` (user-perceived character helpers).
- `content.ts`: `QUEST_STRUCTURES` (language-independent: id, section, required, input limits), `buildQuests(texts)` (merges one language's `content/<lang>.json` into `Quest`s and throws if text is missing or mismatched), `REFLECTION_QUESTS` (Korean), `findQuest`, `MAX_DEPTH_M`, and the character-limit constants (`SHORT_ANSWER_MAX`, `LONG_ANSWER_MAX`, `SHORT_SLOT_MAX`, `LONG_SLOT_MAX`; the single place to change a limit).
- `mandala.ts`: `MandalaState`, `emptyMandala`, `cellAt`/`positionsOf` (grid position <-> source cell), `getValueAt`/`setValueAt` (+ `getCellValue`/`setCellValue`), `mandalaProgress` (how much is filled, nothing is mandatory), `allCells`, `MANDALA_CELL_LIMIT`.
- `reflection.ts`: `ReflectionState`, `emptyReflection`, `setAnswer`, `skipQuest`, `gaugeStates`, `validateSubmit`, `isAnswered`, `normalizeAnswer`.
- `events.ts`: `TrackEvent`, `EVENTS_HEADER`/`eventRow`/`makeEvent` (usage log rows) and `reflectionTally`/`mandalaTally` (answered count and characters at the moment of an event).
- `serialize.ts`: `REFLECTION_HEADER`/`reflectionRow`, `MANDALA_HEADER`/`mandalaRow`, `prefixFormulaLikeTextWithApostrophe`, `createDraft`/`parseDraft`/`parseDraftJson`/`newerDraft`, `restoreReflectionState`/`restoreMandalaState`.
- `showSteps.ts`: `Step`, `buildSteps` (start, then a chapter divider before each of questions, awards and mandalas, end), `stepKey`/`findStep` (save and restore the current step by key).
- `awards.ts`: `computeAwards(data, now)` builds the award screens in `awardScreenOrder`. Two-panel screens (`slowStarter` slow/fast, `owlLark`, `quickClear`, `questDifficulty`, `longShortText`) hold rank-1 entries only; `backAndForth`, `bragMaster`, `lastFixer` hold the top three; `submitLast` holds rank 1.
- `awardFormat.ts`: `formatDuration` (two largest units, e.g. "26일 16시간"), `formatKstDateTime` (epoch ms as KST), `formatPeakHour` (KST hour as "새벽 2시대"), `podiumOrder` (podium placement: 1st in the middle, 2nd left, 3rd right), `formatValue(id, panelKey, entry)` (value text per award screen).
- `resultsData.ts`: `RawSheets` (sheet rows as read), `buildResultsData(raw)` builds `ResultsData` (answers, submit and edit times, mandalas, usage events) for the results show.
- `resultsBundle.ts`: `RESULT_SHEETS` (the tabs stored in the encrypted bundle) and `toRawSheets(bundle)` (bundle to `RawSheets`).
- `resultsCrypto.ts`: `encryptText`/`decryptText` (PBKDF2-SHA256 + AES-256-GCM through Web Crypto, which needs https or localhost), `isEnvelope`, `WrongPasswordError`, `MIN_PASSWORD_LENGTH`.
- `cards.ts`: `buildCards(data, quest)` builds the anonymous answer cards of one question.
- `carousel.ts`: `cyclicOffset`, `rotate` (position of a card around the centre card of the cyclic carousel).
- `fitFont.ts`: `fitFontSize` picks the largest font size from a list so the lines fit a box.
- `textStats.ts`: `hasText`, `textStatsOf` (answer length statistics used by the awards).
