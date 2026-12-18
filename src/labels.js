/** Words for the settings and numbers the panel edits. */

/** Each range: its name and what its numbers are. */
const RANGES = {
  views: ['Views per day', 'per item'],
  reach_rate: ['Reach', '% of views'],
  follower_rate: ['From followers', '% of views'],
  like_rate: ['Likes', '% of views'],
  share_rate: ['Shares', '% of views'],
  save_rate: ['Saves', '% of views'],
  click_rate: ['Clicks', '% of impressions'],
  avg_seconds: ['Average time spent', 'seconds'],
  completion_rate: ['Got to the end', '% of views'],
  visitors: ['Visitors per day', 'whole website'],
  follows: ['Follows per day', ''],
  unfollows: ['Unfollows per day', ''],
  homepage_rate: ['Homepage visits', '% of visitors'],
  search_rate: ['Searches', '% of visitors'],
  social_tap_rate: ['Social link taps', '% of visitors'],
  whatsapp_tap_rate: ['WhatsApp taps', '% of visitors'],
};

export function rangeLabel(range, kind) {
  if (kind === 'ad' && range === 'views') return ['Impressions per day', 'per ad'];
  if (kind === 'article' && range === 'avg_seconds') return ['Average read time', 'seconds'];
  if (kind === 'article' && range === 'completion_rate') return ['Read to the end', '% of views'];
  return RANGES[range] || [range, ''];
}

/** Short column names for numbers typed in by day. */
const FIELDS = {
  views: 'Views',
  viewers: 'Reach',
  follower_views: 'Follower views',
  likes: 'Likes',
  shares: 'Shares',
  saves: 'Saves',
  clicks: 'Clicks',
  avg_seconds: 'Avg. seconds',
  completion_rate: 'To the end %',
  visitors: 'Visitors',
  follows: 'Follows',
  unfollows: 'Unfollows',
  homepage_visits: 'Homepage',
  searches: 'Searches',
  social_taps: 'Social taps',
  whatsapp_taps: 'WhatsApp',
};

export function fieldLabel(field, kind) {
  if (kind === 'ad' && field === 'views') return 'Impressions';
  return FIELDS[field] || field;
}

export const KIND_LABELS = { short: 'Short', long: 'Long video', article: 'Article', ad: 'Ad', audience: 'Audience' };

/** The search filter in Content. */
export const CONTENT_KINDS = [
  { value: '', label: 'Everything' },
  { value: 'short', label: 'Shorts' },
  { value: 'long', label: 'Long videos' },
  { value: 'article', label: 'Articles' },
  { value: 'ad', label: 'Ads' },
];

export const BOOST_TARGETS = [
  { value: 'all', label: 'Everything' },
  { value: 'videos', label: 'Videos' },
  { value: 'articles', label: 'Articles' },
  { value: 'ads', label: 'Ads' },
  { value: 'audience', label: 'Audience' },
];

export const VOLUME_GROUPS = [
  { value: 'videos', label: 'Videos', help: 'Views of every Short and long video' },
  { value: 'articles', label: 'Articles', help: 'Views of every article' },
  { value: 'ads', label: 'Ads', help: 'Impressions of every ad' },
  { value: 'audience', label: 'Audience', help: 'Visitors, follows and unfollows' },
];

/** The audience's splits: name and whose split it is. */
export const BREAKDOWNS = [
  { key: 'gender', label: 'Gender', of: 'followers' },
  { key: 'ages', label: 'Age ranges', of: 'followers' },
  { key: 'states', label: 'States', of: 'followers' },
  { key: 'cities', label: 'Cities', of: 'followers' },
  { key: 'devices', label: 'Devices', of: 'visitors' },
  { key: 'sources', label: 'Where visitors come from', of: 'visitors' },
];

const number = new Intl.NumberFormat('en-IN');
const day = new Intl.DateTimeFormat('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
const dateTime = new Intl.DateTimeFormat('en-IN', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' });

export const formatNumber = (value) => number.format(Math.round(Number(value) || 0));

/** "2026-12-14" → "14 Dec 2026". */
export function formatDay(value) {
  if (!value) return '';
  const [year, month, date] = value.split('-').map(Number);
  return day.format(new Date(year, month - 1, date));
}

/** "2026-12-14" → "Sun, 14 Dec". */
export function formatWeekday(value) {
  const [year, month, date] = value.split('-').map(Number);
  return new Date(year, month - 1, date).toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short' });
}

export const formatDateTime = (value) => (value ? dateTime.format(new Date(value)) : '');

/** Today as YYYY-MM-DD. */
export function todayIso() {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
}

/** Turns typed range boxes into numbers for the API. */
export function rangesToNumbers(ranges) {
  return Object.fromEntries(Object.entries(ranges).map(([key, value]) => [key, { min: Number(value.min), max: Number(value.max) }]));
}

/** True when every range has both ends and max is not below min. */
export function rangesAreValid(ranges) {
  return Object.values(ranges).every((value) => value.min !== '' && value.max !== '' && Number(value.max) >= Number(value.min));
}
