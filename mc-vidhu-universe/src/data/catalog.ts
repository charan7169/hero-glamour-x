export type ReleaseType = 'Single' | 'EP' | 'Collaboration' | 'Teaser';

export interface CreditEntry {
  role: string;
  name: string;
  verified: boolean;
}

export interface StreamingLink {
  platform: 'YouTube' | 'Apple Music' | 'Spotify' | 'YouTube Music';
  url: string;
  status: 'verified' | 'artist-profile' | 'pending-client';
}

export interface ReleaseItem {
  id: string;
  index: string;
  title: string;
  subtitle: string;
  type: ReleaseType;
  year: string;
  releaseDate: string;
  releaseDateNote: string;
  featured: boolean;
  label: string;
  accentColor: string;
  artworkUrl: string | null;
  artworkKind: 'official-youtube-thumb' | 'concept-cover-art' | 'stylized-placeholder';
  artworkNote: string;
  youtubeId: string | null;
  youtubeUrl: string | null;
  durationSec?: number;
  highlightStartSec: number;
  highlightLabel: string;
  isPerformance: boolean;
  roleLabel: string;
  collaborators: string[];
  credits: CreditEntry[];
  streaming: StreamingLink[];
  notes: string;
  tracklist?: string[];
}

export interface TimelineChapter {
  id: string;
  era: string;
  year: string;
  title: string;
  body: string;
  quote?: string;
  verifiedSource: string;
}

export interface CollaboratorNode {
  id: string;
  name: string;
  role: string;
  releases: string[];
  verified: boolean;
}

export const ARTIST_IDENTITY = {
  stageName: 'MC VIDHU',
  monogram: 'MV',
  tagline: 'THE ARTIST × THE UNIVERSE × THE MOVEMENT',
  mantra: 'MC VIDHU IS MC VIDHU.',
  genre: 'Independent Kannada Hip-Hop',
  language: 'English Website / Kannada & English Music',
  domainPreference: 'mcvidhu.com',
  label: 'VA Records / VA Studios',
  coreStrengths: [
    'Pen Game',
    'Lyricism',
    'Wordplay',
    'Experimentation',
    'Versatility',
  ],
  quote: "I'm my first audience. What I feel is what I feel.",
  vision:
    'Performing at a major show with parents seated in the front row, hearing people tell them their son is a GOAT.',
  influenceNote:
    'No artist influenced the writing or pen game. Billie Eilish inspired the move from consuming music to creating it.',
  socials: [
    {
      label: 'YouTube',
      handle: '@mcvidhu',
      url: 'https://www.youtube.com/@mcvidhu',
      status: 'verified' as const,
    },
    {
      label: 'Instagram',
      handle: '@mcvidhu.music',
      url: 'https://www.instagram.com/mcvidhu.music',
      status: 'verified' as const,
    },
    {
      label: 'Apple Music',
      handle: 'MC Vidhu',
      url: 'https://music.apple.com/us/artist/mc-vidhu/1825590927',
      status: 'verified' as const,
    },
    {
      label: 'WhatsApp',
      handle: 'Fan Updates Channel',
      url: '#whatsapp-placeholder',
      status: 'pending-client' as const,
    },
  ],
  contactEmail: 'management@mcvidhu.com', // Placeholder pending artist confirmation
};

/**
 * Easy-to-swap featured release catalog.
 * To change the homepage takeover when a new single drops, simply set `featured: true`
 * on the new release and `featured: false` on the previous one.
 */
