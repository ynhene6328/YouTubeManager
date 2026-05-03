import {AbsoluteFill, Sequence} from 'remotion';
import {Ending} from '../components/Ending';
import {ListingPhase} from '../components/ListingPhase';
import {Opening} from '../components/Opening';
import {SpotlightPhase} from '../components/SpotlightPhase';
import {getTimeline} from '../utils/timeline';
import {PreparedData} from '../utils/types';

type Props = {
  data: PreparedData;
};

export const SakamichiYouTubeDigest = ({data}: Props) => {
  const timeline = getTimeline(data.videos.length);
  const spotlightStart = timeline.openingFrames + timeline.listFrames;
  const endingStart = spotlightStart + timeline.spotlightFrames;

  return (
    <AbsoluteFill className="screen">
      <Sequence durationInFrames={timeline.openingFrames}>
        <Opening />
      </Sequence>

      <Sequence from={timeline.openingFrames} durationInFrames={timeline.listFrames}>
        <ListingPhase videos={data.videos} durationInFrames={timeline.listFrames} />
      </Sequence>

      <Sequence from={spotlightStart} durationInFrames={timeline.spotlightFrames}>
        <SpotlightPhase videos={data.videos} />
      </Sequence>

      <Sequence from={endingStart} durationInFrames={timeline.endingFrames}>
        <Ending channels={data.channels} />
      </Sequence>
    </AbsoluteFill>
  );
};
