# SharedContainer — cross-app login (Facebook/Instagram-style SSO)

A React Native (0.85, New Architecture) proof-of-concept where **two separate apps share
one login session**, exactly like Facebook ↔ Instagram:

- Log in on **App A** → open **App B** and you land straight on Home, no login.
- Log out on **App A** → App B keeps its session. Re-opening App A shows **“Continue as …”**
  instead of a full login (because the account is still alive on App B).
- **“Sign out of all apps”** clears the shared account everywhere.

Login is a **demo** — any email + password works, no backend.

| | App A | App B |
|---|---|---|
| iOS bundle id | `com.ti.sharedcontainer.test` | `com.ti.sharedcontainer.test.two` |
| Android applicationId | `com.ti.sharedcontainer.test` | `com.ti.sharedcontainer.test.two` |
| iOS App Group | `group.com.ti.mobile.demo` | `group.com.ti.mobile.demo` |

Both apps are built from **one** JS codebase (`App.tsx` + `src/`). Only the native shell differs.

---

## How the sharing works

There are two storage scopes, exposed by a small native module (`modules/shared-session`):

| Scope | Lifetime | iOS backing | Android backing |
|---|---|---|---|
| `shared` | the signed-in **account**, visible to every sibling app | App Group `NSUserDefaults` suite | a signature-protected, exported `ContentProvider` in each app |
| `local` | this app’s own session flag (`active` / `logged_out`) | standard `NSUserDefaults` | private `SharedPreferences` |

### State machine (`src/session/sessionStore.ts`)

On launch (and on returning to foreground) the app calls `resolveLaunch()`:

```
shared account?  ── no ──▶  LOGIN
       │ yes
local state == 'logged_out'? ── yes ──▶  CONTINUE AS <user>
       │ no
       └────────────────────────────▶  HOME (silent SSO)
```

- **Login** → writes the account to `shared` + sets `local = active`.
- **Logout** → sets `local = logged_out` **only**. The shared account is left untouched, so
  siblings stay logged in and this app will offer “Continue as …” next time.
- **Continue as …** → sets `local = active` again.
- **Not you? / Sign out of all apps** → clears the `shared` account → everyone goes to Login.

### Why this is secure-ish even though it’s a POC

- **iOS:** App Groups are only shared between apps from the **same Apple Developer team**.
- **Android:** the `ContentProvider` is exported but guarded by a `signature`-level permission,
  so only apps **signed with the same key** can read/write it. Both flavors use the same debug
  keystore here; ship them with the same release keystore in production.

---

## Prerequisites

