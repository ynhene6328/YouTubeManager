/**
 * Render the Thumbnail composition to PNG.
 * Usage: node scripts/render-thumbnail.mjs [--profile <name>]
 */
import {existsSync, readFileSync} from 'node:fs';
import path from 'node:path';
import {execSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const projectRoot = path.resolve(__dirname, '..');

const DEFAULT_PROFILE = 'sakamichi';

const parseProfileArg = () => {
  const idx = process.argv.indexOf('--profile');
  if (idx !== -1 && process.argv[idx + 1]) {
    return process.argv[idx + 1];
  }
  return DEFAULT_PROFILE;
};

const profileName = parseProfileArg();
const profilePath = path.join(projectRoot, 'profiles', `${profileName}.json`);

if (!existsSync(profilePath)) {
  throw new Error(`Profile not found: ${profilePath}`);
}

const profile = JSON.parse(readFileSync(profilePath, 'utf8'));
const outputDir = path.resolve(projectRoot, profile.outputDir ?? `out/${profileName}`);
const outputFile = path.join(outputDir, 'thumbnail.png');

// Run prepare:data first
execSync(`node scripts/prepare-data.mjs --profile ${profileName}`, {
  cwd: projectRoot,
  stdio: 'inherit'
});

// Render the thumbnail
execSync(
  `npx remotion still src/index.ts Thumbnail "${outputFile}" --image-format=png`,
  {cwd: projectRoot, stdio: 'inherit'}
);

console.log(`Rendered: ${path.relative(projectRoot, outputFile)}`);
