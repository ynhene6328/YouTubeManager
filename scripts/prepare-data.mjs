import {copyFileSync, existsSync, mkdirSync, readFileSync, writeFileSync} from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const projectRoot = path.resolve(__dirname, '..');

// --- Profile loading ---------------------------------------------------

const DEFAULT_PROFILE = 'sakamichi';

const parseProfileArg = () => {
  const idx = process.argv.indexOf('--profile');
  if (idx !== -1 && process.argv[idx + 1]) {
    return process.argv[idx + 1];
  }
  return DEFAULT_PROFILE;
};

const loadProfile = (profileName) => {
  const profilePath = path.resolve(projectRoot, 'profiles', `${profileName}.json`);
  if (!existsSync(profilePath)) {
    throw new Error(`Profile not found: ${profilePath}`);
  }

  const raw = JSON.parse(readFileSync(profilePath, 'utf8'));

  return {
    id: raw.id ?? profileName,
    channelsCsv: path.resolve(projectRoot, raw.channelsCsv ?? `profiles/${profileName}/channels.csv`),
    title: raw.title ?? '',
    subtitle: raw.subtitle ?? '',
    descriptionHeader: raw.descriptionHeader ?? '',
    uploadTitle: raw.uploadTitle ?? '',
    outputDir: path.resolve(projectRoot, raw.outputDir ?? `out/${profileName}`)
  };
};

const profileName = parseProfileArg();
const profile = loadProfile(profileName);

// --- Paths (resolved from profile) ------------------------------------

const inputArg = process.argv.find((arg, i) => i > 1 && !arg.startsWith('--') && process.argv[i - 1] !== '--profile');
const inputPath = inputArg ? path.resolve(projectRoot, inputArg) : null;
const csvInputPath = inputPath ?? path.resolve(projectRoot, 'youtube_results.csv');

const outputDir = path.join(projectRoot, 'src', 'data');
const outputPath = path.join(outputDir, 'videos.generated.json');
const thumbnailOutputDir = path.join(projectRoot, 'public', 'thumbnails');
const musicSourcePath = path.join(projectRoot, 'music', 'Morning.mp3');
const musicOutputDir = path.join(projectRoot, 'public', 'music');
const musicOutputPath = path.join(musicOutputDir, 'Morning.mp3');

// --- CSV parsing -------------------------------------------------------

const headerAliases = {
  channelUrl: ['チャンネルURL', 'channelUrl', 'channel_url'],
  channelName: ['チャンネル名', 'channelName', 'channel_name'],
  videoUrl: ['動画URL', 'videoUrl', 'video_url', 'url'],
  title: ['タイトル', 'title'],
  publishedAt: ['投稿日時', 'publishedAt', 'published_at'],
  viewCount: ['再生数', 'viewCount', 'view_count'],
  format: ['動画種別', 'format', 'videoFormat', 'video_format'],
  duration: ['動画時間', 'duration'],
  thumbnailPath: ['thumbnail_path', 'サムネイルパス', 'thumbnailPath']
};

const parseCsv = (text) => {
  const rows = [];
  let row = [];
  let cell = '';
  let inQuotes = false;

  for (let i = 0; i < text.length; i += 1) {
    const char = text[i];
    const next = text[i + 1];

    if (char === '"' && inQuotes && next === '"') {
      cell += '"';
      i += 1;
      continue;
    }

    if (char === '"') {
      inQuotes = !inQuotes;
      continue;
    }

    if (char === ',' && !inQuotes) {
      row.push(cell);
      cell = '';
      continue;
    }

    if ((char === '\n' || char === '\r') && !inQuotes) {
      if (char === '\r' && next === '\n') {
        i += 1;
      }
      row.push(cell);
      if (row.some((value) => value.trim() !== '')) {
        rows.push(row);
      }
      row = [];
      cell = '';
      continue;
    }

    cell += char;
  }

  row.push(cell);
  if (row.some((value) => value.trim() !== '')) {
    rows.push(row);
  }

  return rows;
};

const getValue = (record, key) => {
  for (const header of headerAliases[key]) {
    if (record[header] !== undefined) {
      return record[header].trim();
    }
  }
  return '';
};

