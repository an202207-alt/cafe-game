# Audio licenses

Almost every sound in the game (music, voices, ambience, sound effects) is **original** and made by the game's own code
at runtime with the browser's Web Audio API (oscillators, filtered noise, and Karplus-Strong plucked strings).
The only audio files are the **two CC0 recordings in `sfx/`** used by the Chapter 00 opening (rows below).
No sound fonts and no other third-party audio.

Check (run in the repository root). It should print only the two files in `sfx/` listed below:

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
| `sfx/sigh_long_sigh_1_everydayeldritch_cc0.mp3` — the «هاااه» sigh on Frame 3 of the Chapter 00 opening | "Long Sigh 1.wav" by EverydayEldritch (Freesound) | https://freesound.org/people/EverydayEldritch/sounds/615223/ | CC0 1.0 (Creative Commons Zero, public domain dedication), checked on the sound's page on 2026-12-08 | Yes | No | Freesound's public HQ preview (MP3, 73 KB) of the original 3.1 s WAV. Page: "A calming male sigh. Recorded on a Blue Yeti USB Mic in a treated room." The game plays 0.98–2.88 s (the exhale) in `illustrated.js` (`SIGH`). |
| `sfx/wipe_windowwipe_mitchanary_cc0.mp3` — the cloth strokes on Frame 1 of the Chapter 00 opening | "WindowWipe.wav" by mitchanary (Freesound) | https://freesound.org/people/mitchanary/sounds/505171/ | CC0 1.0, checked on the sound's page on 2026-12-08 | Yes | No | Freesound's public HQ preview (MP3, 604 KB) of the original 25.8 s WAV ("Wiping a window with a cloth"). Most of it is squeaky glass; the game uses only the soft stroke at 24.72–25.34 s (`WIPE` in `illustrated.js`), at slightly varied speed. A damp-cloth-on-wood recording would fit better; see CLAUDE.md. |
| Drink preparation sounds: grinder, machine, steam, pouring, kettle, stove | Synthesised in `barista.js` | n/a | Owned by the project | Yes | No | |

Tools: apart from the two CC0 recordings above, the sounds are produced live by the player's own browser (Web Audio API, a web standard). No AI music
service, generator or sample library was used, so there are no third-party tool terms to check.
