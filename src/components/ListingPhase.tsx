import {interpolate, useCurrentFrame} from 'remotion';
import {
  FADE_FRAMES,
  GRID_CARD_HEIGHT,
  GRID_COLUMNS,
  GRID_GAP,
  GRID_TOP_PADDING,
  GRID_VISIBLE_ROWS,
  LIST_HOLD_FRAMES
} from '../constants/video';
import {VideoItem} from '../utils/types';
import {VideoCard} from './VideoCard';

type Props = {
  videos: VideoItem[];
  durationInFrames: number;
};

export const ListingPhase = ({videos, durationInFrames}: Props) => {
  const frame = useCurrentFrame();
  const totalRows = Math.ceil(videos.length / GRID_COLUMNS);
  const scrollableRows = Math.max(0, totalRows - GRID_VISIBLE_ROWS);
  const maxScroll = scrollableRows * (GRID_CARD_HEIGHT + GRID_GAP);
  const shouldScroll = videos.length > GRID_COLUMNS * GRID_VISIBLE_ROWS;
  const scrollY = shouldScroll
    ? interpolate(frame, [LIST_HOLD_FRAMES, durationInFrames - LIST_HOLD_FRAMES], [0, -maxScroll], {
        extrapolateLeft: 'clamp',
        extrapolateRight: 'clamp'
      })
    : 0;
  const opacity = interpolate(frame, [0, FADE_FRAMES], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp'
  });

  return (
    <div className="phaseShell" style={{opacity}}>
      <header className="phaseHeader">
        <div>
          <p className="eyebrow">Latest Uploads</p>
          <h1>投稿動画一覧</h1>
        </div>
        <div className="phaseCount">{videos.length} Long videos</div>
      </header>

      <div className="gridViewport">
        <div
          className="videoGrid"
          style={{
            paddingTop: GRID_TOP_PADDING,
            transform: `translateY(${scrollY}px)`
          }}
        >
          {videos.map((video) => (
            <VideoCard key={video.videoUrl} video={video} />
          ))}
        </div>
      </div>
    </div>
  );
};
