import {AbsoluteFill, interpolate, useCurrentFrame} from 'remotion';

export const Opening = () => {
  const frame = useCurrentFrame();
  const opacity = interpolate(frame, [0, 36], [0, 1], {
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
      <div className="openingSub">Recent uploads and most viewed videos</div>
    </AbsoluteFill>
  );
};
