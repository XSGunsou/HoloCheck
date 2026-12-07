# HoloCheck

A Hololive cover song guessing static website. No build step, no server code.

## Modes
- **Blitz**: 10 seconds to guess the singer (+3s final moment), then name the song for a bonus.
- **Progressive**: Songdle-style — search by song title, singer, or original artist with no timer. Wrong guesses or skips unlock more of the song (5 tries).

## Run it
Serve the folder from any static host (GitHub Pages, Netlify, Cloudflare Pages, or `python -m http.server`) so audio playback and YouTube embeds work cleanly.

## Add a song
1. Put the audio file in `audio/` (mp3, m4a, ogg or wav).
2. Run `python import_songs.py` to generate/update `songs_review.csv`, edit any titles/artists/YouTube IDs, then run `python import_songs.py --apply` to rename the audio file and update `songs.js`.
3. Or add an entry directly to `songs.js`:

```js
{ id: 'pekora-example', singer: 'pekora', title: { en: 'Song Title', jp: '曲名' },
  original: 'Original Artist', youtube: 'VIDEO_ID', file: 'audio/pekora-example.mp3', start: 42 },
```

- `singer` is an id from `singers.js` (use `extraSingers: [...]` for duets/chorus covers).
- `start` is the second where clips begin. Without it, a random point between 15% and 60% is chosen.
- `aliases: ['other title']` adds extra accepted answers (romaji, alternate spellings).
- Open the **Library** tab and press **Check audio files** to catch wrong paths.

## Add a singer
Add a line to `singers.js` and put their icon in `avatars/<id>.png`. Full name (either order), first name only, last name only, English, romaji, Japanese, hiragana, or katakana are all accepted automatically. Put anything else in `aliases`.

## Files
- `index.html` page and styles
- `app.js` game logic
- `match.js` answer matching (English, romaji, Japanese, name parts, typo tolerance)
- `config.js`, `singers.js`, `songs.js` the three files you edit
- `avatars/` local talent profile icons
- `audio/` song audio clips
- `import_songs.py` / `songs_review.csv` helper script and metadata sheet for importing songs
