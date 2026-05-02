import {Img, staticFile} from 'remotion';

type Props = {
  src: string | null;
  title: string;
  className?: string;
};

export const VideoThumbnail = ({src, title, className}: Props) => {
  if (!src) {
    return (
      <div className={`thumbnail thumbnailFallback ${className ?? ''}`}>
        <span>No Thumbnail</span>
      </div>
    );
  }

  return <Img className={`thumbnail ${className ?? ''}`} src={staticFile(src)} alt={title} />;
};
