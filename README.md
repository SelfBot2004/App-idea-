# Nightshift • Android preview 0.1

An offline, side-scrolling arcade station. Install the debug APK from the latest successful Android Actions run. Open as an ordinary app first. Selecting it as Home is optional. Android Settings → Apps → Default apps → Home app switches back. Each hosted build gets a fresh debug key. An incompatible update requires uninstalling first, which clears linked doors and imported clips.

## Tour

Tap the floor or hold the arrows. A controller stick or d-pad moves, A enters when recognised by WebView. Use touch in menus. Tap a building to walk there. What's on lists the running sessions.

* Apps opens the installed launcher activity list.
* Moon Café and Bad Company follow independent wall-clock schedules. Rewind or join halfway. Ask the group routes a short description to a written branch locally. No online chat or stored advice history.
* Game Vault links a document with a persistent read grant. Every file gets a new door. Choose an emulator that accepts ACTION_VIEW with that URI and MIME type. Unlinking leaves the original file alone. The receiving app manages saves and compatibility.
* Sound Booth lists all line IDs and scripts. Multi-select your own recordings named chairs-0.ogg etc. Supported extensions are ogg, mp3, m4a and wav, subject to device codecs. Keep clips within their slot. A square transparent PNG named after a cast member (Kit.png, etc., up to 2 MB) overrides that sprite. Store only trusted files. Reimport the same ID to replace. Clear app storage to reset all local data.

Includes six original pixel characters, five timed scenes and twelve advice scenes. No commercial assets, recordings, emulator cores, automatic sprite extraction, ROM patching or 3D interiors included.

## Development

Use Android SDK platform 35, build-tools 35.0.0, JDK 17 and zip. Set ANDROID_HOME and run bash build.sh. Output is out/Nightshift.apk. Preserve out/debug.jks for compatible local updates. Never commit signing keys.

Open assets/index.html in a modern browser for the station without native launch features. The Actions test uses Python Playwright with Chrome on Ubuntu. Check app discovery, persisted URI grants, audio import, controller mapping and the Home role separately on Android hardware.
