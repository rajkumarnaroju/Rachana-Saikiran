# Rachana and Sai Kiran, wedding invitation

## Put it online (no coding)

1. Unzip the file on a computer.
2. Open github.com/narojus/rachana-saikiran, then **Add file**, then **Upload files**.
3. Drag in everything **inside** the unzipped folder: `index.html`, `style.css` and the `js`, `img`, `audio` and `fonts` folders too. Not the zip, and not the outer folder.
4. Press **Commit changes**. The same link shows the new invitation a few minutes later.

The old `images` and `music` folders can stay. They are no longer used.

## Notes

Plain HTML, CSS and JavaScript. No build step. Copy everything here into the repository root, push to `main`, and the existing GitHub Pages workflow publishes it.

- **Names on the door:** add `?to=Ramesh%20garu` to the link, or open `personal.html` to make links in bulk.
- **Venue, times, calendar:** top of `js/app.js`. The visible wording is in `index.html`, and the iPhone/Outlook file is `rachana-saikiran.ics`. Change all three together.
- **Preview by double-click:** works, but sound mixing is simpler. Use `python3 -m http.server` for the full version.
- **If the web address changes:** update the `og:` links at the top of `index.html`.

Credits: photos from the original invitation by Sumanth Burla (`__samography`). Watercolour arch from the original too. Fonts: Great Vibes, Tiro Telugu, Ramaraja (SIL OFL). Animation: GSAP. Doors, toranam, kalasam and curtain were modelled and rendered in Blender for this invitation; sound effects were made for it.

Music: Sheik Chinna Moulana (nadaswaram) and Valayapatti A. R. Subramaniam (thavil), S. Natarajan Collection, IGNCA, via the National Cultural Audiovisual Archives (archive.org item `dni.ncaa.IGNCA-KNC_4_1_91_ATS_313-SP`), licensed CC BY-NC 4.0. Shortened, cleaned and tuned. Keep the credit at the foot of the page, and do not use this recording for paid work. To use another track, replace `audio/music.mp3`.
