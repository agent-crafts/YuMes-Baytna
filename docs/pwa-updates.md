# PWA updates

Run `npm run build` for every deployment. The build fingerprints the client
assets in `dist/client/sw.js` and versions manifest and Apple touch icon URLs
when their contents change. Deploy the complete build together using the
existing Wrangler deployment workflow.

The app checks for worker updates on startup, when the tab becomes visible,
and hourly while visible. An installed waiting worker triggers the update
dialog. Choosing Update now activates it and reloads the page. Later dismisses
the dialog for the current page session. Other open tabs can accept their reload
separately. Activation removes only old YuMes offline caches. Cookies, local
preferences and server data remain untouched.

The first deployment of this feature requires a page reload to load the new
update UI. Browsers control installed home-screen icons. If an iPhone still
shows the old icon after deployment, remove the home-screen app and add it
again from Safari.

The generated `pwa-version.json` and HTML build marker also let resumed mobile
sessions compare their loaded version with the deployed version. The app checks
on page restore and reconnection. Accepting an update navigates with a temporary
revision query parameter to bypass stale HTML, then removes the parameter from
the address bar. This cannot change an operating-system home-screen icon.

The build also fingerprints installed branding (manifest names and icon assets,
including the Apple home-screen icon and title) as `brandingRevision`. The same
update dialog detects a changed branding revision on installed iOS/iPadOS apps
and shows reinstallation instructions when necessary. A first upgrade from a
release without a branding marker may show the instructions as a precaution.
Acknowledging the notice stores the current branding revision locally. Ordinary
code updates leave this revision unchanged. Android browser-managed metadata
updates are independent of the service worker. The app never removes itself or
clears user data to update the icon.
