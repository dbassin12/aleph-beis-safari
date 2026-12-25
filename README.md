# Aleph Beis Safari

**Play it: https://dbassin12.github.io/aleph-beis-safari/**

A phone game for learning the aleph beis. Hear a letter's name, find it, fly a red plane across the globe to an animal whose Hebrew name has that letter, and take its picture.

- 32 letter forms, each with a real animal, a real photo, the place it lives and one true thing about it. Each of the five final letters comes right after its regular one, so after Chaf comes Chaf sofis.
- Letters are named the Ashkenazi way: Beis and Veis, Taf and Saf.
- Letters come back as quick checks until they stick. A star means one is solid.
- Each letter and animal name has several recordings. If one doesn't match how your child's school says it, change it: open the pictures, then For grown-ups, then Hear the names.
- There are no accounts and no ads. Progress is saved on the phone. Start over, on the For grown-ups page, can be taken back.

On an iPhone, open the link in Safari, tap Share, then Add to Home Screen, and play it from there. Safari can clear a web page's saved progress after a week without a visit. It leaves Home Screen games alone. The Home Screen copy starts its own album, so add it before the first game.

## Running it yourself

There is nothing to build. In this folder:

```sh
python3 -m http.server 8765 --bind 127.0.0.1
```

Then open http://127.0.0.1:8765. To run the tests: `node --test`

`app.js` runs the screens, `brain.js` decides which letter comes next, `lines.js` puts the narrator's lines together from short recordings, `sound.js` plays them, and `globe.js` draws the world.

## Credits

The photos are from Wikimedia Commons, each under its own license: see [CREDITS.md](CREDITS.md). The map is NASA's Blue Marble. The globe is drawn with [three.js](https://threejs.org) (MIT license). The narrator is a computer voice.
