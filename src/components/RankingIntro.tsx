import {AbsoluteFill, interpolate, useCurrentFrame} from 'remotion';
import {FADE_FRAMES} from '../constants/video';

type Props = {
  durationInFrames: number;
  targetPeriod: string;
};

export const RankingIntro = ({durationInFrames, targetPeriod}: Props) => {
  const frame = useCurrentFrame();
  const opacity = interpolate(frame, [0, FADE_FRAMES, durationInFrames - FADE_FRAMES, durationInFrames], [0, 1, 1, 0], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp'
  });
  const translateY = interpolate(frame, [0, FADE_FRAMES], [18, 0], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp'
  });

  return (
    <AbsoluteFill className="rankingIntro">
      <div className="rankingIntroContent" style={{opacity, transform: `translateY(${translateY}px)`}}>
        <p className="eyebrow">Ranking</p>
        <h2>今週の再生数ランキング</h2>
        {targetPeriod ? <div className="rankingIntroPeriod">{targetPeriod}</div> : null}
      </div>
    </AbsoluteFill>
  );
};
