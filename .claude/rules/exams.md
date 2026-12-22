---
paths:
  - "src/game/exam/**"
  - "src/systems/exams/**"
  - "src/content/packs/*/exam.ts"
  - "src/content/validateExams.ts"
  - "src/game/views/exam*.ts"
  - "src/game/views/promotion*.ts"
---

# Ranks, the chūnin exam and promotions

## Decisions (their numbers are kept)

20. **Ranks are earned in scenes.** The chūnin exam (`ExamDef`, `systems/exams`) is held on its
    calendar dates (twice a year; rumours and the sensei's word the week before) and entered at
    the mission hall with the sensei's nomination (bond, their judgement of your grades, a
    record of jobs) and a team of three (`game/exam/entry.ts`; a replacement, a friend who is ready, only if the
    sensei's `toleratesReplacement`; a sensei who won't relents once the team has been held back
    from an exam (`exams.heldBack`, `exam/heldBack.ts`), finding a ready genin to sit in for a
    teammate who isn't ready: `replacementRule`). The run (`exams.run`) is a scene with a `busyReason`; its
    stages are a discriminated union (`mind`, `survival`, `tournament`): the forest is an
    `examOnly` team mission of encounters whose ends come back to the exam, the tournament is
    bouts against rivals generated from the seed. Every stage records conduct marks
    (`conduct.ts`), and the verdict weighs conduct with results. A promotion is its own scene
    (`exams.ceremony`): the rank, the vest, and unlocks derived from data (`exam/unlocks.ts`).
    The exam is the main road to chūnin, not the only one (`exam/routes.ts`; each ceremony keeps
    its `route`, which picks what is said): a genin who is ready (`readinessShortfall`) is raised in the
    field for a clean B-rank or deadly job, at the end of an arc with `recommends` (its patron's
    words), or on their sensei's word at a lesson after a year (high regard, no exam days away,
    never a sensei who holds students back).
    **Where a promotion is held** (`exam/promotionDay.ts`): the exam's, a field promotion and an
    arc's where you stand; the village's own (a jōnin's nomination, a sensei's recommendation) on a
    day set at home (`PROMOTION_NOTICE_DAYS` ahead, `exams.promotionDay`), and no job that would
    keep you away over it is signed out (`dateClash` in `awayNotes.ts`). If the day comes while you
    are away anyway, it is held without you and the rank waits at the home village's mission hall
    (`collectPromotion`).
    Jōnin are nominated (`promotionsEarned`, a happening that needs you `free`) once the record earns it, in a ceremony
    that reads the record back; S-rank hunts for jōnin-grade rogues are theirs. Those not
    sitting it are **spectators** (`exam/spectators.ts`, the exam's `spectators` lines): in the
    week before, your sensei invites you to watch when they won't put you forward (a teammate
    tells you instead when your sensei's grip is loose), and on the day anyone at home may spend
    an afternoon watching the finals (`watchFinals`): two finalists from the seed, above the
    last round's rival, in a watched fight (`exams.spectating` routes its end to
    `resolveFinals`: a card, a little perception and intellect, nothing else).

## Recipes

- **Add an exam stage kind:** add a variant to `ExamStageDef` and `StageProgress`
  (`systems/exams/exams.ts`), its play in `game/exam/`, its choices in `views/exam.ts` and its
  checks in `validateExams.ts` (the compiler lists the switches). Exam text (the paper's
  questions, the forest mission, the bouts' lines) lives in the pack's `exam.ts`; ceremony words
  in `SettingText.promotions`.
