import {AbsoluteFill, Img, random} from 'remotion';
import {ThumbnailProps} from './types';

const WIDTH = 1280;
const HEIGHT = 720;
const IMAGE_WIDTH = 500;
const IMAGE_HEIGHT = 281;

const FIXED_LAYOUTS = [
  {left: 36, top: 34, scale: 1.02},
  {left: 744, top: 44, scale: 1.02},
  {left: 390, top: 210, scale: 1.08},
  {left: 66, top: 406, scale: 1.02},
  {left: 714, top: 398, scale: 1.02}
];

const getImageLayout = (video: ThumbnailProps['videos'][number], index: number) => {
  const seed = `${video.id}-${index}`;
  const base = FIXED_LAYOUTS[index % FIXED_LAYOUTS.length];
  const rotate = -5 + random(`${seed}-rotate`) * 10;

  return {
    left: base.left,
    top: base.top,
    rotate,
    scale: base.scale
  };
};

export const SakamichiThumbnail = ({videos}: ThumbnailProps) => {
  const topVideos = videos.slice(0, 5);

  return (
    <AbsoluteFill
      style={{
        width: WIDTH,
        height: HEIGHT,
        overflow: 'hidden',
        background: '#f7f8f8',
        fontFamily: 'Meiryo, "Yu Gothic", "Hiragino Kaku Gothic ProN", Arial, sans-serif'
      }}
    >
      <AbsoluteFill
        style={{
          filter: 'blur(12px) brightness(0.86)',
          transform: 'scale(1.04)',
          opacity: 0.95
        }}
      >
        {topVideos.map((video, index) => {
          const layout = getImageLayout(video, index);

          return (
            <Img
              key={`${video.id}-${index}`}
              src={`https://img.youtube.com/vi/${video.id}/maxresdefault.jpg`}
              style={{
                position: 'absolute',
                top: layout.top,
                left: layout.left,
                width: IMAGE_WIDTH,
                height: IMAGE_HEIGHT,
                objectFit: 'cover',
                borderRadius: 20,
                boxShadow: '0 28px 80px rgba(15, 23, 42, 0.32)',
                transform: `rotate(${layout.rotate}deg) scale(${layout.scale})`
              }}
            />
          );
        })}
      </AbsoluteFill>

      <AbsoluteFill
        style={{
          background:
            'linear-gradient(90deg, rgba(255,255,255,0.7) 0%, rgba(255,255,255,0.54) 46%, rgba(255,255,255,0.7) 100%)'
        }}
      />

      <AbsoluteFill
        style={{
          alignItems: 'center',
          justifyContent: 'center',
          textAlign: 'center',
          padding: 64
        }}
      >
        <div
          style={{
            color: '#111827',
            fontSize: 76,
            fontWeight: 900,
            lineHeight: 1.05,
            letterSpacing: 0,
            textShadow: '0 4px 18px rgba(255,255,255,0.95), 0 1px 0 rgba(255,255,255,0.9)'
          }}
        >
          現役 &amp; OG
        </div>
        <div
          style={{
            marginTop: 22,
            color: '#1f2937',
            fontSize: 50,
            fontWeight: 900,
            lineHeight: 1.24,
            letterSpacing: 0,
            textShadow: '0 4px 18px rgba(255,255,255,0.95), 0 1px 0 rgba(255,255,255,0.9)'
          }}
        >
          YouTube更新を再生数順で振り返る
        </div>
      </AbsoluteFill>

{/* --- 追加：最前面の巨大テキスト --- */}
      <AbsoluteFill
        style={{
          alignItems: 'center',
          justifyContent: 'center',
          pointerEvents: 'none', // 下の要素の操作を邪魔しないように設定
          transform: 'translateY(20px)'
        }}
      >
        <div
          style={{
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            color: 'white',
            fontSize: 330, // 画面サイズ(1280)から3割程度はみ出る巨大サイズ
            fontWeight: 900,
            lineHeight: 0.9, // 上下の隙間を詰める
            whiteSpace: 'nowrap',
            textShadow: '0 10px 40px rgba(0,0,0,0.3), 0 0 20px rgba(0,0,0,0.4)' // 黒のぼかし影
          }}
        >
          <div>
            今週<span style={{ fontSize: '0.5em' }}>の</span>坂道
          </div>
          <div style={{ height: 160 }} />
          <div>
            YouTube
          </div>
        </div>
      </AbsoluteFill>
    </AbsoluteFill>
  );
};