export const RELEASES: ReleaseItem[] = [
  {
    id: 'supreme',
    index: '01',
    title: 'SUPREME',
    subtitle: 'Official Music Video · Kannada Rap',
    type: 'Single',
    year: '2026',
    releaseDate: '2026',
    releaseDateNote: 'Client brief cites SUPREME as the 2026 YouTube debut into the Kannada hip-hop scene; exact day/month pending artist confirmation.',
    featured: true,
    label: 'VA Records',
    accentColor: '#D90429',
    artworkUrl: '/assets/releases/supreme/supreme-youtube-thumb.jpg',
    artworkKind: 'official-youtube-thumb',
    artworkNote: 'Official YouTube maxres thumbnail (1280×720) — high-res square cover master awaiting client delivery.',
    youtubeId: 'mm3ygIA1zTU',
    youtubeUrl: 'https://www.youtube.com/watch?v=mm3ygIA1zTU',
    durationSec: 144,
    highlightStartSec: 20,
    highlightLabel: 'HIGHLIGHT CUE · 0:20 (DEMO)',
    isPerformance: true,
    roleLabel: 'Lead Artist / Performer',
    collaborators: ['VA Records'],
    credits: [
      { role: 'Artist & Writer', name: 'MC VIDHU', verified: true },
      { role: 'Label / Release', name: 'VA Records', verified: true },
      { role: 'Format', name: 'Official Music Video', verified: true },
      { role: 'Full Credits', name: 'To be confirmed by artist', verified: false },
    ],
    streaming: [
      { platform: 'YouTube', url: 'https://www.youtube.com/watch?v=mm3ygIA1zTU', status: 'verified' },
      { platform: 'Apple Music', url: 'https://music.apple.com/us/artist/mc-vidhu/1825590927', status: 'artist-profile' },
      { platform: 'Spotify', url: 'https://open.spotify.com/search/MC%20VIDHU%20SUPREME', status: 'pending-client' },
    ],
    notes: 'Featured debut release highlighted in the official MC VIDHU Website Demo Brief.',
  },
  {
    id: 'soup',
    index: '02',
    title: 'SOUP',
    subtitle: 'Prod. Yxung Miller · Kalpavrix',
    type: 'Single',
    year: '2025–2026',
    releaseDate: 'Pending exact date',
    releaseDateNote: 'Official music video published on @mcvidhu YouTube channel. Exact release date awaiting client verification.',
    featured: false,
    label: 'VA Records',
    accentColor: '#E6A817',
    artworkUrl: '/assets/releases/soup/soup-youtube-thumb.jpg',
    artworkKind: 'official-youtube-thumb',
    artworkNote: 'Official YouTube maxres thumbnail (1280×720) — authentic frame featuring MC VIDHU.',
    youtubeId: '-vGcMlxfoPM',
    youtubeUrl: 'https://www.youtube.com/watch?v=-vGcMlxfoPM',
    durationSec: 209,
    highlightStartSec: 42,
    highlightLabel: 'HIGHLIGHT CUE · 0:42 (DEMO)',
    isPerformance: true,
    roleLabel: 'Lead Artist / Performer',
    collaborators: ['Yxung Miller', 'Kalpavrix', 'VA Records'],
    credits: [
      { role: 'Artist', name: 'MC VIDHU', verified: true },
      { role: 'Production', name: 'Yxung Miller', verified: true },
      { role: 'Visuals / Film', name: 'Kalpavrix', verified: true },
      { role: 'Label', name: 'VA Records', verified: true },
    ],
    streaming: [
      { platform: 'YouTube', url: 'https://www.youtube.com/watch?v=-vGcMlxfoPM', status: 'verified' },
      { platform: 'Apple Music', url: 'https://music.apple.com/us/artist/mc-vidhu/1825590927', status: 'artist-profile' },
    ],
    notes: 'Official music video verified on MC VIDHU’s YouTube channel via oEmbed.',
  },
  {
    id: 'yellinda-bande',
    index: '03',
    title: 'YELLINDA BANDE',
    subtitle: 'MC VIDHU × SATTVA · Official Music Video',
    type: 'Collaboration',
    year: '2025–2026',
    releaseDate: 'Pending exact date',
    releaseDateNote: 'Official music video published on @mcvidhu YouTube channel. Exact release date awaiting client verification.',
    featured: false,
    label: 'VA Records',
    accentColor: '#D4D4D8',
    artworkUrl: '/assets/releases/yellinda-bande/yellinda-bande-youtube-thumb.jpg',
    artworkKind: 'official-youtube-thumb',
    artworkNote: 'Official YouTube maxres thumbnail (1280×720) — monochrome visual with Kannada title typography.',
    youtubeId: 'FZu8U7YO2to',
    youtubeUrl: 'https://www.youtube.com/watch?v=FZu8U7YO2to',
    durationSec: 310,
    highlightStartSec: 58,
    highlightLabel: 'HIGHLIGHT CUE · 0:58 (DEMO)',
    isPerformance: true,
    roleLabel: 'Lead Artist / Co-Producer',
    collaborators: ['Sattva', 'Yxung Miller', 'Kalpavrix', 'VA Records'],
    credits: [
      { role: 'Artists', name: 'MC VIDHU × Sattva', verified: true },
      { role: 'Production', name: 'MC VIDHU & Yxung Miller', verified: true },
      { role: 'Visuals / Film', name: 'Kalpavrix', verified: true },
      { role: 'Label', name: 'VA Records', verified: true },
    ],
    streaming: [
      { platform: 'YouTube', url: 'https://www.youtube.com/watch?v=FZu8U7YO2to', status: 'verified' },
      { platform: 'Apple Music', url: 'https://music.apple.com/us/artist/mc-vidhu/1825590927', status: 'artist-profile' },
    ],
    notes: 'Collaborative release verified on MC VIDHU’s official YouTube channel.',
  },
  {
    id: 'jalapeno',
    index: '04',
    title: 'JALAPEÑO',
    subtitle: 'ft. Namitha Shetty · Kannada Rap',
    type: 'Single',
    year: '2025',
    releaseDate: 'Pending exact date',
    releaseDateNote: 'Discovered on YouTube & Apple Music. Direct video ID & artwork master awaiting client confirmation.',
    featured: false,
    label: 'VA Records',
    accentColor: '#9333EA',
    artworkUrl: '/assets/releases/jalapeno/jalapeno-youtube-thumb.jpg',
    artworkKind: 'official-youtube-thumb',
    artworkNote: 'Official YouTube maxres thumbnail (1280×720) — authentic frame from @mcvidhu release.',
    youtubeId: 'oWyrA6hYmKI',
    youtubeUrl: 'https://www.youtube.com/watch?v=oWyrA6hYmKI',
    durationSec: 173,
    highlightStartSec: 34,
    highlightLabel: 'HIGHLIGHT CUE · 0:34 (DEMO)',
    isPerformance: true,
    roleLabel: 'Lead Artist',
    collaborators: ['Namitha Shetty', 'VA Records'],
    credits: [
      { role: 'Artist', name: 'MC VIDHU', verified: true },
      { role: 'Featured Artist', name: 'Namitha Shetty', verified: true },
      { role: 'Label', name: 'VA Records', verified: true },
    ],
    streaming: [
      { platform: 'Apple Music', url: 'https://music.apple.com/us/artist/mc-vidhu/1825590927', status: 'artist-profile' },
      { platform: 'YouTube', url: 'https://www.youtube.com/results?search_query=JALAPENO+MC+VIDHU+NAMITHA+SHETTY', status: 'pending-client' },
    ],
    notes: 'Included as verified release entry; official video embed and square cover master pending client upload.',
  },
  {
    id: 'samachara',
    index: '05',
    title: 'SAMACHARA',
    subtitle: 'MC VIDHU & RHYZER · EP Project',
    type: 'EP',
    year: '2025',
    releaseDate: 'June 23, 2025',
    releaseDateNote: 'Date surfaced via public Apple Music / Shazam listings — pending artist confirmation.',
    featured: false,
    label: 'Independent',
    accentColor: '#D90429',
    artworkUrl: '/assets/releases/samachara/samachara-square.jpg',
    artworkKind: 'official-youtube-thumb',
    artworkNote: 'Official SAMACHARA EP cover art from MC VIDHU - Topic (trimmed to 1:1 square). Plays BENKI SHI.',
    youtubeId: 'gZsYha9pJqc',
    youtubeUrl: 'https://www.youtube.com/watch?v=gZsYha9pJqc',
    durationSec: 167,
    highlightStartSec: 26,
    highlightLabel: 'HIGHLIGHT CUE · 0:26 (BENKI SHI)',
    isPerformance: true,
    roleLabel: 'Lead Artist / Co-Creator',
    collaborators: ['Rhyzer'],
    credits: [
      { role: 'Artists', name: 'MC VIDHU & Rhyzer', verified: true },
      { role: 'Format', name: 'Collaborative EP / Release', verified: true },
    ],
    tracklist: ['SYKK', 'Yaakinge', 'BENKI SHI'],
    streaming: [
      { platform: 'Apple Music', url: 'https://music.apple.com/us/artist/mc-vidhu/1825590927', status: 'artist-profile' },
      { platform: 'YouTube', url: 'https://www.youtube.com/results?search_query=SAMACHARA+MC+VIDHU+RHYZER', status: 'pending-client' },
    ],
    notes: 'Tracklist surfaced via public music catalogue listings; awaiting official artist verification.',
  },
  {
    id: 'stoned-asf',
    index: '06',
    title: 'STONED ASF',
    subtitle: 'Prod. RHYZER · Official Single (Full Audio)',
    type: 'Single',
    year: '2025',
    releaseDate: 'Pending exact date',
    releaseDateNote: 'Full official audio track from MC VIDHU - Topic (replaces 15s teaser for uninterrupted playback).',
    featured: false,
    label: 'Independent',
    accentColor: '#C2410C',
    artworkUrl: '/assets/releases/stoned-asf/stoned-asf-square.jpg',
    artworkKind: 'official-youtube-thumb',
    artworkNote: 'Official STONED ASF cover art from MC VIDHU - Topic (trimmed to 1:1 square).',
    youtubeId: 'U6Oc0RkSxXo',
    youtubeUrl: 'https://www.youtube.com/watch?v=U6Oc0RkSxXo',
    highlightStartSec: 30,
    highlightLabel: 'HIGHLIGHT CUE · 0:30 (FULL TRACK)',
    isPerformance: true,
    roleLabel: 'Lead Artist',
    collaborators: ['Rhyzer'],
    credits: [
      { role: 'Artist', name: 'MC VIDHU', verified: true },
      { role: 'Production', name: 'Rhyzer', verified: true },
    ],
    streaming: [
      { platform: 'Apple Music', url: 'https://music.apple.com/us/artist/mc-vidhu/1825590927', status: 'artist-profile' },
      { platform: 'YouTube', url: 'https://www.youtube.com/results?search_query=MC+VIDHU+STONED+AF+RHYZER', status: 'pending-client' },
    ],
    notes: 'Confirmed single/teaser entry awaiting official embed ID and final artwork approval.',
  },
];

