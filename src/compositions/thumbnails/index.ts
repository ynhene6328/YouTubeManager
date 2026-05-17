import {ThumbnailComponent} from './types';
import {SakamichiThumbnail} from './SakamichiThumbnail';
import {KokuminThumbnail} from './KokuminThumbnail';

/**
 * プロファイルIDごとのThumbnailコンポーネントレジストリ。
 * 新しいプロファイルを追加する際は、対応するThumbnailコンポーネントを作成し、
 * ここにエントリを追加してください。
 */
export const thumbnailRegistry: Record<string, ThumbnailComponent> = {
  sakamichi: SakamichiThumbnail,
  kokumin: KokuminThumbnail,
};

export const getThumbnailComponent = (profileId: string): ThumbnailComponent => {
  const component = thumbnailRegistry[profileId];
  if (!component) {
    throw new Error(
      `Thumbnail component not found for profile "${profileId}". ` +
      `Register it in src/compositions/thumbnails/index.ts`
    );
  }
  return component;
};

export type {ThumbnailVideo, ThumbnailProps, ThumbnailComponent} from './types';