- Node ≥ 22.11, Watchman, the React Native environment (see
  <https://reactnative.dev/docs/set-up-your-environment>).
- **iOS:** Xcode + CocoaPods. If `pod install` fails with
  `Unicode Normalization not appropriate for ASCII-8BIT` (Ruby 4.0 bug), run it with
  `LANG=en_US.UTF-8 LC_ALL=en_US.UTF-8 pod install`.
- **Android:** JDK 17, Android SDK.

```bash
npm install
```

---

## Run on Android (fully configured — nothing else to do)

Two product flavors (`appA`, `appB`) produce two independently-installable apps.

```bash
npm start                # Metro, in one terminal

npm run android:A        # builds + installs "Shared A"
npm run android:B        # builds + installs "Shared B"
```

(or directly: `npx react-native run-android --mode appADebug` / `--mode appBDebug`.)

Both apps install side by side. Test the scenarios below.

---

## Run on iOS

App **A** is fully wired in the Xcode project (bundle id, App Group entitlement, native module
via CocoaPods). App **B** needs a **second target**, which must be created in Xcode (Apple
project files can’t be duplicated safely from the command line).

### App A (ready now)

```bash
cd ios && LANG=en_US.UTF-8 pod install && cd ..
npm run ios            # or open ios/SharedContainer.xcworkspace and Run
```

In Xcode, open **SharedContainer.xcworkspace** → target **SharedContainer** →
**Signing & Capabilities**: confirm **App Groups** lists `group.com.ugville.mobile.demo`
(the `.entitlements` file is already set; pick your Team so signing succeeds).

### App B (one-time Xcode setup)

1. Open `ios/SharedContainer.xcworkspace`.
2. In the target list, **right-click the `SharedContainer` target → Duplicate**. Rename the
   copy to **`SharedContainerB`**.
3. Select **SharedContainerB → General / Signing & Capabilities**:
   - **Bundle Identifier:** `com.ti.sharedcontainer.test.two`
   - **App Groups:** add the **same** group `group.com.ugville.mobile.demo`
     (you can reuse `SharedContainer/SharedContainer.entitlements`, or let Xcode make a new
     one that contains the same group).
   - Set the same **Team**.
4. Duplicating a target also duplicates the `Info.plist`; make sure App B’s `Info.plist` keeps
   the `SharedAppGroupID = group.com.ugville.mobile.demo` key (copy it from
   `SharedContainer/Info.plist` if needed).
5. Add the pods to the new target — in `ios/Podfile`, share the config between both targets:

   ```ruby
   def shared_pods
     config = use_native_modules!
     use_react_native!(:path => config[:reactNativePath],
                       :app_path => "#{Pod::Config.instance.installation_root}/..")
   end

   target 'SharedContainer'  do shared_pods end
   target 'SharedContainerB' do shared_pods end
   ```

   then `cd ios && LANG=en_US.UTF-8 pod install`.
6. Run target **SharedContainerB** on the **same simulator** as App A.

> The friendly labels “App A”/“App B” come from the bundle id mapping in `src/appInfo.ts`, so
> App B is recognised automatically once its bundle id is `…test.two`.

---

## Test scenarios

Install **both** apps on the **same** device/simulator first.

1. **Single sign-on:** Log in on **A** (any email/password). Open **B** → lands on Home
   directly, same user. ✅
2. **Logout is per-app:** On **A**, tap **Log out of App A**. Open **B** → still logged in. ✅
3. **Continue as:** Re-open **A** → shows **“Continue as <name>”** (account still alive on B).
   Tap it → Home. ✅
4. **Sign out everywhere:** On either app, tap **Sign out of all apps** → both apps now show
   the Login screen. ✅
5. **Live foreground sync:** Keep **B** on the Login screen, log in on **A**, switch back to
   **B** → it refreshes to Home.

---

## Project layout

```
App.tsx                         # screen router + foreground re-sync
src/
  appInfo.ts                    # bundle id -> "App A"/"App B" + accent colour
  session/sessionStore.ts       # the SSO state machine
  screens/{Login,Continue,Home}Screen.tsx
  components/Avatar.tsx
modules/shared-session/         # autolinked native module (local package)
  ios/SharedSession.{h,m}                # App Group NSUserDefaults
  android/.../SharedSessionModule.kt     # bridge: local + cross-app shared
  android/.../SharedSessionProvider.kt   # exported, signature-protected store
  android/src/main/AndroidManifest.xml   # provider + signature permission
android/app/
  build.gradle                           # appA / appB product flavors
  src/appA|appB/AndroidManifest.xml      # peer permission + <queries> visibility
ios/SharedContainer/
  SharedContainer.entitlements           # App Group capability
  Info.plist                             # SharedAppGroupID
__tests__/sessionStore.test.ts  # state-machine tests (npm test)
```

## Notes / production hardening

- The shared store keeps the **account identity** only; in a real app store a token/refresh
  token (consider the Keychain + a Keychain Access Group on iOS for shared secrets).
- Android: sign both release builds with the **same** keystore so the signature permission
  grants cross-app access.
- The set of sibling apps is listed in two places (extend both to add a 3rd app):
  `KNOWN_APP_IDS` in `SharedSessionModule.kt` and the `<queries>` / `uses-permission` flavor
  manifests.
- Run `npm test` for the session state-machine tests; `npm run lint` and `npx tsc --noEmit` are
  both clean.
