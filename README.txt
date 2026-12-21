LUDO DARWESH — working development build

WHAT IS INCLUDED
- Express + Socket.IO online room server.
- Server-owned game state and dice rolls.
- 2/3/4-player Single mode and 2/4-player Partnership mode.
- Canvas board, room codes, reconnect session tokens, 60-second turn timer.
- Custom game engine and automated tests.
- Capacitor Android wrapper configuration and GitHub Actions APK workflow.

CURRENT STATUS
This is a development build, not yet a verified final release. The 18 game-engine tests pass. A two-device live match, deployment, and Android APK build still need to be completed and tested. Do not advertise it as bug-free until those checks pass.

REQUIREMENTS
- Node.js 24 or newer for the current Capacitor 9 toolchain.
- npm.
- For a local Android build: Android Studio and Android SDK.
- Alternatively, use the included GitHub Actions workflow to build a debug APK in the cloud.

RUN THE WEB SERVER
  npm install
  npm test
  npm run build:web
  npm start
Then open http://localhost:3000

ANDROID APP SETUP
The Android app contains the web client and connects to a separately hosted HTTPS game server.
1. Deploy this Node.js server and confirm the deployed URL works.
2. Set the GitHub repository variable LUDO_SERVER_URL to that HTTPS URL.
3. Push this project to GitHub and run the workflow: Actions > Build Ludo Darwesh APK > Run workflow.
4. Download the generated Ludo-Darwesh-debug-apk artifact and install app-debug.apk on an Android test device.

LOCAL ANDROID BUILD (requires Android SDK)
  npm install
  export LUDO_SERVER_URL="https://YOUR-DEPLOYED-SERVER"
  npm run set:server
  npm run build:web
  npm run android:add
  npm run android:debug
Debug APK output:
  android/app/build/outputs/apk/debug/app-debug.apk

IMPORTANT
- Do not use a placeholder server URL in a final APK.
- Rooms are currently held in memory and disappear if the server restarts.
- A debug APK is for testing; a signed release APK/AAB requires a release signing key.
- Live multiplayer testing on two separate devices is still required.
- The December 15 UI and sound are not included in this uploaded version.
