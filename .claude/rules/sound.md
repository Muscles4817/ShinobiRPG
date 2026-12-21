---
paths:
  - "src/game/sound/**"
  - "src/ui/audio/**"
  - "src/game/views/titleLight.ts"
  - "src/game/views/titleWeather.ts"
  - "src/game/views/hemisphere.ts"
  - "src/ui/art/Title*.tsx"
  - "src/ui/screens/menu/**"
---

# Sound, music and the title screen

## Decisions (their numbers are kept)

29. **Sound is synthesised, decided by the game, played by the UI.** No audio files: every
    sound and loop is built on the Web Audio graph (`ui/audio/voices.ts`: koto, flute, taiko,
    bell, clappers…), so it works offline and costs nothing to ship. The game names the moment
    (`game/sound/`: `soundAfter` for an action, `reportSound`, `beatSound` for a fight's beats,
    `musicMood` from the scene, clock and calendar); `ui/audio/effects.ts` says what each
    `Sound` is made of and `loops.ts` how each `MusicMood` goes (bars of scale degrees, read by
    `score.ts`, varied by hash after the first time round, never `Math.random`). A
    fight's sounds grow with the turn behind them: the plan engine tags each turn's lines with
    its **force** (the told line's `force`, `plan/staging.ts`: the maker's grade in the art, an area's
    size, the element), `beatSound` passes it on, and `ui/audio/force.ts` layers an echo, a
    boom and a roll by grade, a swell by area and a colour by element over the plain recipe. Volumes
    (`AudioSettings`) belong to the device, not the save: a second `SaveStore` (`prefs`) holds
    them. Audio starts on the first tap, as browsers require; every enabled button taps.
    The **title screen keeps the player's own hour** (`views/titleLight.ts`: the device clock read
    in `ui/screens/menu/useTitleLight.ts`, held with `?hour=19:30` to see any sky): dawn, morning,
    day, dusk, evening and night skies (`ui/art/TitleSky.tsx`), lanterns lit one by one from dusk
    and all burning by night, and an `Ambience` under the music (`ui/audio/ambience.ts`: a dawn
    chorus, birdsong, crickets, the night wind), on the music's volume. Its **weather** is made up,
    never looked up (`views/titleWeather.ts`: drawn from the calendar day by the season's odds, the
    same for everyone that day; snow only in winter, and the seasons turned over for a clock
    south of the equator, read from the device's time zone: `views/hemisphere.ts`): cloud, mist, rain or snow drawn over the sky
    (`ui/art/TitleWeather.tsx`), rain or a snow hush in place of the hour's sounds, held with
    `?weather=rain`.

## Recipes

- **Add a sound or a music mood:** add the id to `SOUNDS` or `MUSIC_MOODS` (`game/sound/`), have
  the game pick it, and give it a recipe in `ui/audio/effects.ts` or a loop in `loops.ts` (both
  `Record`s keyed by id, so a missing one is a type error). Keep effects short and in the music's
  keys; check levels stay under the limiter.
