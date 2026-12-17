# Last Return 3D

Standalone TizenBrew experiment for the 2020 Samsung Serif. This is an independent module with no production updater or account connection. The car park and video store are walkable. Karaoke is an exterior only. Holds last until you close the app. No streaming.

## Try it

Open app/index.html on a computer or add this repository as a separate GitHub module in TizenBrew. Leave Friday & Saturday Night installed.

- Press OK for the guided walk. At a rack, use Left and Right to change aisles. Press OK to browse, then use all four arrows to move between cases. OK picks up a tape and OK again toggles a hold.
- Press Up to start free walking from the car park or aisle view. Hold Up or Down to move and Left or Right to turn. OK returns to guided navigation. Back steps out.
- Blue or Info toggles the frame rate and most recent key event. Red cycles resolution, Green changes weather and Yellow toggles sound. Keyboard equivalents are I, Q, W and M.
- Test 540p first. Check the input line while holding and releasing Up. If you see no new event, the host may have intercepted the key. Movement stops after 2.2 seconds without further input as a safeguard against missing key-up events.

## Build

Edit src and run `python3 build.py`. Commit the rebuilt app/index.html with its source. No dependencies or network calls are required. Sample catalogue and fonts come from Friday & Saturday Night. Artwork from MetaHub belongs to its respective owners.
