
import { Theme } from './types';

export const THEMES: Theme[] = [
  {
    id: 'void',
    name: 'Liquid Void',
    colors: {
      bgPrimary: '#050505',
      bgSecondary: '#121212',
      textPrimary: '#ffffff',
      textSecondary: '#a1a1aa',
      accent: '#38bdf8', // Sky Blue
      border: 'rgba(255, 255, 255, 0.08)',
      glow: 'rgba(56, 189, 248, 0.2)',
      navBg: 'rgba(20, 20, 20, 0.6)'
    }
  },
  {
    id: 'hacker',
    name: 'Cyber Mist',
    colors: {
      bgPrimary: '#02040a',
      bgSecondary: '#0d131f',
      textPrimary: '#e2e8f0',
      textSecondary: '#94a3b8',
      accent: '#22c55e', // Green
      border: 'rgba(34, 197, 94, 0.15)',
      glow: 'rgba(34, 197, 94, 0.2)',
      navBg: 'rgba(13, 19, 31, 0.7)'
    }
  },
  {
    id: 'sunset',
    name: 'Neon Sunset',
    colors: {
      bgPrimary: '#0f0514',
      bgSecondary: '#1e0b26',
      textPrimary: '#fdf4ff',
      textSecondary: '#d8b4fe',
      accent: '#f472b6', // Pink
      border: 'rgba(244, 114, 182, 0.15)',
      glow: 'rgba(244, 114, 182, 0.2)',
      navBg: 'rgba(30, 11, 38, 0.7)'
    }
  },
  {
    id: 'minimal',
    name: 'Pure White',
    colors: {
      bgPrimary: '#f0f2f5',
      bgSecondary: '#ffffff',
      textPrimary: '#111827',
      textSecondary: '#4b5563',
      accent: '#4f46e5',
      border: '#e5e7eb',
      glow: 'rgba(79, 70, 229, 0.1)',
      navBg: 'rgba(255, 255, 255, 0.8)'
    }
  }
];

export const STICKERS = [
  '🚀', '💻', '🐛', '🔥', '✨', '🧠', '🤖', '👾', '💯', '☕️', '🍕', '🌙'
];

export const MESSAGE_STICKERS = [
  { id: 's1', url: 'https://cdn-icons-png.flaticon.com/512/2011/2011601.png', label: 'Robot' },
  { id: 's2', url: 'https://cdn-icons-png.flaticon.com/512/919/919825.png', label: 'Node' },
  { id: 's3', url: 'https://cdn-icons-png.flaticon.com/512/919/919851.png', label: 'React' },
  { id: 's4', url: 'https://cdn-icons-png.flaticon.com/512/919/919832.png', label: 'TS' },
  { id: 's5', url: 'https://cdn-icons-png.flaticon.com/512/1005/1005141.png', label: 'Code' },
  { id: 's6', url: 'https://cdn-icons-png.flaticon.com/512/2111/2111615.png', label: 'Bug' },
  { id: 's7', url: 'https://cdn-icons-png.flaticon.com/512/1086/1086474.png', label: 'Rocket' },
  { id: 's8', url: 'https://cdn-icons-png.flaticon.com/512/2621/2621040.png', label: 'Cloud' },
];


export const PLANET_DATA = [
  {
    name: 'Mercury',
    color: '#A0522D',
    radius: 0.4,
    distance: 4,
    speed: 0.8,
    description: "The smallest planet in our solar system and closest to the Sun—is only slightly larger than Earth's Moon.",
    history: "Known to ancient astronomers. Named after the swift messenger of Roman gods due to its fast orbit.",
    temp: "430°C / -180°C"
  },
  {
    name: 'Venus',
    color: '#DEB887',
    radius: 0.9,
    distance: 7,
    speed: 0.6,
    description: "Spinning in the opposite direction to most planets, Venus is the hottest planet in our solar system.",
    history: "Named after the Roman goddess of love and beauty. It is the second-brightest natural object in the night sky.",
    temp: "462°C"
  },
  {
    name: 'Earth',
    color: '#4169E1',
    radius: 1,
    distance: 10,
    speed: 0.5,
    description: "Our home planet is the only place we know of so far that's inhabited by living things.",
    history: "The name originates from the 8th century Anglo-Saxon word 'erda', which means ground or soil.",
    temp: "14°C (Avg)"
  },
  {
    name: 'Mars',
    color: '#CD5C5C',
    radius: 0.5,
    distance: 13,
    speed: 0.4,
    description: "A dusty, cold, desert world with a very thin atmosphere. There is strong evidence Mars was once wetter and warmer.",
    history: "Named after the Roman god of war because of its reddish color. Known as the Red Planet.",
    temp: "-60°C"
  },
  {
    name: 'Jupiter',
    color: '#DAA520',
    radius: 2.2,
    distance: 19,
    speed: 0.2,
    description: "More than twice as massive as all the other planets combined. The Great Red Spot is a centuries-old storm.",
    history: "Named after the king of the Roman gods. Galileo discovered its four largest moons in 1610.",
    temp: "-145°C"
  },
  {
    name: 'Saturn',
    color: '#F4A460',
    radius: 1.8,
    distance: 25,
    speed: 0.15,
    description: "Adorned with a dazzling, complex system of icy rings, Saturn is unique in our solar system.",
    history: "Named after the Roman god of agriculture. Its rings were first observed by Galileo.",
    temp: "-178°C"
  }
];
