# YouTube upload

Rendered videos can be uploaded with a profile-specific YouTube OAuth account.
Each profile uploads to the channel that owns its configured OAuth refresh token.

## Local config

Copy `config/youtube.example.json` to `config/youtube.local.json` and fill in
the credentials for each profile.

`config/youtube.local.json` is ignored by Git. Do not commit OAuth client
secrets, refresh tokens, or downloaded Google credential files.

```json
{
  "profiles": {
    "sakamichi": {
      "channelId": "UCxxxxxxxxxxxxxxxxxxxxxx",
      "clientId": "YOUR_OAUTH_CLIENT_ID.apps.googleusercontent.com",
      "clientSecret": "YOUR_OAUTH_CLIENT_SECRET",
      "refreshToken": "YOUR_REFRESH_TOKEN",
      "defaults": {
        "privacyStatus": "private",
        "categoryId": "24",
        "madeForKids": false,
        "tags": ["youtube-digest"]
      }
    }
  }
}
```

## Commands

Build without uploading:

```powershell
npm run build:weekly -- -BaseDate 2026-06-07 -Profile kokumin
```

Check upload settings without uploading:

```powershell
npm run build:weekly -- -BaseDate 2026-06-07 -Profile kokumin -UploadDryRun
```

Validate OAuth without uploading:

```powershell
npm run auth:youtube -- --profile kokumin
npm run upload:youtube -- --profile kokumin --validate-auth
```

The auth command requests `youtube.upload` for uploads and `youtube.readonly`
to confirm the authenticated channel id before uploading.

Build and upload:

```powershell
npm run build:weekly -- -BaseDate 2026-06-07 -Profile kokumin -Upload
```

Upload an already-rendered output from the current generated data:

```powershell
npm run upload:youtube -- --profile kokumin
```

Use `privacyStatus: "private"` until the OAuth account and target channel have
been verified.
