import {AbsoluteFill, interpolate, useCurrentFrame} from 'remotion';

type Props = {
  channels: string[];
  durationInFrames: number;
};

export const Ending = ({channels, durationInFrames}: Props) => {
  const frame = useCurrentFrame();
  const opacity = interpolate(frame, [0, 24, durationInFrames - 24, durationInFrames], [0, 1, 1, 0], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp'
  });

  return (
    <AbsoluteFill className="ending">
      <div className="endingContent" style={{opacity}}>
        <p className="eyebrow">Channels</p>
        <h2>チャンネル一覧</h2>
        <div className="channelList">
          {channels.length > 0 ? channels.map((channel) => <span key={channel}>{channel}</span>) : <span>対象チャンネルなし</span>}
        </div>
      </div>
    </AbsoluteFill>
  );
};
