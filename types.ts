
import React from 'react';

export interface User {
  id: string;
  name: string;
  handle: string;
  avatar: string;
  followers: number;
  following: number;
  bio: string;
  role: string;
  website?: string;
  location?: string;
  skills?: string[];
  isFollowing?: boolean;
  xp?: number;
  level?: number;
}

export interface Comment {
  id: string;
  userId: string;
  user: User;
  content: string;
  timestamp: string;
}

export interface Post {
  id: string;
  userId: string;
  user: User;
  content: string;
  type: 'meme' | 'text' | 'sticker' | 'work' | 'code';
  category?: 'problem' | 'doubt' | 'experience' | 'general';
  image?: string;
  codeLanguage?: string;
  likes: number;
  comments: number;
  commentsList?: Comment[];
  reposts: number;
  timestamp: string;
  reports?: number;
  reported?: boolean;
}

export interface ClanMember {
  id: string;
  name: string;
  avatar: string;
  role: 'leader' | 'elder' | 'member';
  status: 'online' | 'offline' | 'coding';
}

export interface ClanAnnouncement {
  id: string;
  title: string;
  content: string;
  author: string;
  timestamp: string;
}

export interface ClanChatMsg {
  id: string;
  userId: string;
  userName: string;
  avatar: string;
  message: string;
  timestamp: string;
}

export interface Clan {
  id: string;
  name: string;
  description: string;
  members: number;
  tag: string;
  image: string;
  banner: string;
  membersList: ClanMember[];
  announcements: ClanAnnouncement[];
  joined?: boolean;
}

export interface Theme {
  id: string;
  name: string;
  colors: {
    bgPrimary: string;
    bgSecondary: string;
    textPrimary: string;
    textSecondary: string;
    accent: string;
    border: string;
    glow: string;
    navBg: string;
  }
}

export interface ChatThread {
  id: string;
  user: User;
  lastMessage: string;
  timestamp: string;
  unread: number;
}

export interface DirectMessage {
  id: string;
  senderId: string;
  text?: string;
  stickerUrl?: string;
  type: 'text' | 'sticker';
  timestamp: Date;
}

export enum NavTab {
  FEED = 'feed',
  WORK = 'work',
  CLANS = 'clans',
  MESSAGES = 'messages',
  RELAX = 'relax',
  PLAY = 'play',
  PROFILE = 'profile',
  KTAI = 'ktai'
}

// Augment both global JSX and React.JSX to support React 18+ and older versions
declare global {
  namespace JSX {
    interface IntrinsicElements {
      mesh: any;
      group: any;
      sphereGeometry: any;
      meshStandardMaterial: any;
      pointLight: any;
      ambientLight: any;
      meshBasicMaterial: any;
      ringGeometry: any;
      boxGeometry: any;
      cylinderGeometry: any;
      circleGeometry: any;
      coneGeometry: any;
      torusGeometry: any;
      meshPhysicalMaterial: any;
      gridHelper: any;
      spotLight: any;
      planeGeometry: any;
      fog: any;
      color: any;
      primitive: any;
    }
  }
}

// For newer React versions/configurations using react-jsx
declare module 'react' {
  namespace JSX {
    interface IntrinsicElements {
      mesh: any;
      group: any;
      sphereGeometry: any;
      meshStandardMaterial: any;
      pointLight: any;
      ambientLight: any;
      meshBasicMaterial: any;
      ringGeometry: any;
      boxGeometry: any;
      cylinderGeometry: any;
      circleGeometry: any;
      coneGeometry: any;
      torusGeometry: any;
      meshPhysicalMaterial: any;
      gridHelper: any;
      spotLight: any;
      planeGeometry: any;
      fog: any;
      color: any;
      primitive: any;
    }
  }
}
