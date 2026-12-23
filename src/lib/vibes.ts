export const vibeOptions = [
  { key: 'kdrama', label: 'Finger Heart', icon: '🫰', subtitle: 'K-Drama' },
  { key: 'anime', label: 'Straw Hat', icon: '👒', subtitle: 'Anime' },
  { key: 'marvel', label: 'Web Shooter', icon: '🕸️', subtitle: 'Marvel' },
  { key: 'dc', label: 'Bat-Signal', icon: '🦇', subtitle: 'DC Comics' },
  { key: 'handheart', label: 'Hand Heart', icon: '🫶', subtitle: 'Love' },
  { key: 'redheart', label: 'Red Heart', icon: '❤️', subtitle: 'Classic' },
  { key: 'angry', label: 'Angry', icon: '😤', subtitle: 'Angry' },
];

export function isVibeKey(value: unknown): value is string {
  return vibeOptions.some((vibe) => vibe.key === value);
}
