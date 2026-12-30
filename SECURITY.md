# Security

## Reporting a problem

Please do not open a public issue for a security problem. Use GitHub's private
"Report a vulnerability" button on the Security tab of
https://github.com/atindahhillary/enkaji-play, or contact the maintainer
through their GitHub profile. Say what you found, how to reproduce it and which
version (web or Android APK) is affected. We aim to reply within 7 days.

## What data the app keeps

Enkaji Play has no accounts. Nothing is sent from the phone unless someone
switches it on (see the next section). Everything below stays on the device:

- Progress, settings and guide answers are kept in the browser's localStorage.
- Voice recordings made with the microphone are kept in the browser's storage
  on that phone or computer and are never uploaded.
- Assessments made on the Assess page: ratings, comments, photos and voice
  recordings. Photos and voice are off for a child until the facilitator
  confirms that a parent or guardian agreed. Photos are made smaller, lose
  their location data, and faces can be hidden before the photo is saved.
- The microphone is only used when you press record. A photo is taken with the
  phone's own camera app; the site's Permissions-Policy blocks direct camera
  access, location and other device features.

Clearing the browser's site data, or uninstalling the app, deletes all of it.

## What is sent, and only if you say yes

### Assessment ratings

It is off until a facilitator taps "Yes, send when online" on the Assess page.
Then each finished assessment is sent when there is signal: the student number
(numbers only, never a name), the school or group, the date, the ratings, the
lessons counted, the game results, the written comment, and how many photos
and recordings exist. Photos and voice recordings are never sent, and practice
rounds are never sent. Deleting an assessment on the phone also deletes the
sent copy, as soon as there is signal. The ratings are stored in Upstash Redis
and read on the password-protected admin page.

The facilitator can save an "evidence pack" file that holds the photos and
recordings, and decides who receives it.

### Anonymous play counts

A phone can choose to share anonymous play counts, so the people running the
programme can see which games are used. It is off until someone taps
"Yes, share" on the Home page, and one tap on the Progress page turns it off
again. While it is on, the phone sends at most every ten minutes:

- a random id made on that phone, which is not tied to a person, a login or a
  device identifier
- counts only: stars, badges, activities and labs finished, which games were
  played on which days, and the levels reached
- the role and reading level chosen in the guide, and whether the app is set
  to Maa

The play counts never include names, voice recordings, photos, or anything
typed into the app. The server keeps only those fields and drops anything else it receives.
The counts are read on a password-protected admin page and are stored in
Upstash Redis. Saying no, or never answering, means nothing at all is sent.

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
