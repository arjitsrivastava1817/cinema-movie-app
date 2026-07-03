# 📱 CINEMA — PWA → Play Store & App Store Guide

Your movie recommender is now a fully installable **Progressive Web App (PWA)** with:

- ✅ Web App Manifest (`/manifest.json`) — name, icons, theme colors, shortcuts
- ✅ Service Worker (`/service-worker.js`) — offline app-shell caching
- ✅ App icons (192, 512, maskable, apple-touch-icon)
- ✅ iOS + Android meta tags in `index.html`
- ✅ HTTPS via Emergent (required for PWA install)

---

## STEP 1 — Deploy Your Web App

Before wrapping for stores, you need a **public HTTPS URL**. You have two options:

1. **Use Emergent's Deploy feature** — click "Deploy" in Emergent → get `https://your-app.emergent.host`
2. **Self-host on Vercel/Netlify/Cloudflare Pages** — export the code from Emergent, build `yarn build`, deploy the `build/` folder.

Whichever you pick, note the final URL (e.g. `https://cinema.example.com`) — you'll need it below.

---

## STEP 2 — Google Play Store (via PWABuilder — easiest)

### 2A. Test your PWA installability
1. Open your deployed URL in **Chrome desktop**
2. Open DevTools → **Application** tab → **Manifest** — confirm no errors
3. In the address bar, you should see the **install icon** — try installing it locally to confirm it works

### 2B. Generate the Android package
1. Go to **[https://www.pwabuilder.com](https://www.pwabuilder.com)**
2. Paste your deployed URL → click **Start**
3. Review the scorecard (fix any red items)
4. Click **Package for stores** → choose **Android**
5. Fill in:
   - Package ID: `com.yourname.cinema` (must be unique, reverse-domain format)
   - App name: `CINEMA`
   - Launcher name: `CINEMA`
   - Signing key: let PWABuilder generate one, **download & save the `.keystore` + password** (you need it for every future update!)
6. Click **Download** → you get a `.zip` with:
   - `app-release-signed.aab` — this is what you upload to Play Store
   - `signing.keystore` + credentials
   - Instructions PDF

### 2C. Submit to Google Play
1. Sign up for a **[Google Play Console](https://play.google.com/console)** developer account ($25 one-time fee)
2. Create app → fill store listing (name, description, screenshots, feature graphic)
3. Under **Production** → upload the `.aab` file
4. Complete content rating, target audience, privacy policy questionnaires
5. Submit for review (typically 1–7 days)

### 2D. Digital Asset Links (verify domain ownership)
Google requires proving you own the domain. PWABuilder gives you an `assetlinks.json` file — you must host it at:

```
https://your-domain.com/.well-known/assetlinks.json
```

Follow the PDF instructions PWABuilder ships with your package.

---

## STEP 3 — Apple App Store (harder, requires macOS)

Apple does **not** allow raw PWAs on the App Store. You must wrap with **Capacitor** or use PWABuilder's iOS package.

### Option A — PWABuilder iOS package (recommended)
1. Same PWABuilder site → paste URL → click **Package for stores** → **iOS**
2. Download the Xcode project
3. Open on a **Mac** with **Xcode 15+**
4. In Xcode: set your **Bundle ID** (e.g. `com.yourname.cinema`) and **Team** (Apple Developer account required — $99/year)
5. Archive → **Distribute App** → **App Store Connect**

### Option B — Capacitor (more control)
```bash
# On your machine, after exporting the Emergent code:
cd frontend
yarn add @capacitor/core @capacitor/cli @capacitor/ios
yarn build
npx cap init CINEMA com.yourname.cinema --web-dir=build
npx cap add ios
npx cap sync
npx cap open ios
```
Then in Xcode: configure signing, archive, upload to App Store Connect.

### Submit to App Store
1. Log into **[App Store Connect](https://appstoreconnect.apple.com)**
2. Create a new app → link the build you uploaded
3. Fill metadata: description, keywords, screenshots (6.7", 6.1", 5.5" required)
4. Add **privacy policy URL** (mandatory)
5. Submit for review (typically 1–3 days)

⚠️ **Apple's review team may reject "just a web wrapper" apps.** To increase acceptance chances:
- Include unique native features (push notifications, offline mode, share sheet, native login)
- Show clear value beyond just opening a website
- Your app already qualifies because of the watchlist + theme personalization + offline shell caching

---

## STEP 4 — Store Assets You Need to Prepare

| Asset | Play Store | App Store |
|---|---|---|
| App icon | 512×512 PNG (bundled) | 1024×1024 PNG |
| Screenshots | Phone: 2–8, min 320px | 6.7", 6.1", 5.5" (3 sizes) |
| Feature graphic | 1024×500 | — |
| Short description | 80 chars | Subtitle: 30 chars |
| Full description | 4000 chars | 4000 chars |
| Privacy policy URL | **Required** | **Required** |
| Content rating | Required | Required |

**Tip:** Take screenshots of your web app in Chrome DevTools Device Mode (Pixel 7 for Android, iPhone 14 Pro Max for iOS).

---

## STEP 5 — Privacy Policy (Required)

Since you use Google login + TMDB, you must publish a privacy policy. Free generators:
- [https://app.freeprivacypolicy.com](https://app.freeprivacypolicy.com)
- [https://www.termly.io](https://www.termly.io)

Cover: data collected (email via Google), 3rd parties (TMDB, MongoDB), cookies (session), how to delete account.

---

## Quick Recap

1. ✅ PWA files added (already done — you're ready)
2. 🚀 Deploy to a public HTTPS URL
3. 🤖 PWABuilder.com → download Android `.aab` → upload to Play Console ($25)
4. 🍎 PWABuilder iOS or Capacitor → Xcode → App Store Connect ($99/yr)
5. 📝 Write privacy policy + prepare screenshots
6. ⏳ Wait for review (Play: 1–7 days, Apple: 1–3 days)

---

## Testing Your PWA Now

Visit your Emergent preview URL in Chrome/Edge:
1. Open DevTools → **Lighthouse** → run **Progressive Web App** audit
2. Should score 90+ (theme color, manifest, icons all present)
3. Look for the **install button** in the address bar

**Note:** The service worker only activates in **production builds**, not the dev preview. To test offline caching, run `yarn build && npx serve build` locally, or deploy first.
