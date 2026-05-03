import {Composition} from 'remotion';
import data from './data/videos.generated.json';
import {SakamichiYouTubeDigest} from './compositions/SakamichiYouTubeDigest';
import {VIDEO_FPS, VIDEO_HEIGHT, VIDEO_WIDTH} from './constants/video';
import {getTimeline} from './utils/timeline';
import {PreparedData} from './utils/types';
import './styles.css';

const preparedData = data as PreparedData;
const timeline = getTimeline(preparedData.videos.length);

export const Root = () => {
  return (
    <Composition
      id="SakamichiYouTubeDigest"
      component={SakamichiYouTubeDigest}
      durationInFrames={timeline.totalFrames}
      fps={VIDEO_FPS}
      width={VIDEO_WIDTH}
      height={VIDEO_HEIGHT}
      defaultProps={{data: preparedData}}
    />
  );
};
