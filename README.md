
# Driving Academy 3D

An offline-first Android driving school built with Kotlin, a local WebView game, and Three.js. First launch includes a saved driver profile and a choice of ten procedurally rendered starter cars or a typed car model with autocomplete. The game includes five instructor-scored lessons, nine career challenges, a garage with six upgrade tracks, three camera angles, fixed-corner touch controls, and local Wi-Fi/hotspot multiplayer. The interface supports 12 languages with automatic device-language detection and saved language preferences, including right-to-left Arabic. Custom high-resolution launcher icons are provided for all Android densities.

## Build

Install Android SDK platform 35 and Java 17, then run:

```sh
./gradlew assembleDebug
```

The release workflow creates an ephemeral signing key and uploads a signed APK as the `DrivingAcademy3D-APK` artifact. Local release builds use the debug signing key unless `ANDROID_KEYSTORE_FILE`, `ANDROID_KEYSTORE_PASSWORD`, `ANDROID_KEY_ALIAS`, and `ANDROID_KEY_PASSWORD` are provided.

All game assets, including the Three.js runtime, are bundled under `app/src/main/assets/www`; gameplay does not require an internet connection. Local multiplayer requires devices on the same Wi-Fi network or mobile hotspot. The first device to join a room code hosts the WebSocket relay on port 8766; UDP room discovery uses port 8765.

Three.js is distributed under the MIT license; see `app/src/main/assets/www/vendor/THREE-LICENSE.txt`.
