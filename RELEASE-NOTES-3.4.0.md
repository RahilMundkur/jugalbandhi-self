# Jugalbandhi Self 3.4.0 (iOS build 101 / Android versionCode 101)

## What's new (App Store / Play "What's new")
- Keep listening with the screen locked or the app in the background, with lock-screen, Control Center and notification controls (play, pause, previous, next)
- Sleep timer: pause narration after 15–60 minutes (Reading settings)
- Share any passage as a beautifully designed image card (long-press a paragraph → Share as image)
- Optional daily reminder with a passage from the book (Reading settings)
- Subtle haptic feedback

## Native changes (require `npm install && npx cap sync` then `pod install` in ios/App)
- New local plugin `media-controls-bridge` (iOS Now Playing/remote commands; Android foreground media service + MediaSession)
- New deps: @capacitor/local-notifications, @capacitor/haptics
- iOS: Info.plist UIBackgroundModes = audio
- Android: FOREGROUND_SERVICE(_MEDIA_PLAYBACK), POST_NOTIFICATIONS permissions; Play Console needs a Foreground service declaration (Media playback)

## Not compiled/tested in the authoring sandbox — test on device
Background playback (lock screen, headset buttons, phone-call interruption), reminders (permission prompt, tap opens chapter), share image, sleep timer.