const getVideoId = (videoUrl) => {
  try {
    const url = new URL(videoUrl);
    if (url.hostname.includes('youtu.be')) {
      return url.pathname.replace('/', '');
    }
    return url.searchParams.get('v') ?? '';
  } catch {
    return '';
  }
};

const normalizeViewCount = (value) => {
  const numeric = Number(String(value).replace(/[^\d]/g, ''));
  return Number.isFinite(numeric) ? numeric : 0;
};

const toPublicThumbnail = (thumbnailPath, videoId) => {
  const candidates = [];
  if (thumbnailPath) {
    candidates.push(path.resolve(projectRoot, thumbnailPath));
  }
  if (videoId) {
    candidates.push(path.join(projectRoot, 'cache', 'thumbnails', `${videoId}.jpg`));
    candidates.push(path.join(projectRoot, 'cache', 'thumbnails', `${videoId}.png`));
  }

  const source = candidates.find((candidate) => existsSync(candidate));
  if (!source) {
    return null;
  }

  mkdirSync(thumbnailOutputDir, {recursive: true});
  const extension = path.extname(source) || '.jpg';
  const filename = `${videoId || path.basename(source, extension)}${extension}`;
  const target = path.join(thumbnailOutputDir, filename);
  copyFileSync(source, target);
  return `thumbnails/${filename}`;
};

const copyBgm = () => {
  if (!existsSync(musicSourcePath)) {
    return null;
  }

  mkdirSync(musicOutputDir, {recursive: true});
  copyFileSync(musicSourcePath, musicOutputPath);
  return 'music/Morning.mp3';
};

const formatPeriodDate = (value) => {
  const date = new Date(value);
  const parts = new Intl.DateTimeFormat('ja-JP', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    timeZone: 'Asia/Tokyo'
  }).formatToParts(date);

  const year = parts.find((part) => part.type === 'year')?.value ?? '';
  const month = parts.find((part) => part.type === 'month')?.value ?? '';
  const day = parts.find((part) => part.type === 'day')?.value ?? '';
  return `${year}/${month}/${day}`;
};

/**
 * 期間フォルダ名用の日付文字列を生成する（YYYY-MM-DD形式）。
 */
const formatPeriodFolderDate = (value) => {
  const date = new Date(value);
  const parts = new Intl.DateTimeFormat('ja-JP', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    timeZone: 'Asia/Tokyo'
  }).formatToParts(date);

  const year = parts.find((part) => part.type === 'year')?.value ?? '';
  const month = parts.find((part) => part.type === 'month')?.value ?? '';
  const day = parts.find((part) => part.type === 'day')?.value ?? '';
  return `${year}-${month}-${day}`;
};

const getTargetPeriod = (videos) => {
  const timestamps = videos
    .map((video) => Date.parse(video.publishedAt))
    .filter((timestamp) => Number.isFinite(timestamp));

  if (timestamps.length === 0) {
    return {start: '', end: '', label: '', folderName: ''};
  }

  const start = new Date(Math.min(...timestamps)).toISOString();
  const end = new Date(Math.max(...timestamps)).toISOString();
  const startLabel = formatPeriodDate(start);
  const endLabel = formatPeriodDate(end);
  const folderName = `${formatPeriodFolderDate(start)}_${formatPeriodFolderDate(end)}`;

  return {
    start: startLabel,
    end: endLabel,
    label: `${startLabel} - ${endLabel}`,
    folderName
  };
};

const getChannelGroups = (videos) => {
  const groups = new Map();
  for (const video of videos) {
    if (!groups.has(video.channelName)) {
      groups.set(video.channelName, {
        name: video.channelName,
        url: video.channelUrl,
        videos: []
      });
    }

    const group = groups.get(video.channelName);
    if (!group.url && video.channelUrl) {
      group.url = video.channelUrl;
    }
    group.videos.push(video);
  }
  return [...groups.values()];
};

const buildDescription = (videos, period) => {
  const headerText = profile.descriptionHeader
    ? profile.descriptionHeader
        .replace('{start}', period.start)
        .replace('{end}', period.end)
    : `${period.start}～${period.end}に投稿された動画のまとめです。`;

  const lines = [
    headerText,
    '',
    '紹介している動画とチャンネルは以下です。',
    ''
  ];

  for (const group of getChannelGroups(videos)) {
    lines.push(`■${group.name}`);
    if (group.url) {
      lines.push(encodeURI(group.url));
    }
    lines.push('');
    lines.push(...group.videos.map((video) => video.videoUrl));
    lines.push('');
  }

  return `${lines.join('\n').trimEnd()}\n`;
};