/**
 * Strictly verified story milestones from MC_VIDHU_Website_Demo_Brief.pdf (Page 6).
 * Zero invented facts, awards, dates, or streaming metrics.
 */
export const TIMELINE_CHAPTERS: TimelineChapter[] = [
  {
    id: 'era-2017',
    era: 'CHAPTER 01',
    year: '2017',
    title: 'FIRST BARS ON PAPER',
    body: 'Started writing in 2017, initially inspired by international music. No artist influenced the pen game—the voice developed independently from day one.',
    verifiedSource: 'Client Brief PDF · Page 6',
  },
  {
    id: 'era-2019',
    era: 'CHAPTER 02',
    year: '2019—2020',
    title: 'BEDROOM TRANSMISSIONS',
    body: 'Began recording at home with basic equipment. Learning the craft behind closed doors—writing, recording, and shaping an unfiltered underground sound.',
    verifiedSource: 'Client Brief PDF · Page 6',
  },
  {
    id: 'era-reels',
    era: 'CHAPTER 03',
    year: 'PRE-DEBUT',
    title: 'SIGNAL IN THE STATIC',
    body: 'Shared rap performances through Reels before the official debut, pushing past self-doubt and the feeling that few people were truly listening to the writing.',
    quote: "I'm my first audience. What I feel is what I feel.",
    verifiedSource: 'Client Brief PDF · Page 6',
  },
  {
    id: 'era-2026',
    era: 'CHAPTER 04',
    year: '2026',
    title: 'SUPREME DEBUT',
    body: 'Released SUPREME on YouTube as the debut into the Kannada hip-hop scene—marking the decision to create without waiting for validation.',
    verifiedSource: 'Client Brief PDF · Page 6',
  },
  {
    id: 'era-next',
    era: 'CHAPTER 05',
    year: 'HORIZON',
    title: 'FRONT ROW VISION',
    body: 'Taking Kannada hip-hop to a wider platform and inspiring independent artists to move forward. The personal benchmark remains clear.',
    quote: 'Performing at a major show with parents seated in the front row, hearing people tell them their son is a GOAT.',
    verifiedSource: 'Client Brief PDF · Page 6',
  },
];

