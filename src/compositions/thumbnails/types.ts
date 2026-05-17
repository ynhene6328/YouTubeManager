import {ComponentType} from 'react';

export type ThumbnailVideo = {
  id: string;
  title: string;
  viewCount: number;
};

export type ThumbnailProps = {
  videos: ThumbnailVideo[];
};

export type ThumbnailComponent = ComponentType<ThumbnailProps>;
