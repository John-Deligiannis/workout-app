# Overload: adaptive workout tracker for Android

An offline workout tracker that sets weight, rep and effort (RIR) targets for every set and adjusts them after each session. Your data stays on the phone. No account, no ads, and the app has no internet permission.

## Get the APK onto your phone

### Option A: GitHub builds it for you (nothing to install)
1. Create a **private** repository on github.com.
2. Upload everything in this folder, including the `.github` folder. Use "Add file", then "Upload files", and drag the folder contents in.
3. Open the **Actions** tab. If GitHub asks, enable workflows. The **Build APK** workflow runs on every push (or start it with "Run workflow"). It takes about 5 minutes.
4. Open the finished run, download **Overload-apk**, and unzip it to get `Overload.apk`.
5. Copy `Overload.apk` to your phone (USB, Google Drive or email), tap it, and allow installs from that app when Android asks.

### Option B: Android Studio
1. Install Android Studio, then choose **Open** and pick this folder. Wait for the Gradle sync to finish.
2. Plug in your phone with USB debugging on and press **Run**, or use **Build > Build App Bundle(s) / APK(s) > Build APK(s)**.

Every build is signed with the same key (`app/overload.keystore`), so a newer APK installs over the old one and keeps your data. Keep the repository private because that key is in it.

## Back up your data
Settings > Your data > **Export full backup (JSON)**. Restore it on any install with **Restore from backup**. Progress photos stay on the device and are not in the JSON file.

## Change the app
The app itself is in `web/src` (plain HTML, CSS and JavaScript). After editing, run `python3 web/build.py` to rebuild `app/src/main/assets/www/index.html`. The GitHub workflow does this step automatically.

## What's inside
- **Programs:** a generator that uses your goal, experience, days per week, session length, weak points and gym equipment, plus five built-in programs (Minimalist, Bodybuilding 5-day, Push/Pull/Legs, Foundations, Upper/Lower Transformation). There's also a full program editor and CSV import/export with exact exercise-name matching.
- **Auto-progression:** rule-based. It estimates your 1RM from each set's reps in reserve, learns your rate of progress and your strength/endurance profile per lift, steps RIR down across each block with a deload week, and flags plateaus. The "Why?" button on each exercise explains every target.
- **Logging:** warm-up, drop, failure, myo-rep and partial-rep sets; supersets; left/right logging; RIR (with optional RPE); smart warm-ups; exercise, workout and pinned notes; swaps with suggestions; and custom exercises.
- **Timers:** per-exercise rest timers with a notification when the app is in the background, plus rest tracking per set and per workout. The screen stays on during workouts.
- **Gym profiles:** equipment, bars, plate pairs, dumbbell range, cable/machine pin step and kettlebells. Targets round to loads you can actually make, and the plate calculator draws the loaded bar.
- **Progress:** a customizable dashboard, e1RM and volume charts, weekly sets per muscle, PRs and rep records, full editable history, body metrics with a 7-day weight average, and progress photo comparison.
- **Library:** about 160 exercises with setup and technique cues. There are no videos.
