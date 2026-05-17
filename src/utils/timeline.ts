import {
  ENDING_FRAMES,
  GRID_COLUMNS,
  GRID_VISIBLE_ROWS,
  LIST_STATIC_FRAMES,
  OPENING_FRAMES,
  SPOTLIGHT_FRAMES_PER_VIDEO,
  VIDEO_FPS
} from '../constants/video';
import {Timeline} from './types';

export const getListFrames = (videoCount: number) => {
  if (videoCount <= GRID_COLUMNS * GRID_VISIBLE_ROWS) {
    return LIST_STATIC_FRAMES;
  }

  const totalRows = Math.ceil(videoCount / GRID_COLUMNS);
  const rowsToScroll = Math.max(0, totalRows - GRID_VISIBLE_ROWS);
  // スクロール速度約1.5倍 (元:1行60フレーム -> 変更:1行40フレーム)
  const scrollFrames = Math.max(VIDEO_FPS * 4, rowsToScroll * 40);
  return scrollFrames; // 開始/終了時の停止(LIST_HOLD_FRAMES)を0秒にするため削除
};

export const getTimeline = (videoCount: number): Timeline => {
  const openingFrames = OPENING_FRAMES;
  const listFrames = getListFrames(videoCount);
  const rankingIntroFrames = 0; // ランキングイントロを廃止
  const spotlightFrames = videoCount * SPOTLIGHT_FRAMES_PER_VIDEO;
  const endingFrames = ENDING_FRAMES;

  return {
    openingFrames,
    listFrames,
    rankingIntroFrames,
    spotlightFrames,
    endingFrames,
    totalFrames: openingFrames + listFrames + rankingIntroFrames + spotlightFrames + endingFrames
  };
};
