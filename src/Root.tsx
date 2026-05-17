import {Composition} from 'remotion';
import data from './data/videos.generated.json';
import {Thumbnail, ThumbnailVideo} from './compositions/Thumbnail';
import {YouTubeDigest} from './compositions/YouTubeDigest';
import {VIDEO_FPS, VIDEO_HEIGHT, VIDEO_WIDTH} from './constants/video';
import {getTimeline} from './utils/timeline';
import {PreparedData} from './utils/types';
import './styles.css';

const preparedData = data as PreparedData;
const timeline = getTimeline(preparedData.videos.length);
const thumbnailVideos: ThumbnailVideo[] = [...preparedData.videos]
  .sort((a, b) => b.viewCount - a.viewCount)
  .slice(0, 5)
  .map((video) => ({
    id: video.videoId,
    title: video.title,
    viewCount: video.viewCount
  }));

export const Root = () => {
  return (
    <>
      <Composition
        id="YouTubeDigest"
        component={YouTubeDigest}
        durationInFrames={timeline.totalFrames}
        fps={VIDEO_FPS}
        width={VIDEO_WIDTH}
        height={VIDEO_HEIGHT}
        defaultProps={{data: preparedData}}
      />
      <Composition
        id="Thumbnail"
        component={Thumbnail}
        durationInFrames={1}
        fps={VIDEO_FPS}
        width={1280}
        height={720}
        defaultProps={{
          videos: thumbnailVideos,
          thumbnailTitle: preparedData.profile.thumbnailTitle,
          thumbnailSubtitle: preparedData.profile.thumbnailSubtitle
        }}
      />
    </>
  );
};
