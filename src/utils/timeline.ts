import {
  ENDING_FRAMES,
  GRID_COLUMNS,
  GRID_VISIBLE_ROWS,
  LIST_HOLD_FRAMES,
  LIST_STATIC_FRAMES,
  OPENING_FRAMES,
  RANKING_INTRO_FRAMES,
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
  const scrollFrames = Math.max(VIDEO_FPS * 6, rowsToScroll * VIDEO_FPS * 2);
  return LIST_HOLD_FRAMES + scrollFrames + LIST_HOLD_FRAMES;
};

export const getTimeline = (videoCount: number): Timeline => {
  const openingFrames = OPENING_FRAMES;
  const listFrames = getListFrames(videoCount);
  const rankingIntroFrames = videoCount > 0 ? RANKING_INTRO_FRAMES : 0;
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
