/**
 * Upload a rendered digest video to YouTube.
 * Usage: node scripts/upload-youtube.mjs --profile <name> [--config config/youtube.local.json] [--dry-run]
 */
import {createReadStream, existsSync, readFileSync} from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {google} from 'googleapis';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const projectRoot = path.resolve(__dirname, '..');
const DEFAULT_PROFILE = 'sakamichi';
const DEFAULT_CONFIG_PATH = 'config/youtube.local.json';

const parseArgs = () => {
  const args = new Map();
  for (let i = 2; i < process.argv.length; i += 1) {
    const arg = process.argv[i];
    if (!arg.startsWith('--')) continue;
    const key = arg.slice(2);
    const next = process.argv[i + 1];
    if (!next || next.startsWith('--')) {
      args.set(key, true);
      continue;
    }
    args.set(key, next);
    i += 1;
  }
  return args;
};

const args = parseArgs();
const profileName = String(args.get('profile') ?? DEFAULT_PROFILE);
const configArg = String(args.get('config') ?? DEFAULT_CONFIG_PATH);
const dryRun = args.has('dry-run');
const validateAuth = args.has('validate-auth');

const readJson = (filePath, label) => {
  if (!existsSync(filePath)) {
    throw new Error(`${label} not found: ${filePath}`);
  }
  return JSON.parse(readFileSync(filePath, 'utf8'));
};

const readOptionalText = (filePath) => {
  if (!existsSync(filePath)) return '';
  return readFileSync(filePath, 'utf8').trim();
};

const resolveProjectPath = (value) => path.resolve(projectRoot, value);

const profilePath = resolveProjectPath(`profiles/${profileName}.json`);
const profile = readJson(profilePath, 'Profile');

const configPath = resolveProjectPath(configArg);
const uploadConfig = readJson(configPath, 'YouTube upload config');
const profileConfig = uploadConfig.profiles?.[profileName];

if (!profileConfig) {
  throw new Error(`YouTube upload config for profile "${profileName}" was not found in ${configArg}`);
}

const generatedDataPath = resolveProjectPath('src/data/videos.generated.json');
const generatedData = readJson(generatedDataPath, 'Generated data');
const resolvedOutputDir = resolveProjectPath(generatedData.resolvedOutputDir);
const videoPath = path.join(resolvedOutputDir, `${profileName}-youtube-digest.mp4`);
const thumbnailPath = path.join(resolvedOutputDir, 'thumbnail.png');
const titlePath = path.join(resolvedOutputDir, 'title.txt');
const descriptionPath = path.join(resolvedOutputDir, 'description.txt');

const videoExists = existsSync(videoPath);
const thumbnailExists = existsSync(thumbnailPath);

if (!videoExists && !dryRun) {
  throw new Error(`Rendered video not found: ${videoPath}`);
}

const defaults = {
  ...(profile.youtube ?? {}),
  ...(profileConfig.defaults ?? {})
};

const title =
  String(args.get('title') ?? '').trim() ||
  readOptionalText(titlePath) ||
  profile.uploadTitle ||
  `${profileName} YouTube Digest`;
const description =
  String(args.get('description') ?? '').trim() ||
  readOptionalText(descriptionPath);
const privacyStatus = String(args.get('privacy') ?? defaults.privacyStatus ?? 'private');
const categoryId = String(args.get('category') ?? defaults.categoryId ?? '24');
const madeForKids = Boolean(defaults.madeForKids ?? false);
const tags = Array.isArray(defaults.tags) ? defaults.tags : [];

const requiredFields = ['clientId', 'clientSecret', 'refreshToken'];
const missingFields = requiredFields.filter((field) => !profileConfig[field]);
if (missingFields.length > 0) {
  throw new Error(`Missing YouTube credentials for profile "${profileName}": ${missingFields.join(', ')}`);
}

const uploadSummary = {
  profile: profileName,
  channelId: profileConfig.channelId ?? '(OAuth account default channel)',
  video: path.relative(projectRoot, videoPath).replaceAll(path.sep, '/'),
  videoExists,
  thumbnail: thumbnailExists ? path.relative(projectRoot, thumbnailPath).replaceAll(path.sep, '/') : null,
  title,
  privacyStatus,
  categoryId,
  madeForKids,
  tags
};

if (dryRun) {
  console.log(JSON.stringify(uploadSummary, null, 2));
  console.log('Dry run complete. No upload was performed.');
  process.exit(0);
}

