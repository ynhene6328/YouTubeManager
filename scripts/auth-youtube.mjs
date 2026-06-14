/**
 * Create or refresh a YouTube OAuth refresh token for a profile.
 * Usage: node scripts/auth-youtube.mjs --profile <name> [--config config/youtube.local.json]
 */
import {existsSync, mkdirSync, readFileSync, writeFileSync} from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import {randomBytes} from 'node:crypto';
import {fileURLToPath} from 'node:url';
import {google} from 'googleapis';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const projectRoot = path.resolve(__dirname, '..');
const DEFAULT_PROFILE = 'sakamichi';
const DEFAULT_CONFIG_PATH = 'config/youtube.local.json';
const YOUTUBE_UPLOAD_SCOPE = 'https://www.googleapis.com/auth/youtube.upload';
const YOUTUBE_READONLY_SCOPE = 'https://www.googleapis.com/auth/youtube.readonly';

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

const readJson = (filePath, label) => {
  if (!existsSync(filePath)) {
    throw new Error(`${label} not found: ${filePath}`);
  }
  return JSON.parse(readFileSync(filePath, 'utf8'));
};

const writeJson = (filePath, value) => {
  mkdirSync(path.dirname(filePath), {recursive: true});
  writeFileSync(filePath, `${JSON.stringify(value, null, 2)}\n`, 'utf8');
};

const listen = (server) =>
  new Promise((resolve, reject) => {
    server.once('error', reject);
    server.listen(0, '127.0.0.1', () => resolve(server.address()));
  });

const waitForAuthorizationCode = (server, expectedState) =>
  new Promise((resolve, reject) => {
    server.on('request', (req, res) => {
      try {
        const requestUrl = new URL(req.url ?? '/', 'http://127.0.0.1');
        const code = requestUrl.searchParams.get('code');
        const state = requestUrl.searchParams.get('state');
        const error = requestUrl.searchParams.get('error');

        if (error) {
          res.writeHead(400, {'Content-Type': 'text/plain; charset=utf-8'});
          res.end(`Authorization failed: ${error}`);
          reject(new Error(`Authorization failed: ${error}`));
          return;
        }

        if (!code || state !== expectedState) {
          res.writeHead(400, {'Content-Type': 'text/plain; charset=utf-8'});
          res.end('Invalid OAuth response. You can close this tab.');
          return;
        }

        res.writeHead(200, {'Content-Type': 'text/plain; charset=utf-8'});
        res.end('Authorization completed. You can close this tab and return to the terminal.');
        resolve(code);
      } catch (error) {
        reject(error);
      } finally {
        server.close();
      }
    });
  });

const main = async () => {
  const args = parseArgs();
  const profileName = String(args.get('profile') ?? DEFAULT_PROFILE);
  const configArg = String(args.get('config') ?? DEFAULT_CONFIG_PATH);
  const configPath = path.resolve(projectRoot, configArg);

  const uploadConfig = readJson(configPath, 'YouTube upload config');
  const profileConfig = uploadConfig.profiles?.[profileName];

  if (!profileConfig) {
    throw new Error(`YouTube upload config for profile "${profileName}" was not found in ${configArg}`);
  }

  const missingFields = ['clientId', 'clientSecret'].filter((field) => !profileConfig[field]);
  if (missingFields.length > 0) {
    throw new Error(`Missing OAuth fields for profile "${profileName}": ${missingFields.join(', ')}`);
  }

  const server = http.createServer();
  const address = await listen(server);
  const redirectUri = `http://127.0.0.1:${address.port}`;
  const oauth2Client = new google.auth.OAuth2(
    profileConfig.clientId,
    profileConfig.clientSecret,
    redirectUri
  );
  const {codeVerifier, codeChallenge} = await oauth2Client.generateCodeVerifierAsync();
  const state = randomBytes(16).toString('hex');
  const codePromise = waitForAuthorizationCode(server, state);

  const authUrl = oauth2Client.generateAuthUrl({
    access_type: 'offline',
    prompt: 'consent',
    scope: [YOUTUBE_UPLOAD_SCOPE, YOUTUBE_READONLY_SCOPE],
    state,
    code_challenge: codeChallenge,
    code_challenge_method: 'S256'
  });

  console.log(`Authorize YouTube upload for profile "${profileName}".`);
  console.log('');
  console.log('Open this URL in your browser:');
  console.log(authUrl);
  console.log('');
  console.log(`Waiting for Google OAuth redirect on ${redirectUri} ...`);

  const code = await codePromise;
  const {tokens} = await oauth2Client.getToken({
    code,
    codeVerifier
  });

  if (!tokens.refresh_token) {
    throw new Error(
      'Google did not return a refresh token. Revoke this app from your Google Account third-party access page, then run this command again.'
    );
  }

  profileConfig.refreshToken = tokens.refresh_token;
  delete profileConfig.redirectUri;
  writeJson(configPath, uploadConfig);

  console.log('');
  console.log(`Saved refreshToken to ${path.relative(projectRoot, configPath).replaceAll(path.sep, '/')}.`);
  console.log('Run upload validation next: npm.cmd run upload:youtube -- --profile ' + profileName + ' --validate-auth');
};

main().catch((error) => {
  console.error(error?.message ?? error);
  process.exit(1);
});
