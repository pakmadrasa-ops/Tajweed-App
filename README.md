<p align="center">
  <img src="assets/images/icon.png" width="80" alt="">
</p>

<h1 align="center">Tajweed App</h1>

<p align="center">
  <strong>Offline Quran recitation following and mistake detection with IndoPak script support.</strong>
</p>

<p align="center">
  <a href="#build-an-android-apk"><strong>Build an Android APK</strong></a> &nbsp; · &nbsp;
  <a href="https://github.com/yazinsai/tilawa"><strong>SDK</strong></a> &nbsp; · &nbsp;
  <a href="https://tilawa.dev">tilawa.dev</a>
</p>

<p align="center">
  <img src="docs/images/Follow.png" width="29%" alt="Surah Al-Mulk following along word by word with the current word highlighted">
  &nbsp;
  <img src="docs/images/Settings.png" width="29%" alt="App settings">
  &nbsp;
  <img src="docs/images/Hide.png" width="29%" alt="Hide mode revealing words as they are recited with a Hint button">
</p>

Tajweed App is derived from [Tilawa](https://github.com/yazinsai/tilawa-app), the reference app for [`@tilawa/core`](https://github.com/yazinsai/tilawa). It builds on Tilawa's offline recitation following and mistake detection, and supports reading the Quran in IndoPak script.

Everything runs offline. Audio stays on the phone unless the reader chooses to send a report.

*The screenshots above show the upstream Tilawa app; this fork uses IndoPak script for Quran text.*

## Build an Android APK

The `preview` build profile creates an APK for direct installation and sharing. You need Node.js 20+ and an [Expo account](https://expo.dev/signup).

You can also [download the prebuilt APK](https://github.com/pakmadrasa-ops/Tajweed-App/releases/latest/download/tilawah.apk). It is debug-signed for testing and sideloading, not for Google Play publishing.

```sh
git clone https://github.com/pakmadrasa-ops/Tajweed-App.git
cd Tajweed-App
npm ci
npx eas-cli login
npx eas-cli build --platform android --profile preview
```

On the first build, EAS may ask you to create or link an EAS project and configure Android signing credentials. When the build completes, use the build page's link to download and share the APK. The build automatically downloads the required model files.

## Run the app locally

For local development, install Node.js 20+, Xcode and CocoaPods for iOS, or Android Studio for Android. Expo Go won't work because the engine uses native code.

```sh
npm ci
npm run fetch:model
npx expo run:android
```

Use `npx expo run:ios` on macOS to build and run on iOS.

<details>
<summary><strong>Testing on a simulator without a microphone?</strong></summary>

With `ffmpeg` installed, fetch a clip with `node tools/fetch-clip.mjs 1 1 7` (or `node tools/fetch-clip.mjs 2 1 5 Alafasy_128kbps 3` for a skipped ayah), open that page, and tap the clip under **Display**. See [docs/reference.md](docs/reference.md#recite-on-a-simulator).

</details>

## Add it to an existing Expo app

Tested on Expo SDK 58 / React Native 0.88.

1. Copy `plugins/`, `tools/`, `metro.config.js`, `assets/quran/`, `src/recite/`, `src/quran/`, and `src/assets.d.ts` into your app at the same paths (skip `__tests__/`).
2. Install the packages.

   ```sh
   npx expo install @tilawa/core@3.0.0 onnxruntime-react-native@1.24.3 react-native-audio-api@1.0.1 expo-asset expo-constants expo-crypto expo-file-system
   ```

3. Add the plugins to `app.json`.

   ```json
   "plugins": [
     "expo-asset",
     ["react-native-audio-api", {
       "iosMicrophonePermission": "Listens to your recitation on this device.",
       "iosBackgroundMode": false,
       "androidForegroundService": false,
       "androidPermissions": ["android.permission.RECORD_AUDIO"]
     }],
     "onnxruntime-react-native",
     "./plugins/with-ort"
   ]
   ```

4. Run `node tools/fetch-model.mjs`, add a screen, and build with `npx expo run:ios` or `npx expo run:android`.

   ```tsx
   import { Button, Text, View } from "react-native";
   import { quran } from "./src/quran/data";
   import { useRecite } from "./src/recite/store";
   import { startTake, stopTake } from "./src/recite/take";

   export default function App() {
     const status = useRecite((s) => s.status);
     const current = useRecite((s) => s.current);
     const missed = [...useRecite((s) => s.mistakes).values()].filter((m) => m.state === "confirmed");
     return (
       <View style={{ flex: 1, justifyContent: "center", gap: 24 }}>
         <Text style={{ fontSize: 48, textAlign: "center" }}>{current === undefined ? "…" : quran.wordText(current)}</Text>
         {missed.map((m) => <Text key={m.id} style={{ textAlign: "center" }}>{m.errorClass}: {quran.wordText(m.g)}</Text>)}
         <Text style={{ textAlign: "center" }}>{status}</Text>
         <Button title="Recite page 1" onPress={() => startTake({ quran, page: 1 })} />
         <Button title="Stop" onPress={stopTake} />
       </View>
     );
   }
   ```

`plugins/with-ort.js` fixes the `onnxruntime-react-native` builds, which currently fail on both platforms without it. The SDK sends anonymous usage counts by default; this app's `engine.ts` turns them off. See [the reference](docs/reference.md#network-and-privacy).

## What you get

- **Recitation you can lift out.** `src/recite/` loads the model, records the mic and turns the SDK's events into React hooks.
- **A full IndoPak Mushaf.** Read page by page or in one continuous scroll. The current word is highlighted and mistakes are underlined.
- **Hide mode.** Words stay hidden until they're recited, with hints when the reader gets stuck.
- **Teacher mode.** Stops at a missed word so the reader can try again.
- **Background listening.** An opt-in setting that keeps following with the phone locked. On Android, pause and resume sit on the lock screen.
- **Progress.** Reading history, khatma and a memorization heatmap, stored on the phone.
- **English and Arabic**, right to left, in light and dark.

## Know the limits

- Hafs only.
- Pronunciation checks sometimes flag a correct word. Show them as practice hints, never as a grade. This app has letters, vowels and madd on by default. In your own app they stay off until you pass a `policy` to `startTake`.
- The [known SDK issues](docs/sdk-findings.md) and how this app works around each one are written up.

## Contribute

[Reference](docs/reference.md) · [Known SDK issues](docs/sdk-findings.md) · [Checks](docs/reference.md#checks)

Found a bug? [Open an issue](https://github.com/pakmadrasa-ops/Tajweed-App/issues/new) with your OS version, device, and steps to reproduce it.

## License

This app's own code is licensed under [MIT](LICENSE). The models and SDK are separate, with their own license and notices: see [NOTICE.md](https://github.com/yazinsai/tilawa/blob/main/NOTICE.md). Quran data and fonts keep their own terms (see [assets/quran/SOURCES.md](assets/quran/SOURCES.md); bundled fonts are SIL OFL 1.1). If you fork this app, please use your own name, icon, and bundle ID ([checklist](docs/reference.md#before-you-publish-your-own-app)).
