# Bodycam: Zero Hour

Realistic CQB police tactical shooter wrapped as a native fullscreen landscape iOS application (`WKWebView` + WebGL2).

## Repository Structure

```text
.
├── .github/workflows/
│   └── build-ios.yml              # GitHub Actions CI: XcodeGen, arm64 Release build, IPA packaging & release
├── ios/
│   ├── project.yml                # XcodeGen specification (iOS 15.0+, Swift 5.9)
│   └── BodycamZeroHour/
│       ├── AppDelegate.swift      # Landscape lock & idle-timer disable
│       ├── GameViewController.swift # WKWebView, bodycam:// scheme handler, iosHaptic bridge
│       ├── Info.plist             # App metadata, landscape orientations, launch screen
│       ├── Assets.xcassets/       # App icon (1024x1024 RGB) and launch background color
│       └── www/                   # Bundled web assets (index.html, styles.css, bundle.js)
├── web_src/                       # Web engine source & package.json (no node_modules)
├── .gitignore
└── README.md
```

## Building the iOS `.ipa`

The [Build iOS IPA](.github/workflows/build-ios.yml) GitHub Actions workflow runs automatically on every push and supports manual `workflow_dispatch` triggers on `macos-latest`:

1. Installs `xcodegen` via Homebrew and generates `ios/BodycamZeroHour.xcodeproj` from `ios/project.yml`.
2. Compiles a `Release` `arm64` `.app` bundle targeting `iphoneos` (`generic/platform=iOS`) with code signing disabled.
3. Verifies the compiled `arm64` binary and bundled `www/{index.html,styles.css,bundle.js}` assets.
4. Ad-hoc signs the bundle (`codesign --force --deep --sign -`), packages `Payload/BodycamZeroHour.app` into `BodycamZeroHour-v1.0.0.ipa`, and checks archive integrity with `unzip -t`.
5. Uploads `BodycamZeroHour-iOS-IPA` as a workflow artifact and publishes/updates GitHub Release [`v1.0.0`](https://github.com/notirus-1/bodycam-zero-hour/releases/tag/v1.0.0).

### Local Build (macOS + Xcode 15+)

```bash
brew install xcodegen
cd ios && xcodegen generate
xcodebuild -project BodycamZeroHour.xcodeproj -scheme BodycamZeroHour \
  -configuration Release -sdk iphoneos -destination "generic/platform=iOS" \
  -derivedDataPath build CODE_SIGN_IDENTITY="" CODE_SIGNING_REQUIRED=NO CODE_SIGNING_ALLOWED=NO build
```

## Sideloading Instructions

Download `BodycamZeroHour-v1.0.0.ipa` from the [Releases](https://github.com/notirus-1/bodycam-zero-hour/releases/tag/v1.0.0) page (or from the GitHub Actions workflow artifact). The `.ipa` is ad-hoc signed and can be installed with any of the following tools (requires iOS 15.0+):

- **AltStore** — Transfer the `.ipa` to your iPhone, open **AltStore → My Apps → `+`**, select `BodycamZeroHour-v1.0.0.ipa`, and sign in with your Apple ID when prompted. (Free Apple IDs require refreshing every 7 days.)
- **SideStore** — Same as AltStore, using the on-device WireGuard VPN to refresh directly on your iPhone without a computer after initial setup.
- **Sideloadly** — Connect your iPhone to a Mac/PC via USB, drag `BodycamZeroHour-v1.0.0.ipa` into Sideloadly, enter your Apple ID, and click **Start**. Enable **Developer Mode** under *Settings → Privacy & Security* and trust the developer profile under *Settings → General → VPN & Device Management* on first launch.
- **TrollStore** *(supported iOS versions only)* — Open or share `BodycamZeroHour-v1.0.0.ipa` to **TrollStore** and tap **Install**. No 7-day refresh required.
- **ESign** — Import `BodycamZeroHour-v1.0.0.ipa` into ESign, select your signing certificate, tap **Signature**, and then **Install** once signing finishes.
