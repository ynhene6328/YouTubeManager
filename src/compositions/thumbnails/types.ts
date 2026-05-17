import {ComponentType} from 'react';

export type ThumbnailVideo = {
  id: string;
  title: string;
  viewCount: number;
};

export type ThumbnailProps = {
  videos: ThumbnailVideo[];
  targetPeriod?: {
    start: string;
    end: string;
    label: string;
    folderName: string;
  };
  generatedAt: string;
};

export type ThumbnailComponent = ComponentType<ThumbnailProps>;
