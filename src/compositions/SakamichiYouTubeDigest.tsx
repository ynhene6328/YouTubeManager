import {AbsoluteFill, Sequence} from 'remotion';
import {Ending} from '../components/Ending';
import {ListingPhase} from '../components/ListingPhase';
import {Opening} from '../components/Opening';
import {SpotlightPhase} from '../components/SpotlightPhase';
import {getTargetPeriod} from '../utils/format';
import {getTimeline} from '../utils/timeline';
import {PreparedData} from '../utils/types';

type Props = {
  data: PreparedData;
};

export const SakamichiYouTubeDigest = ({data}: Props) => {
  const timeline = getTimeline(data.videos.length);
  const spotlightStart = timeline.openingFrames + timeline.listFrames;
  const endingStart = spotlightStart + timeline.spotlightFrames;
  const targetPeriod = getTargetPeriod(data.videos);

  return (
    <AbsoluteFill className="screen">
      <Sequence durationInFrames={timeline.openingFrames}>
        <Opening durationInFrames={timeline.openingFrames} targetPeriod={targetPeriod} />
      </Sequence>

      <Sequence from={timeline.openingFrames} durationInFrames={timeline.listFrames}>
        <ListingPhase videos={data.videos} durationInFrames={timeline.listFrames} />
      </Sequence>

      <Sequence from={spotlightStart} durationInFrames={timeline.spotlightFrames}>
        <SpotlightPhase videos={data.videos} targetPeriod={targetPeriod} />
      </Sequence>

      <Sequence from={endingStart} durationInFrames={timeline.endingFrames}>
        <Ending channels={data.channels} />
      </Sequence>
    </AbsoluteFill>
  );
};
