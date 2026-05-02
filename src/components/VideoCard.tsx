import {formatPublishedAt} from '../utils/format';
import {VideoItem} from '../utils/types';
import {VideoThumbnail} from './VideoThumbnail';

type Props = {
  video: VideoItem;
  highlight?: boolean;
};

export const VideoCard = ({video, highlight = false}: Props) => {
  return (
    <article className={`videoCard ${highlight ? 'videoCardHighlight' : ''}`}>
      <VideoThumbnail src={video.thumbnailPublicPath} title={video.title} />
      <div className="videoCardBody">
        <div className="videoCardTitle">{video.title}</div>
        <div className="videoCardMeta">{video.channelName}</div>
        <div className="videoCardDate">{formatPublishedAt(video.publishedAt)}</div>
      </div>
    </article>
  );
};
