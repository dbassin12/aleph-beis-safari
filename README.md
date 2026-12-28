# Aleph Beis Safari

[**Play Aleph Beis Safari**](https://dbassin12.github.io/aleph-beis-safari/)

Choose a plane. Both levels are always open.

- **Red plane · Letters** visits all 32 forms with real animal photographs. Tap a new letter to hear it, choose it from two cards, fly there and press the camera. Five final forms appear immediately after their regular forms. Quick checks revisit new letters. For lookalikes, a spoken clue and a visual comparison help the child try again. A star marks about three first tries without help.
- **Teal plane · First words** has 14 nekudos lessons and 38 illustrated words. Tap a letter with its vowel, listen for the sound, then put a word together from right to left. Picture Hunt picks six words at a time, starting with those the child has practiced least. Tap the printed word for a spoken clue.
- **Pictures** opens the album. Choose **Fly all 32** to take another trip from Aleph through Saf in order with the existing album, or **3 photos** for a short mission. Three photos earn a badge with a slideshow. Tap a portrait sticker to replay a scene effect or a Hebrew name.
- **For grown-ups** shows stars, common mix-ups, reading practice and badges. Open **Hear the nekudos** to listen to the vowel examples and all 38 words without changing progress. Choose up to five letters for a practice flight, including letters that already have photos. The red plane always returns to the full safari. Turn off Guided mode for the classic three-card introduction.
- **Settings, pronunciation & credits** lets you listen to and switch letter and animal recordings. The letter names follow Ashkenazi usage. Resetting the letter album preserves practice history and can be undone.

### Level 2

All four groups are open from the start.

1. **First** has Patach, Chirik, Segol and Kamatz.
2. **More** has Tzeirei, Cholam with and without a vav, Kubutz and Shuruk.
3. **Shva+** has Shva Na at the start of a word, Shva Nach closing a syllable and Kamatz Katan.
4. **Chataf** has Chataf Patach, Chataf Segol and Chataf Kamatz.

The recordings use an Ashkenazi reading with **aw** as in *saw* for Kamatz, **oh** as in *go* for Cholam, **ay** as in *day* for Tzeirei and **s** for ת without a dagesh. Both Kamatz forms use the same vowel quality in this set. The short chataf sounds are taught with the corresponding full vowel. The two sounds of shva are taught in context. The listening game avoids asking children to distinguish two spellings of the same sound.

The lesson list and word parts live in `nekudos.js`. References include [Chabad’s vowel table](https://www.chabad.org/library/article_cdo/aid/4069287/jewish/The-Hebrew-Alphabet.htm#TheVowels), [Aleph Beis on the chataf signs](https://support.alephbeis.org/article/chataf-kamatz-patach-segol/), [Eretz Hemdah on Kamatz Katan](https://www.eretzhemdah.org/Data/UploadedFiles/Mails_Files/758-sFile.pdf#page=2) and the [Pealim dictionary](https://www.pealim.com/dict/).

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

The photos are from Wikimedia Commons, each under its own license: see [CREDITS.md](CREDITS.md). The map is NASA's Blue Marble. The globe is drawn with [three.js](https://threejs.org) (MIT license). Narration uses computer voices. The additional teaching prompts and illustrative wildlife and habitat effects were made with Sound. The 32 animated portraits and 38 word illustrations are original SVG artwork. The 24 scenes with effects use short illustrative sounds, including splashes and hoofbeats. In the other eight, the portrait replays the Hebrew name.
