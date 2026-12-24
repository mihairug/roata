# Roata

A meditation timer with interval gongs, background sounds and a practice calendar. *Roata* is Romanian for "the wheel". The interface is in Romanian.

**[Open the app](https://mihairug.github.io/roata/)** (installable, works offline)

## Features

- Sessions from 1 to 180 minutes, with a gong at the start, at intervals and at the end
- Seven gongs, five background sounds, or your own audio file
- Designed to keep sounding with the screen off
- Calendar with your sessions and the phase of the moon
- A daily quote from the Pāli Canon, in Romanian and English
- Three themes

## Privacy

Your sessions, settings and audio file stay on your device. The app has no accounts, analytics or cookies, and loads nothing from third parties. The hosted version runs on GitHub Pages, which logs visitors' IP addresses.

## Run locally

Plain HTML, CSS and JavaScript, with no dependencies and no build step:

```sh
git clone https://github.com/mihairug/roata.git
cd roata
python -m http.server 8000
```

Then open <http://localhost:8000>.

When you change the app:

- Increase `VERSION` in `sw.js`, or installed copies will keep the old files. New files also go in its `FILES` list.
- The Content-Security-Policy in `index.html` blocks all external resources.

## License

[PolyForm Noncommercial 1.0.0](LICENSE.md): you may use, change and share Roata for noncommercial purposes. Commercial use is not permitted. This makes it source-available rather than open source as the OSI defines it.

Third-party material keeps its own terms:

- Fonts in `fonts/`: SIL Open Font License 1.1
- English quotes: translated by Bhikkhu Sujato, [SuttaCentral](https://suttacentral.net), CC0
