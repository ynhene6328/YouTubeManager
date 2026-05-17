/**
 * Render the YouTubeDigest composition to MP4.
 * Usage: node scripts/render.mjs [--profile <name>]
 *
 * prepare-data.mjs が生成した videos.generated.json 内の
 * resolvedOutputDir を読み取って出力先を決定する。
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

// Run prepare:data first
execSync(`node scripts/prepare-data.mjs --profile ${profileName}`, {
  cwd: projectRoot,
  stdio: 'inherit'
});

// Read the resolved output dir from the generated data
const generatedDataPath = path.join(projectRoot, 'src', 'data', 'videos.generated.json');
if (!existsSync(generatedDataPath)) {
  throw new Error(`Generated data not found: ${generatedDataPath}`);
}

const generatedData = JSON.parse(readFileSync(generatedDataPath, 'utf8'));
const resolvedOutputDir = path.resolve(projectRoot, generatedData.resolvedOutputDir);
const outputFile = path.join(resolvedOutputDir, `${profileName}-youtube-digest.mp4`);

// Render the composition
execSync(
  `npx remotion render src/index.ts YouTubeDigest "${outputFile}" --codec h264 --pixel-format yuv420p`,
  {cwd: projectRoot, stdio: 'inherit'}
);

console.log(`Rendered: ${path.relative(projectRoot, outputFile)}`);
