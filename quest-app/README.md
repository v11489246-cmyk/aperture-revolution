# Quest app (APK)

The Quest app is a Trusted Web Activity made with Meta's Bubblewrap (`@meta-quest/bubblewrap-cli`).
It opens https://v11489246-cmyk.github.io/?app=quest with no browser bar, in immersive mode, and
the game goes straight into VR. The web app it opens is built by `tools/make-webapp.mjs`.

For the app to open without a browser bar, the site must serve `/.well-known/assetlinks.json`
with the SHA-256 fingerprint of the key that signed the APK (`tools/webapp/assetlinks.json`).

## Rebuild

Needs JDK 17, the Android SDK (with `bin/` linked to `cmdline-tools/latest/bin`), and the signing
key `aperture.keystore` (not in the repository: keep your copy safe; an update must be signed
with the same key).

```bash
npm i -g @meta-quest/bubblewrap-cli
cd quest-app
# raise appVersionCode in twa-manifest.json for every new version
bubblewrap update --skipVersionUpgrade
BUBBLEWRAP_KEYSTORE_PASSWORD=... BUBBLEWRAP_KEY_PASSWORD=... bubblewrap build --skipPwaValidation
```

The game itself updates without a new APK: publish a new web app to the site and the app picks it
up the next time it starts online.
