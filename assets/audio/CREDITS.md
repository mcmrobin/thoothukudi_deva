# Audio credits

Every `.mp3` in this folder was made by `tools/build_audio_pack.py`. It mixes two sources, and both can be reused freely.

## Sound effects: Kenney (CC0 1.0)
Kenney Vleugels, [kenney.nl](https://kenney.nl). Licence: [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/) (public domain). See `licenses/Kenney-CC0.txt`.
- Digital Audio: jumps, power-ups, tones, phaser stings
- Impact Sounds: punches and enemy hits
- Interface Sounds: pickups, soda pops, door

## Tamil voice lines: espeak-ng
Generated with the espeak-ng speech synthesizer, Tamil voice `ta`. The program itself is GPL-3.0, but it is not bundled here. Speech it produces is not covered by that licence. The lines are the game's own captions from `src/audio/memeCatalog.js`.

## Music
There are no music files. Background music comes from the built-in raga chiptune sequencer in `src/audio/synthPresets.js`. If you drop in `bgm_1.mp3` or `bgm_2.mp3`, it replaces the sequencer.

## Replacing clips
Drop your own clip in with the same file name to override any of these (see README §4). Run `node tools/generate-manifest.mjs` if you add new file names.
