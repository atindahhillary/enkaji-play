# Security

## Reporting a problem

Please do not open a public issue for a security problem. Use GitHub's private
"Report a vulnerability" button on the Security tab of
https://github.com/atindahhillary/enkaji-play, or contact the maintainer
through their GitHub profile. Say what you found, how to reproduce it and which
version (web or Android APK) is affected. We aim to reply within 7 days.

## What data the app keeps

Enkaji Play has no server, no accounts and no analytics. Everything stays on
the device:

- Progress, settings and guide answers are kept in the browser's localStorage.
- Voice recordings made with the microphone are kept in the browser's storage
  on that phone or computer and are never uploaded.
- The microphone is only used when you press record. The site's
  Permissions-Policy blocks the camera, location and other device features.

Clearing the browser's site data, or uninstalling the app, deletes all of it.

## Checking the Android APK

The APK is served from https://enkaji-play.vercel.app/enkaji-play.apk. Its
SHA-256 checksum is published next to it at
https://enkaji-play.vercel.app/enkaji-play.apk.sha256. Before installing,
compare the two:

- Windows (PowerShell): `Get-FileHash enkaji-play.apk -Algorithm SHA256`
- macOS / Linux: `shasum -a 256 enkaji-play.apk`

If the values differ, do not install the file and please report it.

## iPhone and iPad

There is no App Store app. On iPhone and iPad, Enkaji Play is the web app added
to the home screen: open https://enkaji-play.vercel.app in Safari, tap Share,
then "Add to Home Screen". It works offline after the first visit.
