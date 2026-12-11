# SmartLink Pro

A responsive URL and QR-code management dashboard built with HTML, CSS, and vanilla JavaScript.

## Features
- URL shortening through the public [is.gd API](https://is.gd/apishorteningreference.php) when available
- Local link library saved in browser localStorage
- Copy, search, delete, and click counter (demo analytics)
- QR code generator with PNG download
- Bio link page preview builder
- Dark/light theme
- Responsive desktop and mobile UI

## Run locally
1. Download or clone this repository.
2. Open `index.html` in a browser.

For the best experience, run a local static server (for example VS Code Live Server) because browser clipboard and some APIs work best in a secure context.

## Deploy to Netlify
1. Create a new GitHub repository and upload these project files.
2. In Netlify, choose **Add new site → Import an existing project**.
3. Connect GitHub and select this repository.
4. Build command: leave blank.
5. Publish directory: `.` (root).
6. Deploy.

## Important notes
- The is.gd API needs internet access and may fail depending on browser/network restrictions. In that case the app saves a local demo link.
- Local fallback links are preview identifiers only; they do **not** create a real redirect endpoint.
- Link data and theme preference are stored in the current browser using localStorage. They are not synced across devices or users.
- Click counts are demo analytics based on clicks made from this dashboard; they are not global analytics for the short URL.
- QR Code generation loads QRCode.js from a CDN, so internet access is required.

## Suggested next upgrades
- Add Firebase authentication and Firestore sync.
- Build a redirect endpoint with Firebase Cloud Functions or another backend.
- Track analytics server-side with privacy-aware event collection.
- Add custom domains, team accounts, and expiring/password-protected links.

## License
MIT
