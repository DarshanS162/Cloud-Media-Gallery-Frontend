# Media Gallery Frontend

React Native + Expo mobile app for Cloud Media Gallery.

## Functionality Implemented

### Authentication flow
- Register and login screens
- Session persistence using SecureStore and AsyncStorage
- Automatic access token injection in API requests
- Automatic token refresh on `401` responses
- Session-expiry handling and logout state cleanup

### Gallery experience
- Gallery screen with separate image/video tabs
- Upload media from camera or gallery
- Video upload validation (media type and max duration)
- Upload progress tracking
- Pull-to-refresh and paginated loading
- Media preview modal

### Favourites and profile
- Favourites screen with image/video filtering
- Toggle favourite status
- Profile screen with update name/email
- Logout from profile screen

### Offline-first behavior
- Network status awareness using `NetInfo`
- Local media cache using SQLite
- Cached media shown immediately on initial load
- Offline gallery and favourites view with cache fallback
- Local cache update when favourite status changes

## Project Structure (high level)

- `src/screens`: auth, gallery, favourites, profile screens
- `src/services`: auth, gallery fetch, upload/favourite API calls
- `src/api/client.ts`: Axios client + auth interceptors
- `src/store/AppContext.tsx`: app/session/gallery state management
- `src/db/sqlite.ts`: offline cache storage logic

## Run Locally

1. Install dependencies:
   - `npm install`
2. Set backend API base URL in:
   - `src/api/client.ts`
3. Start Expo:
   - `npm start`
4. Run on device/emulator with:
   - `npm run android` / `npm run ios` / `npm run web`

