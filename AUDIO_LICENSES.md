# Audio licenses

Every sound in the game (music, voices, ambience, sound effects) is **original** and made by the game's own code
at runtime with the browser's Web Audio API (oscillators, filtered noise, and Karplus-Strong plucked strings).
The project contains **no audio files, no samples, no sound fonts and no third-party audio assets**.

Check (run in the repository root). It should print nothing:

```
find . -path ./.git -prune -o -type f \( -iname '*.mp3' -o -iname '*.wav' -o -iname '*.ogg' -o -iname '*.m4a' -o -iname '*.flac' -o -iname '*.webm' -o -iname '*.aac' -o -iname '*.mid' -o -iname '*.sf2' \) -print
```

If an external audio asset is ever added, it must get its own row below with a verified source and license
before it is committed. If commercial use can't be verified, the asset doesn't go in.

| Asset | Creator / source | Source URL | License | Commercial distribution (Steam) | Attribution required | Notes |
|---|---|---|---|---|---|---|
| Music: all cues in `music.js` (café theme, Abdullah theme, The Girl theme, and their arrangements) | Original composition for this game (code in `music.js`) | n/a (in this repository) | Owned by the project | Yes | No | Melodies were written for this game. They use common musical building blocks (jazz ii–V–I movement, an Am–F–C–E progression, the traditional Hijaz maqam on D), which are not owned by anyone. No existing song or game music is quoted. |
| Instruments: Rhodes-style electric piano, piano, oud-like plucked string, upright bass, brushes, pads, vibraphone / music box, drones | Synthesised in `music.js` | n/a | Owned by the project | Yes | No | Built from oscillators, noise and Karplus-Strong synthesis. No sampled instruments. |
| Dialogue murmurs ("mm", "hm") per character | Synthesised in `index.html` (`murmur()`, `VOICE_DEFAULTS`) | n/a | Owned by the project | Yes | No | Not recordings of anyone's voice. |
| Café ambience: rain, door bell, UI blips | Synthesised in `index.html` | n/a | Owned by the project | Yes | No | |
| Memory sound effects: footsteps, heartbeat, door creak / handle / latch, printer, keyboard, phone buzz, clock, blood drips, breathing, muffled voices, room tone, rain on glass | Synthesised in `memory.js` | n/a | Owned by the project | Yes | No | |
| Music: «closing» cue (Chapter 00 illustrated opening, felt piano, two-note sigh motif) | Original composition for this game (`music.js`, `CLOSE_CH` / `CLOSE_M` / `closing`) | n/a (in this repository) | Owned by the project | Yes | No | Written for this scene. Synthesised "felt piano" instrument (`I.felt`), no samples. |
| Chapter 00 opening sounds: cloth wiping on the counter, the «هاااه» sigh | Synthesised in `illustrated.js` (`strokeBuf`, `sighBuf`) | n/a | Owned by the project | Yes | No | The sigh is a synthetic breath (glottal pulses + filtered noise shaped like an "aa" vowel), not a recording of anyone's voice. Rain and the door bell are the existing café sounds in `index.html`. |
| Drink preparation sounds: grinder, machine, steam, pouring, kettle, stove | Synthesised in `barista.js` | n/a | Owned by the project | Yes | No | |

Tools: the sounds are produced live by the player's own browser (Web Audio API, a web standard). No AI music
service, generator or sample library was used, so there are no third-party tool terms to check.
