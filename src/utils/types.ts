export type VideoItem = {
  channelName: string;
  channelUrl: string;
  videoUrl: string;
  videoId: string;
  title: string;
  publishedAt: string;
  viewCount: number;
  format: string;
  duration: string;
  thumbnailPath: string;
  thumbnailPublicPath: string | null;
};

export type ProfileConfig = {
  id: string;
  title: string;
  subtitle: string;
  thumbnailTitle: string;
  thumbnailSubtitle: string;
};

export type PreparedData = {
  generatedAt: string;
  sourceCsv: string;
  targetPeriod?: {
    start: string;
    end: string;
    label: string;
  };
  bgmPublicPath?: string | null;
  profile: ProfileConfig;
  videos: VideoItem[];
  channels: string[];
  channelUrls?: Record<string, string>;
};

export type Timeline = {
  openingFrames: number;
  listFrames: number;
  rankingIntroFrames: number;
  spotlightFrames: number;
  endingFrames: number;
  totalFrames: number;
};
