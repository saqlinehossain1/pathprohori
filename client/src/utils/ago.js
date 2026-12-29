/** "just now", "4 min ago", "2 h ago". Empty when there is no usable time. */
export const ago = (time, now = Date.now()) => {
  const at = new Date(time).getTime();
  if (!time || Number.isNaN(at)) return '';
  const minutes = Math.floor(Math.max(0, now - at) / 60000);
  if (minutes < 1) return 'just now';
  if (minutes < 60) return `${minutes} min ago`;
  const hours = Math.floor(minutes / 60);
  return hours < 24 ? `${hours} h ago` : `${Math.floor(hours / 24)} d ago`;
};
