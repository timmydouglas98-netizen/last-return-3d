# Last Return • The Strip

An experimental Samsung TV edition of Friday & Saturday Night. Two 3D shops, fixed viewpoints and a remote. Version 0.3.0 draws each scene at 960 × 540 with full-resolution menus. The renderer uses WebGL 1 with a single static batch and one moving batch. If WebGL is unavailable, the illustrated rooms remain playable. The CRT cycles through cover art. The walking demo lives in the prototype folder.

## On the TV

In TizenBrew, add the GitHub module `timmydouglas98-netizen/last-return-3d`. If you already have the walking demo, refresh the module and reopen it. Look for **Last Return • The Strip**. Keep the original Friday & Saturday Night installed.

- Left and Right cycle through every destination. Up and Down jump between nearby objects. OK opens the highlighted object. Back closes a panel or steps outside. Press Back twice on the street to exit.
- On the street, Blue toggles sound. After 20 seconds the labels fade. Use an arrow to bring them back.
- Friday Night Video has a front desk for your Stremio sign-in and settings. Browse the shelves, search by actor or title, get a clerk pick, choose a year for Rewind Night, or revisit the return slot. Use the back office for player controls and diagnostics.
- At Saturday Night Karaoke, choose a song from the binder, check Up next, or scan the Phone requests code. The service bell opens settings. The queue survives trips across the street in the same session.

Local settings and sign-in are separate from the original app. Signing in to the same Stremio account shares cloud library and viewing activity. Live catalogues, add-ons and online karaoke require internet access. Phone requests and embedded playback reuse the original project's hosted companion pages. Phone requests use the ntfy.sh relay.

## On a computer

Open app/index.html for a local preview. Use arrows, Enter and Escape, or click a room marker. TV playback needs a compatible device. For local development serve the folder and open app/street.html directly to bypass the network updater.

## Build and publish

Run `python3 src/build.py --ref-all main` with Node installed to test and assemble the app. Commit source and built pages first. Rebuild with `python3 src/build.py --ref-all "$(git rev-parse HEAD)"` and commit release.json to pin each venue to the tested files. Push both commits together to this experimental repository only.
