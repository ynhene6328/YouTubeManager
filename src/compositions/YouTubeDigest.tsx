import {AbsoluteFill, Audio, interpolate, Sequence, staticFile} from 'remotion';
import {BGM_FADE_IN_FRAMES, BGM_VOLUME} from '../constants/video';
import {Ending} from '../components/Ending';
import {ListingPhase} from '../components/ListingPhase';
import {Opening} from '../components/Opening';
import {RankingIntro} from '../components/RankingIntro';
import {SpotlightPhase} from '../components/SpotlightPhase';
import {getTargetPeriod} from '../utils/format';
import {getTimeline} from '../utils/timeline';
import {PreparedData} from '../utils/types';

type Props = {
  data: PreparedData;
};

export const YouTubeDigest = ({data}: Props) => {
  const timeline = getTimeline(data.videos.length);
  const rankingIntroStart = timeline.openingFrames + timeline.listFrames;
  const spotlightStart = rankingIntroStart + timeline.rankingIntroFrames;
  const endingStart = spotlightStart + timeline.spotlightFrames;
  const targetPeriod = getTargetPeriod(data.videos);
  const getBgmVolume = (frame: number) =>
    interpolate(frame, [0, BGM_FADE_IN_FRAMES], [0, BGM_VOLUME], {
      extrapolateLeft: 'clamp',
      extrapolateRight: 'clamp'
    });

  return (
    <AbsoluteFill className="screen">
      {data.bgmPublicPath ? <Audio loop src={staticFile(data.bgmPublicPath)} volume={getBgmVolume} /> : null}

      <Sequence durationInFrames={timeline.openingFrames}>
        <Opening durationInFrames={timeline.openingFrames} targetPeriod={targetPeriod} title={data.profile.title} subtitle={data.profile.subtitle} />
      </Sequence>

      <Sequence from={timeline.openingFrames} durationInFrames={timeline.listFrames}>
        <ListingPhase videos={data.videos} durationInFrames={timeline.listFrames} />
      </Sequence>

      <Sequence from={rankingIntroStart} durationInFrames={timeline.rankingIntroFrames}>
        <RankingIntro durationInFrames={timeline.rankingIntroFrames} targetPeriod={targetPeriod} />
      </Sequence>

      <Sequence from={spotlightStart} durationInFrames={timeline.spotlightFrames}>
        <SpotlightPhase videos={data.videos} targetPeriod={targetPeriod} />
      </Sequence>

      <Sequence from={endingStart} durationInFrames={timeline.endingFrames}>
        <Ending channels={data.channels} durationInFrames={timeline.endingFrames} />
      </Sequence>
    </AbsoluteFill>
  );
};