const buildTitle = (period) => {
  if (!profile.uploadTitle) return '';
  return profile.uploadTitle
    .replace('{start}', period.start)
    .replace('{end}', period.end) + '\n';
};

// --- Main --------------------------------------------------------------

if (!existsSync(csvInputPath)) {
  throw new Error(`CSV file not found: ${csvInputPath}`);
}

console.log(`Profile: ${profile.id}`);

const csvText = readFileSync(csvInputPath, 'utf8').replace(/^\uFEFF/, '');
const [headers, ...rows] = parseCsv(csvText);

if (!headers?.length) {
  throw new Error(`CSV header is missing: ${csvInputPath}`);
}

const records = rows.map((row) =>
  Object.fromEntries(headers.map((header, index) => [header.trim(), row[index] ?? '']))
);

const videos = records
  .map((record) => {
    const channelUrl = getValue(record, 'channelUrl');
    const channelName = getValue(record, 'channelName');
    const videoUrl = getValue(record, 'videoUrl');
    const videoId = getVideoId(videoUrl);
    const thumbnailPath = getValue(record, 'thumbnailPath');

    return {
      channelUrl,
      channelName,
      videoUrl,
      videoId,
      title: getValue(record, 'title'),
      publishedAt: getValue(record, 'publishedAt'),
      viewCount: normalizeViewCount(getValue(record, 'viewCount')),
      format: getValue(record, 'format'),
      duration: getValue(record, 'duration'),
      thumbnailPath,
      thumbnailPublicPath: toPublicThumbnail(thumbnailPath, videoId)
    };
  })
  .filter((video) => video.format === 'Long')
  .sort((a, b) => Date.parse(b.publishedAt) - Date.parse(a.publishedAt));

const channels = [...new Set(videos.map((video) => video.channelName).filter(Boolean))];
const channelUrls = Object.fromEntries(
  getChannelGroups(videos)
    .filter((channel) => channel.url)
    .map((channel) => [channel.name, channel.url])
);
const targetPeriod = getTargetPeriod(videos);
const bgmPublicPath = copyBgm();

// --- 期間サブフォルダ付き出力先を決定 ---------------------------------

const periodFolder = targetPeriod.folderName || 'unknown';
const resolvedOutputDir = path.join(profile.outputDir, periodFolder);
const descriptionOutputPath = path.join(resolvedOutputDir, 'description.txt');
const titleOutputPath = path.join(resolvedOutputDir, 'title.txt');

const payload = {
  generatedAt: new Date().toISOString(),
  sourceCsv: path.relative(projectRoot, csvInputPath).replaceAll(path.sep, '/'),
  targetPeriod,
  bgmPublicPath,
  resolvedOutputDir: path.relative(projectRoot, resolvedOutputDir).replaceAll(path.sep, '/'),
  profile: {
    id: profile.id,
    title: profile.title,
    subtitle: profile.subtitle
  },
  videos,
  channels,
  channelUrls
};

mkdirSync(outputDir, {recursive: true});
mkdirSync(resolvedOutputDir, {recursive: true});
writeFileSync(outputPath, `${JSON.stringify(payload, null, 2)}\n`, 'utf8');
writeFileSync(descriptionOutputPath, buildDescription(videos, targetPeriod), 'utf8');
if (profile.uploadTitle) {
  writeFileSync(titleOutputPath, buildTitle(targetPeriod), 'utf8');
}

// youtube_results.csv を出力フォルダにコピー
if (existsSync(csvInputPath)) {
  const csvOutputPath = path.join(resolvedOutputDir, path.basename(csvInputPath));
  copyFileSync(csvInputPath, csvOutputPath);
  console.log(`Copied ${path.relative(projectRoot, csvOutputPath).replaceAll(path.sep, '/')}`);
}

console.log(`Prepared ${videos.length} Long videos`);
console.log(`Output: ${path.relative(projectRoot, resolvedOutputDir).replaceAll(path.sep, '/')}`);
