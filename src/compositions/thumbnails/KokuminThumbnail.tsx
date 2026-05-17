import {AbsoluteFill, Img, random} from 'remotion';
import {ThumbnailProps, ThumbnailVideo} from './types';


type Props = ThumbnailProps;

const WIDTH = 1280;
const HEIGHT = 720;
const IMAGE_WIDTH = 550;
const IMAGE_HEIGHT = 309;

// 党のイメージカラー
const DPFP_ORANGE = '#F5B500';
const DARK_BLUE = '#043E80';
const RANKING_RED = '#ff2e2e'; // ランキング用の強い赤

const FIXED_LAYOUTS = [
  {left: -50, top: -20, scale: 1.1},
  {left: 780, top: -30, scale: 1.1},
  {left: 365, top: 200, scale: 1.2},
  {left: -40, top: 430, scale: 1.1},
  {left: 770, top: 420, scale: 1.1}
];

const getImageLayout = (video: ThumbnailVideo, index: number) => {
  const seed = `${video.id}-${index}`;
  const base = FIXED_LAYOUTS[index % FIXED_LAYOUTS.length];
  const rotate = -3 + random(`${seed}-rotate`) * 6;

  return {
    left: base.left,
    top: base.top,
    rotate,
    scale: base.scale
  };
};

export const KokuminThumbnail = ({videos, targetPeriod, generatedAt}: Props) => {
  const topVideos = videos.slice(0, 5);

  const formatMD = (dateString?: string) => {
    if (!dateString) return '';
    const d = new Date(dateString);
    return `${d.getMonth() + 1}/${d.getDate()}`;
  };

  const start = formatMD(targetPeriod?.start);
  const end = formatMD(targetPeriod?.end);
  const gen = formatMD(generatedAt);

  // 文字の縁取り用共通スタイル
  const textStroke = {
    WebkitTextStroke: '12px #fff',
    paintOrder: 'stroke fill',
  };

  return (
    <AbsoluteFill
      style={{
        width: WIDTH,
        height: HEIGHT,
        overflow: 'hidden',
        background: '#000', // 背景を暗くして画像を引き立たせる
        fontFamily: '"Arial Black", "Noto Sans JP", "Hiragino Sans", "Meiryo", sans-serif' // Noto Sans JPを追加
      }}
    >
      {/* 背景画像レイヤー */}
      <AbsoluteFill style={{ opacity: 0.6, filter: 'blur(4px)' }}>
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
                borderRadius: 10,
                boxShadow: '0 0 40px rgba(0,0,0,0.5)',
                transform: `rotate(${layout.rotate}deg) scale(${layout.scale})`
              }}
            />
          );
        })}
      </AbsoluteFill>

      {/* オーバーレイグラデーション（文字を読みやすくする） */}
      <AbsoluteFill
        style={{
          background: 'radial-gradient(circle, rgba(0,0,0,0.2) 0%, rgba(0,0,0,0.6) 100%)'
        }}
      />

      {/* テキストコンテンツ */}
      <AbsoluteFill
        style={{
          alignItems: 'center',
          justifyContent: 'center',
          textAlign: 'center',
          padding: 32
        }}
      >
        {/* 上部バナー（情報の整理棚） */}
        <div
          style={{
            background: DARK_BLUE,
            color: DPFP_ORANGE,
            fontSize: 42,
            fontWeight: 900,
            padding: '12px 40px',
            borderRadius: '50px',
            marginBottom: 30,
            boxShadow: '0 10px 20px rgba(0,0,0,0.3)',
            display: 'flex',
            flexDirection: 'column',
            gap: 4
          }}
        >
          <div style={{ fontSize: 42, fontWeight: 900 }}>国民民主党 議員・公式</div>
          <div style={{ fontSize: 32, fontWeight: 700, opacity: 0.9 }}>（公開:{start}-{end}, 集計:{gen}）</div>
        </div>

        {/* メインタイトル（再生数ランキングのみ） */}
        <div style={{ position: 'relative', marginBottom: 20 }}>
          <div
            style={{
              color: RANKING_RED,
              fontSize: 140, // 中央に単独で配置するため、さらに巨大化
              fontWeight: 900,
              lineHeight: 1.1,
              letterSpacing: -4,
              ...textStroke,
              WebkitTextStroke: '18px #fff',
              filter: 'drop-shadow(0 10px 10px rgba(0,0,0,0.5))'
            }}
          >
            再生数ランキング
          </div>
        </div>

        {/* 問いかけのフッター */}
        <div
          style={{
            marginTop: 40,
            color: '#fff',
            fontSize: 54,
            fontWeight: 900,
            textShadow: '0 4px 10px rgba(0,0,0,0.8)',
            transform: 'rotate(-1deg)',
            background: 'linear-gradient(transparent 60%, #ff0055 60%)', // マーカー風
            padding: '0 10px'
          }}
        >
          今、最も見られている動画はどれ？
        </div>
      </AbsoluteFill>
    </AbsoluteFill>
  );
};