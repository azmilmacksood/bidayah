# Native iOS capture evidence

These are unmodified PNGs from the actual installed Bidayah Capacitor app,
not the browser-rendered marketing compositions and not physical devices.

- Workflow: https://github.com/azmilmacksood/rise/actions/runs/50486330849
- Revision: `f5661146e6c8bc15ddb6115271cc8e6f0f0a41f2`
- Artifact: `bidayah-ios-native-screenshots`
- App ID: `com.alqari.bidayah`
- Runtime: Apple iOS Simulator 26.2.
- iPhone 17 Pro Max: `iphone-native-home.png`, 1320 x 2868.
- iPad Pro 13-inch (M5): `ipad-native-home.png`, 2064 x 2752.

The workflow compiled the app, verified its identity, icon catalog and launch
storyboard, installed it, launched it and captured each home screen.
`capture-details.json` is the original workflow-generated device inventory.

Visual inspection confirmed both fathas in the first word, the Bidayah logo,
safe-area spacing and visible reading, listening and navigation controls.
The missing vowel marks observed in Windows Playwright WebKit are not
reproduced on these native home screens.

This is a development Simulator build, not a signed App Store IPA.
It does not prove audio playback, accessibility, every lesson or physical-device
behavior. Perform the device checklist before submission.
