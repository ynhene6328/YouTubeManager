export const formatViews = (value: number) => {
  return `${new Intl.NumberFormat('en-US').format(value)} views`;
};

export const formatPublishedAt = (value: string) => {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    return value;
  }

  return new Intl.DateTimeFormat('ja-JP', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
    timeZone: 'Asia/Tokyo'
  }).format(date);
};

export const getRankingVideos = <T extends {viewCount: number}>(videos: T[]) => {
  return [...videos].sort((a, b) => a.viewCount - b.viewCount);
};
