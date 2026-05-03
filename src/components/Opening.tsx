import {AbsoluteFill, interpolate, useCurrentFrame} from 'remotion';
import {FADE_FRAMES} from '../constants/video';

type Props = {
  durationInFrames: number;
  targetPeriod: string;
};

export const Opening = ({durationInFrames, targetPeriod}: Props) => {
  const frame = useCurrentFrame();
  const opacity = interpolate(frame, [0, 36, durationInFrames - FADE_FRAMES, durationInFrames], [0, 1, 1, 0], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp'
  });
  const translateY = interpolate(frame, [0, 36], [24, 0], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp'
  });

  return (
    <AbsoluteFill className="opening">
      <div className="openingTitle" style={{opacity, transform: `translateY(${translateY}px)`}}>
        坂道グループ YouTube投稿まとめ
      </div>
      {targetPeriod ? (
        <div className="openingPeriod" style={{opacity}}>
          {targetPeriod}
        </div>
      ) : null}
      <div className="openingSub" style={{opacity}}>
        Recent uploads and most viewed videos
      </div>
    </AbsoluteFill>
  );
};
