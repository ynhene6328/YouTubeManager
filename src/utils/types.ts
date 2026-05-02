export type VideoItem = {
  channelName: string;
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

export type PreparedData = {
  generatedAt: string;
  sourceCsv: string;
  videos: VideoItem[];
  channels: string[];
};

export type Timeline = {
  openingFrames: number;
  listFrames: number;
  spotlightFrames: number;
  endingFrames: number;
  totalFrames: number;
};