export const COLLABORATORS: CollaboratorNode[] = [
  { id: 'va-records', name: 'VA RECORDS', role: 'Label / Studio Home', releases: ['SUPREME', 'SOUP', 'YELLINDA BANDE', 'JALAPEÑO'], verified: true },
  { id: 'kalpavrix', name: 'KALPAVRIX', role: 'Music Video Direction / Film', releases: ['SOUP', 'YELLINDA BANDE'], verified: true },
  { id: 'yxung-miller', name: 'YXUNG MILLER', role: 'Music Producer', releases: ['SOUP', 'YELLINDA BANDE'], verified: true },
  { id: 'sattva', name: 'SATTVA', role: 'Featured Artist / Collaborator', releases: ['YELLINDA BANDE'], verified: true },
  { id: 'rhyzer', name: 'RHYZER', role: 'Producer / Collaborator', releases: ['SAMACHARA', 'STONED AF'], verified: true },
  { id: 'namitha-shetty', name: 'NAMITHA SHETTY', role: 'Featured Artist', releases: ['JALAPEÑO'], verified: true },
];

export const getFeaturedRelease = (): ReleaseItem => {
  return RELEASES.find((r) => r.featured) ?? RELEASES[0];
};

export const formatTimestamp = (sec: number): string => {
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return `${m}:${String(s).padStart(2, '0')}`;
};
