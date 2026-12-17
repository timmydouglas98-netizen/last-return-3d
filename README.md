# Last Return • The Strip

An experimental Samsung TV edition of Friday & Saturday Night, set in **Pell Lake**: a small lake town where it's usually late, often foggy and sometimes snowing. Two 3D shops face a parking lot under string lights. The video store and the karaoke bar are the real apps; the town around them is the comfort.

Pell Lake keeps the real time of day but its own sun, so it gets dark around half past four in December. It also keeps its own weather, worked out from the date so every room agrees. Lamps, windows and signs stay lit after dark, the moon shows its real phase, and fog settles late at night. On a rare night something is slightly off: the payphone rings around 3am, a tape turns up in the return slot that nobody rented, or the clerk isn't at the counter for a while. When you leave, the night log shows what you rented and sang.

Each 3D scene is drawn at 640 × 360 in 15-bit colour with ordered dithering and nearest-neighbour textures, then scaled up, with a full-resolution interface over it. The renderer uses WebGL 1 with one static batch and one moving batch. If WebGL is unavailable, the illustrated rooms remain playable.

## Pell Lake 0.9.0

Press **Down** on the street or wait 20 seconds for the controls to fade. Seven views take turns every few minutes, from the shops to the lakeside dock. **Left** and **Right** select and hold a view. **Down** resumes the rotation. **OK** or **Back** wakes the controls. Calm and reduced motion keep the camera still. The TV's sleep settings still apply.

Look out for the early delivery van, weekend buses and late taxis. Each view has its own room or outdoor sounds. Set the season in the video store under **Front desk → Outside → Season**. Automatic follows a northern hemisphere calendar. Weather and time overrides are separate.

On widescreen TVs, Browse and New Releases bring the camera up to the rack. The covers sharpen over the 3D cases and the renderer rests between movements. Back returns to the room. Browse remembers your last tape in the current aisle. Short lists, smaller screens and devices without WebGL use the flat catalogue.

The TV starts at `app/pell.html`. The street, video store and karaoke bar travel in a single document. Only the active room is mounted. Switching rooms uses no external venue downloads or per-room cache. Update the TizenBrew module to pick up a new edition. The individual pages and release manifest remain for older clients and development.

On the street tap **Up three times** within four seconds, or press Info three times (I on a keyboard). The service screen lists the installed package, active room, venue hashes and live rendering measurements. The renderer reduces detail if frames repeatedly run late and gradually restores it when delivery stabilises. Back dismisses it. OK reopens the street. Yellow or Y loads the previous fixed-camera edition from `app/recovery.html`, which requires a connection when served through TizenBrew. Repeat to return. Recovery uses edition 0.8.0 from commit 839c556. It shares preferences with the current test edition.

The payphone connects to KPLK unless a call is coming in. Toggle the instrumental programme there to leave room sounds on. The video store counter has a reservations pile. Live New Releases use printed title sleeves where image permissions prevent textures. The Courier follows Lake Road repairs and Pepper the cat over a repeating four-week calendar. Scenes pick up new physical props on entry.

## On the TV

In TizenBrew, add the GitHub module `timmydouglas98-netizen/last-return-3d`. Look for **Last Return • The Strip**. Keep the original Friday & Saturday Night installed.

- The first time you arrive on a new day (a Pell Lake day starts at 5am), the day gets its card: the weekday, the sky, a notice from the Pell Lake Courier and a line about last time. Any button lets the day begin.
- Mr. Hale walks Biscuit along the Strip at 5:05, 7:42 and 10:18 every evening, whatever the weather short of a storm.
- Left and Right look around. Inside either shop, Up and Down jump between nearby things. OK chooses. Back closes a panel or steps outside. On the street, Back shows the night log; press it again to leave.
- Blue cycles the sound everywhere: on, quiet, off. It's one setting for the whole strip.
- The clock stays visible indoors when the controls fade. Down on the street toggles the ambient view.
- Friday Night Video has a front desk for your Stremio sign-in and settings, including **Outside**: the weather (Pell Lake's own, your real local weather, or always one kind), the time (real clock, always dusk or always night) and decorations.
- At Saturday Night Karaoke, choose a song from the binder, check Up next, or scan the Phone requests code. The service bell opens the bar's settings. The queue survives trips across the street in the same session.

Local settings and sign-in are separate from the original app. Signing in to the same Stremio account shares cloud library and viewing activity. Live catalogues, add-ons and online karaoke need internet access. Phone requests and embedded playback reuse the original project's hosted companion pages. This repo's own phone songbook (with Sync and Swap) reaches phones once GitHub Pages is switched on for it (Settings > Pages > main, root); then change `REPO` in `src/karaoke/app.js` and rebuild. Phone requests use the ntfy.sh relay.

## The look

Everything shares `src/shared/look.css`: the palette, the PS1 window (dark glass, a cream rule, pixel type) and the remote-button hints. There are two faces, both embedded from `src/shared/fonts` under the SIL Open Font License:

- **LR Dot** (DotGothic16, trimmed by `src/tools/make-dot-font.py`) for all interface text. It's a 16-pixel design, so it's sharpest at 32px for reading and 48px for titles on the 1920 × 1080 stage.
- **LR Sign** (Cormorant Garamond) for painted and neon signs only.

Things you'd hold in your hand stay paper: tape boxes, request slips, receipts and the binder. Everything else is a window. The amber ▶ is the cursor.

`src/shared/world.js` owns the town: its clock, sun, weather, the rare odd moments, the Courier's notices and tomorrow's forecast, Mr. Hale's walks, the shared sound setting and the night log (last night's is kept for the day card). `src/scenes/score.js` is the original score; its beat is counted from the wall clock, so it carries on across rooms instead of restarting.

## On a computer

Open app/pell.html for a local preview. Use arrows, Enter and Escape, or click a room marker. On the street B cycles sound. TV playback needs a compatible device. For local development serve the folder and open app/street.html directly to test the individual files.

## Build and publish

Run `python3 src/build.py --ref-all main` with Node installed to test and assemble the app. Commit source and built pages first. Rebuild with `python3 src/build.py --ref-all "$(git rev-parse HEAD)"` and commit release.json to pin each venue to the tested files. Push both commits together to this experimental repository only.
