# Enkaji Play

Six Bricks play-based learning for facilitators and the Mothers Who Teach
programme in the Maasai Mara. Built to keep working after the trainer goes
home: offline, on a cheap Android phone, in Maa, Kiswahili and Kenyan English.

**Live:** https://enkaji-play.vercel.app
**Android:** https://enkaji-play.vercel.app/enkaji-play.apk

## What it is

Six Bricks is six interlocking bricks and nothing else. The method works. What
breaks is the week after training, when the facilitator has no activity bank,
no lesson structure and no data bundle. Enkaji Play is that activity bank,
running with no server and no connection.

- **30 brick activities** across seven areas: Numbers, Language, Look &
  Remember, Body & Hands, Feelings & Friends, Make & Imagine, and Unplugged
  Coding. Each carries an age band, a duration and a brick layout, and each has
  a "no bricks" version using things already in the home.
- **19 games**, including Maa First (early number sense in Maa, which adjusts
  its difficulty to the child) and five Feelings and Friends games on social and
  emotional learning with a daily mood check-in. Every game has a "With real
  things" mode that needs no phone.
- **6 hands-on labs** (ramp, pulley, seesaw, bridge, roof, herder) with 3D
  simulations online and local-material builds offline. Both feed the same
  results table.
- **Recorded voice, no text-to-speech.** Wherever the app speaks, it is a
  recorded human voice in Maa, Kiswahili or Kenyan English. Lines that are not
  yet recorded are shown as text for the mother to read, and more are recorded
  as the work continues.
- **Offline first**: an installable PWA with a service worker, plus an Android
  build for phones that will not install anything bigger.

## Privacy

No accounts. Nothing about a child leaves the phone. A phone can choose to send
anonymous play counts, so the people running the programme can see which games
are used. It is off until someone taps "Yes, share", and it never sends names,
voice recordings, photos or anything typed into the app.

[SECURITY.md](SECURITY.md) is the authoritative account of what is kept, what
is sent and how to report a problem. If this README and SECURITY.md ever
disagree, SECURITY.md is right.

## Running it

It is a static site with no build step.

```
node tools/serve.js      # then open http://localhost:5177
node check.js .          # smoke test: renders every scene, avatar and build
```

After changing anything that is cached, bump `VERSION` in `sw.js` or phones
keep the old files. Run `node --check sw.js` after resolving any merge
conflict in it.

## Licence

The code is MIT licensed. **The voice recordings, 3D renders and artwork are
not covered by it** and remain all rights reserved. See [LICENSE](LICENSE).

The recordings are the voices of real people from this community, contributed
for this app. Please do not reuse them elsewhere.
