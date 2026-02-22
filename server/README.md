# Server - travel-food-app

This small Express server verifies Google ID tokens (frontend sign-in) and calls Google Generative Language (Gemini/PaLM) to analyze a user's uploaded image and preferences.

## Purpose
- Verify frontend Google Sign-In ID token (optional, requires `GOOGLE_CLIENT_ID`).
- Receive `image` and `foodText` from the frontend `POST /analyze`.
- Call Google Generative Language API (PaLM/Gemini) server-side and return structured JSON with `location`, `restaurants`, and `touristSpots`.

## Required environment variables
- `GOOGLE_CLIENT_ID` - (optional) OAuth client ID used on frontend to verify ID tokens on the server.
- `GOOGLE_PALM_MODEL` - (optional) PaLM model resource path, default: `models/text-bison-001`.
- `GOOGLE_PALM_API_BASE` - (optional) API base URL, default: `https://generativelanguage.googleapis.com/v1beta2`.
- `GOOGLE_APPLICATION_CREDENTIALS` - path to your Google service account JSON file with access to the Generative Language API (required to call PaLM).

### Calling PaLM as the signed-in user (optional)

If you prefer to call PaLM using the user's own Google account (so the model call is made on the user's behalf), the frontend must request an OAuth access token with the appropriate scope and send it to the server. This repository supports that flow:

- Frontend: uses Google Identity Services token client to request the `https://www.googleapis.com/auth/cloud-platform` scope and obtains an `access_token`.
- Frontend then includes the token in the `Authorization: Bearer <token>` header when calling `POST /analyze`.
- Server: if it finds a `Bearer` token in the `Authorization` header, it will use that token when calling the PaLM API. If no user token is supplied, the server falls back to service-account-based access.

Notes:
- The user will be prompted to consent to the requested scope. Make sure your OAuth consent screen is configured and the OAuth client (used on the frontend) is authorized to request cloud-platform scope.
- When using the user's token, the API call will run under the user's identity and quota/billing scope applies accordingly.

## Setup
1. Create or select a Google Cloud project.
2. Enable the "Generative Language API" (PaLM/Gemini) for that project.
3. Create a service account with `roles/viewer` plus the Generative Language API access, then create and download a JSON key.
4. Set `GOOGLE_APPLICATION_CREDENTIALS` to the path of that JSON file. Example (PowerShell):

```powershell
$env:GOOGLE_APPLICATION_CREDENTIALS="C:\path\to\service-account.json"
$env:GOOGLE_CLIENT_ID="YOUR_GOOGLE_OAUTH_CLIENT_ID"
node server/server.js
```

If using Vite dev server for the frontend, set `VITE_GOOGLE_CLIENT_ID` in the frontend environment (.env) like:

```
VITE_GOOGLE_CLIENT_ID=YOUR_GOOGLE_OAUTH_CLIENT_ID
```

Then restart the Vite dev server.

## Running locally
Install server deps (in `server` folder):

```bash
cd server
npm install
node server.js
```

Server listens on `http://localhost:3000` by default.

## Notes and security
- Keep your service account JSON private. Do not commit it to source control.
- The server exchanges the service account credentials for an access token and calls Google APIs directly.
- The prompt used to call the model asks for JSON-only output; the server attempts to parse the model's text output into JSON. If parsing fails, a safe mocked result is returned.

## Next steps
- Improve prompt engineering for more accurate structured output.
- Add content moderation/sanitization if you accept arbitrary user text.
- Support direct image analysis via a Vision API + multimodal PaLM (if desired), which requires uploading image to Cloud Storage or encoding and using the appropriate multimodal endpoints.
- Add rate-limiting and authentication for production use.
