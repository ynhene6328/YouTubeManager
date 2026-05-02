import {AbsoluteFill, interpolate, useCurrentFrame} from 'remotion';

type Props = {
  channels: string[];
};

export const Ending = ({channels}: Props) => {
  const frame = useCurrentFrame();
  const opacity = interpolate(frame, [0, 24, 126, 150], [0, 1, 1, 0], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp'
  });

  return (
    <AbsoluteFill className="ending">
      <div className="endingContent" style={{opacity}}>
        <p className="eyebrow">Channels</p>
        <h2>調査対象チャンネル</h2>
        <div className="channelList">
          {channels.length > 0 ? channels.map((channel) => <span key={channel}>{channel}</span>) : <span>対象チャンネルなし</span>}
        </div>
      </div>
    </AbsoluteFill>
  );
};
