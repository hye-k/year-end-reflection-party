# results

The results show (`app/results.html`, entry `main.tsx`). It is part of the production build; the data it shows is only the encrypted `public/results.enc.json`.

- `ResultsApp.tsx`: password screen, decrypts the bundle in the browser, then shows `Show` on laptops or `MobileShow` when the window is 760px wide or less.
- `useShowModel.ts`: data, award and step list shared by both shows. The current step is saved in `localStorage` (`ydp:v1:results:step`).
- `screens/`: laptop show (start, chapter divider, `QuestBoard` grid and carousel, `AwardScreen`, `MandalaGalleryScreen`, end).
- `mobile/`: phone show; one page per screen, swipe up for the next page, `QuestPage` is a horizontal carousel only.
- `awardLines.ts`, `awardText.ts`, `chapterText.ts`: text shared by both shows (copy lives in `content/results.ko.json`).
- `stepIntercept.ts`: lets a screen handle the arrow keys itself before the show navigates.
- `personSprites.ts`: one creature per person, by position in the `names` tab.

Rules and decisions (what is public, encryption, phone layout) are in `docs/policies.md`, section "결과 화면". How to refresh the data and publish: see `docs/policies.md` ("공개 배포").
