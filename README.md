# Mihika TV v0.3 – playable reels prototype

This is a first runnable Android prototype, not a finished toddler-safe streaming service.

## What it does
- Full-screen vertical swipe feed.
- Retrieves video files from selected Wikimedia Commons video categories.
- Uses direct Commons file URLs for playback.
- Displays creator, licence and source-page attribution.
- Does not use YouTube, social feeds, ads or recommendations.

## Critical limitations
- Wikimedia Commons is an educational media repository, not a curated toddler-video catalogue. Its animal videos may be documentaries or other material not suitable for a toddler.
- This prototype only filters for video MIME type and visible licence metadata. It does not inspect video/audio for safety and must not be treated as child-safe.
- The categories queried may return few or no useful clips. The available catalogue will not approach thousands of toddler-friendly reels.
- Every file has individual licence and rights metadata; verify each file's record. Commons does not warrant the copyright status.
- This prototype is for testing the reel mechanics and streaming approach. Do not hand it to a child until a real moderation pipeline and curated/licensed content catalogue are in place.

## Run
1. Install Node.js 20+.
2. Unzip this project.
3. Run `npm install`.
4. Run `npx expo install expo-video`.
5. Run `npx expo start`.
6. For Android, use Expo Go only if the installed Expo Go version supports the SDK; otherwise build a development APK with EAS or the included GitHub workflow.

## Build APK with GitHub Actions
1. Push this project to a GitHub repository.
2. Add `.github/workflows/android-apk.yml` (provided separately in this package).
3. Run the workflow; it builds a debug APK artifact.
4. Install only for adult testing until content screening is implemented.
