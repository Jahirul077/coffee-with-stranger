# Coffee with Stranger — Full-Stack Live Web App

No chat. No pre-match profile leaks. Discover nearby strangers for coffee with real GPS, adjustable radius (1–50 km), strict server-side profile locking until mutual accept, real-time cancel/decline/accept notifications, and mutual live location sharing on OpenStreetMap.

## Key Security & Privacy Features
- **Server-enforced locked profiles**: Before a request is accepted, the API only returns an anonymous alias (`Coffee Seeker #xxxx`), fuzzy distance, coffee preference, mood, photo count, and up to 4 hobbies — **no name, no photos, no bio, and no exact GPS**.
- **Mutual live GPS unlocked only after accept**: Both users see each other's full 10–12 photo profile and real device location on OpenStreetMap after accepting.
- **Instant cancel / decline / end notifications**: Cancelling, declining, or ending a meetup immediately notifies the other user and revokes location sharing.
- **Auth & Upload safety**: `scrypt` hashed passwords, HMAC-SHA256 `HttpOnly` session cookies, auth rate limiting, MIME/size checks, and client-side Canvas EXIF/GPS metadata stripping.

## Run Locally
```bash
npm install
npm run dev
```
Open `http://localhost:3000`. Create two accounts in two separate browsers (or one normal + one incognito) to test live requests, cancellations, and mutual maps immediately.

## Deploy to Render
1. Push this folder (`coffee-with-stranger`) to a GitHub repository.
2. Go to [Render Dashboard](https://dashboard.render.com) → **New → Blueprint** (or **New → Web Service**).
3. Render automatically reads `render.yaml`:
   - Build Command: `npm install && npm run build`
   - Start Command: `npx next start -H 0.0.0.0 -p $PORT`
   - Health Check: `/api/health`
   - Auto-generates `SESSION_SECRET`
4. Open your live `https://<app>.onrender.com` URL on two phones!
   - **Important:** Real browser GPS (`navigator.geolocation`) requires **HTTPS**, which Render provides automatically.
# coffee-with-stranger
