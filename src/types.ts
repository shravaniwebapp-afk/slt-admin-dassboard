export type TabId =
  | 'overview'
  | 'customers'
  | 'media'
  | 'inbox'
  | 'feedback'
  | 'agent'
  | 'setup';

export interface CustomerRow {
  uid: string;
  name: string;
  role: 'Master Tailor' | 'Customer';
  phone: string;
  email: string;
  address: string;
  lat?: number;
  lng?: number;
  isSharing?: boolean;
  locationUpdatedMs?: number;
  createdAtMs: number;
}

export interface PhotoRow {
  id: string;
  collectionName: 'userMedia' | 'garments';
  title: string;
  ownerLabel: string;
  category: string;
  mediaUrl: string;
  mediaType: 'image' | 'video';
  createdAtMs: number;
}

export interface ConvRow {
  id: string;
  title: string;
  type: 'direct' | 'broadcast';
  participantA: string;
  participantB: string;
  lastMessage: string;
  updatedAtMs: number;
}

export interface MsgRow {
  id: string;
  senderId: string;
  senderName: string;
  type: 'text' | 'image' | 'video' | 'audio' | 'location';
  text: string;
  mediaUrl?: string;
  lat?: number;
  lng?: number;
  createdAtMs: number;
}

export interface FeedbackRow {
  id: string;
  name: string;
  phone: string;
  message: string;
  rating: number;
  createdAtMs: number;
}

export interface AgentConfig {
  enabled: boolean;
  mode: 'auto' | 'hybrid' | 'manual';
  greeting: string;
  systemPrompt: string;
  autoDeleteDays: number;
}

export const DEFAULT_AGENT: AgentConfig = {
  enabled: true,
  mode: 'hybrid',
  greeting:
    'Namaste! Thank you for contacting Shravani Ladies Tailor. Share your blouse photo, neckline preference, or preferred visit date — Miss Gangamma will assist you personally.',
  systemPrompt:
    'You are the warm boutique assistant for Shravani Ladies Tailor (founder Miss Gangamma, #1894, 1st Main Road, 2nd Cross, KS Town, Bengaluru - 560060, phone +91 9972487341). Never quote or invent prices or rates for any garment, photo, or alteration; invite customers to share detailed photos or visit the shop for custom fitting details.',
  autoDeleteDays: 0,
};