const oauth2Client = new google.auth.OAuth2(
  profileConfig.clientId,
  profileConfig.clientSecret,
  profileConfig.redirectUri
);
oauth2Client.setCredentials({refresh_token: profileConfig.refreshToken});

const youtube = google.youtube({version: 'v3', auth: oauth2Client});

const formatErrorValue = (value) => {
  if (value === undefined || value === null) return '';
  if (typeof value === 'string') return value;
  try {
    return JSON.stringify(value);
  } catch {
    return String(value);
  }
};

const exitWithUploadError = (error) => {
  const googleError = error?.response?.data?.error;
  const googleDescription = error?.response?.data?.error_description;
  const googleMessage = error?.response?.data?.message;
  const status = error?.response?.status ?? error?.status;

  if (googleError === 'invalid_grant') {
    console.error(`YouTube OAuth token refresh failed for profile "${profileName}": invalid_grant.`);
    console.error('');
    console.error('Check config/youtube.local.json:');
    console.error('- refreshToken was issued with the same clientId and clientSecret in this profile');
    console.error('- the OAuth consent screen is not still in Testing with an expired 7-day refresh token');
    console.error('- the Google account that granted the token owns the expected YouTube channel');
    console.error('- the token was not revoked by the user or by regenerating OAuth credentials');
    console.error('');
    console.error('Create a new refreshToken for this profile, then run with -UploadDryRun before uploading.');
    process.exit(1);
  }

  const reason = error?.response?.data?.details?.find?.((detail) => detail.reason)?.reason;
  if (reason === 'ACCESS_TOKEN_SCOPE_INSUFFICIENT') {
    console.error(`YouTube OAuth scopes are insufficient for profile "${profileName}".`);
    console.error('');
    console.error('Run authorization again so the token includes both upload and channel validation scopes:');
    console.error(`npm.cmd run auth:youtube -- --profile ${profileName}`);
    console.error('');
    console.error('Then validate again:');
    console.error(`npm.cmd run upload:youtube -- --profile ${profileName} --validate-auth`);
    process.exit(1);
  }

  const details = [
    status ? `HTTP ${status}` : '',
    formatErrorValue(googleError),
    formatErrorValue(googleDescription),
    formatErrorValue(googleMessage),
    !googleError && !googleDescription && !googleMessage ? formatErrorValue(error?.message ?? error) : ''
  ].filter(Boolean);
  console.error(`YouTube upload failed for profile "${profileName}": ${details.join(' - ')}`);
  process.exit(1);
};

try {
  if (profileConfig.channelId || validateAuth) {
    const channelResponse = await youtube.channels.list({
      part: 'id',
      mine: true
    });
    const authenticatedChannelIds = (channelResponse.data.items ?? [])
      .map((channel) => channel.id)
      .filter(Boolean);

    if (profileConfig.channelId && !authenticatedChannelIds.includes(profileConfig.channelId)) {
      throw new Error(
        `Authenticated channel does not match profile "${profileName}". ` +
          `Expected ${profileConfig.channelId}, got ${authenticatedChannelIds.join(', ') || 'none'}.`
      );
    }

    if (validateAuth) {
      console.log(`OAuth validation succeeded for profile "${profileName}".`);
      console.log(`Authenticated channel ids: ${authenticatedChannelIds.join(', ') || 'none'}`);
      process.exit(0);
    }
  }

console.log(`Uploading ${uploadSummary.video} to YouTube (${uploadSummary.channelId})...`);
const insertResponse = await youtube.videos.insert({
  part: 'snippet,status',
  requestBody: {
    snippet: {
      title,
      description,
      categoryId,
      tags
    },
    status: {
      privacyStatus,
      selfDeclaredMadeForKids: madeForKids
    }
  },
  media: {
    body: createReadStream(videoPath)
  }
});

const videoId = insertResponse.data.id;
if (!videoId) {
  throw new Error('Upload completed but YouTube did not return a video id.');
}

if (thumbnailExists) {
  console.log('Uploading thumbnail...');
  await youtube.thumbnails.set({
    videoId,
    media: {
      body: createReadStream(thumbnailPath)
    }
  });
}

console.log(`Uploaded: https://www.youtube.com/watch?v=${videoId}`);
} catch (error) {
  exitWithUploadError(error);
}
