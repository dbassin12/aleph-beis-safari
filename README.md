# Aleph Beis Safari

**Play it: https://dbassin12.github.io/aleph-beis-safari/**

Choose a plane. Both levels are always open.

- **Red plane · Letters** visits all 32 forms with real animal photographs. Tap a new letter to hear it, choose it from two cards, fly there and press the camera. Five final forms appear immediately after their regular forms. Quick checks revisit new letters. For lookalikes, a spoken clue and a visual comparison help the child try again. A star marks about three first tries without help.
- **Teal plane · First words** teaches Patach, Chirik and Segol. Tap a letter with its vowel, listen for the syllable, then put a word together from right to left. The six words mean page, wave, elephant, song, flag and sun. The picture hunt lets the child read before hearing the answer. Tap the word for help.
- **Pictures** opens the album. Choose **Fly all 32** to take another trip from Aleph through Saf in order with the existing album, or **3 photos** for a short mission. Three photos earn a badge with a slideshow. Tap a portrait sticker to replay a scene effect or a Hebrew name.
- **For grown-ups** shows stars, common mix-ups, reading practice and badges. Choose up to five letters for a practice flight, including letters that already have photos. The red plane always returns to the full safari. Turn off Guided mode for the classic three-card introduction.
- **Settings, pronunciation & credits** lets you listen to and switch letter and animal recordings. The letter names follow Ashkenazi usage. Resetting the letter album preserves practice history and can be undone.

### Players and progress

Tap the animal in the top left to switch players or choose another animal. The lion keeps the original album, stars, backup and pronunciation choices on this browser. Pick a different animal for each sibling. No names, accounts or ads. The game keeps progress in local browser storage. Using a different browser, device or Home Screen installation can open a separate album. Clearing site data removes saved progress.

## Running it yourself

There is nothing to build. In this folder:

```sh
python3 -m http.server 8765 --bind 127.0.0.1
```

Then open http://127.0.0.1:8765. To run the tests: `node --test`

`app.js` runs the screens, `brain.js` decides which letter comes next, `lines.js` puts the narrator's lines together from short recordings, `sound.js` plays them, and `globe.js` draws the world.

## Credits

The photos are from Wikimedia Commons, each under its own license: see [CREDITS.md](CREDITS.md). The map is NASA's Blue Marble. The globe is drawn with [three.js](https://threejs.org) (MIT license). Narration uses computer voices. The additional teaching prompts and illustrative wildlife and habitat effects were made with Sound. The 32 animated portraits and six word illustrations are original SVG artwork. The 24 scenes with effects use short illustrative sounds, including splashes and hoofbeats. In the other eight, the portrait replays the Hebrew name.
