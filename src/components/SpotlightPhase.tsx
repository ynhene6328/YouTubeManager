import {AbsoluteFill, interpolate, useCurrentFrame} from 'remotion';
import {SPOTLIGHT_FRAMES_PER_VIDEO} from '../constants/video';
import {formatPublishedDate, formatViews, getRankingVideos} from '../utils/format';
import {VideoItem} from '../utils/types';
import {VideoThumbnail} from './VideoThumbnail';

type Props = {
  videos: VideoItem[];
  targetPeriod: string;
};

export const SpotlightPhase = ({videos, targetPeriod}: Props) => {
  const frame = useCurrentFrame();
  const rankedAscending = getRankingVideos(videos);
  const index = Math.min(rankedAscending.length - 1, Math.floor(frame / SPOTLIGHT_FRAMES_PER_VIDEO));
  const video = rankedAscending[index];
  const rank = rankedAscending.length - index;
  const localFrame = frame % SPOTLIGHT_FRAMES_PER_VIDEO;
  const opacity = interpolate(localFrame, [0, 18, SPOTLIGHT_FRAMES_PER_VIDEO - 18, SPOTLIGHT_FRAMES_PER_VIDEO], [0, 1, 1, 0], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp'
  });
  const translateY = interpolate(localFrame, [0, 18], [16, 0], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp'
  });

  if (!video) {
    return (
      <AbsoluteFill className="spotlightEmpty">
        <div>表示対象の動画がありません</div>
      </AbsoluteFill>
    );
  }

  return (
    <AbsoluteFill className="spotlight">
      <div className="spotlightContent" style={{opacity, transform: `translateY(${translateY}px)`}}>
        <aside className="spotlightInfo">
          <p className="eyebrow">Most Viewed</p>
          <div className="rankLabel">No.{rank}</div>
          <dl>
            <dt>Channel</dt>
            <dd>{video.channelName}</dd>
            <dt>Views</dt>
            <dd>{formatViews(video.viewCount)}</dd>
            <dt>Published</dt>
            <dd>{formatPublishedDate(video.publishedAt)}</dd>
            <dt>Link</dt>
            <dd className="descriptionGuide">動画リンクは概要欄に記載しています</dd>
          </dl>
        </aside>

        <section className="spotlightMedia">
          <VideoThumbnail className="spotlightThumbnail" src={video.thumbnailPublicPath} title={video.title} />
          <h2 className="spotlightTitle">{video.title}</h2>
        </section>
      </div>
      {targetPeriod ? <div className="spotlightPeriod">今週の再生数ランキング　{targetPeriod}</div> : null}
    </AbsoluteFill>
  );
};
