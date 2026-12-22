import type { PhraseIdea, WorldConfig, WorldTotals } from './world';

export type Actor =
  | { kind: 'mori' }
  | { kind: 'ghost'; mood: string; face?: string; size: number }
  | { kind: 'flower'; type: string; mood: string; size: number };

export interface Mood { id: string; name: string; description: string; validation: string; color: string; deep: string; prompt: string; flower: string; extra: boolean }

export type UserStatus = 'active' | 'suspended' | 'banned';
export interface User {
  id: string; name: string; email: string; avatar: string; status: UserStatus;
  planId: string; billing: 'month' | 'year'; subStatus: 'none' | 'active' | 'trial' | 'past_due' | 'cancelled';
  renews: number | null; platform: 'iOS' | 'Android'; version: string; country: string;
  signIn: 'Google' | 'Email' | 'Guest'; joined: number; lastSeen: number; sessions: number;
  warnings: { at: number; text: string }[]; notes: { at: number; text: string }[]; until?: number; reason?: string;
}

export interface Plan { id: string; name: string; tagline: string; month: number; year: number; trialDays: number; features: string[]; highlight: boolean; active: boolean }
export interface Payment { id: string; userId: string; planId: string; amount: number; at: number; status: 'paid' | 'refunded' | 'failed'; store: 'App Store' | 'Google Play' }
export interface Coupon { id: string; code: string; percent: number; used: number; limit: number; ends: number; active: boolean }

export interface Release { id: string; version: string; build: number; platform: 'iOS' | 'Android'; status: 'draft' | 'review' | 'rolling' | 'live' | 'paused'; rollout: number; notes: string; at: number }
export interface Review { id: string; name: string; stars: number; text: string; platform: 'iOS' | 'Android'; at: number; reply?: string }
export interface StoreItem { id: string; kind: 'App icon' | 'Music' | 'Sound'; name: string; description: string; access: 'free' | 'plus'; live: boolean; image?: string; audio?: string; color: string }
export interface Listing { name: string; subtitle: string; description: string; keywords: string; category: string; age: string }

export interface BookPage { text: string; scene: string; cast: Actor[]; audio?: string }
export interface Book {
  id: string; title: string; description: string; coverMood: string; cover: Actor; coverImage?: string;
  shelves: string[]; pages: BookPage[]; status: 'draft' | 'published'; access: 'free' | 'plus'; reads: number; updated: number;
}

export interface Reply { id: string; topic: string; words: string; text: string; live: boolean }
export interface Mori {
  live: boolean; model: string; temperature: number; maxWords: number; dailyLimit: number; style: string; greeting: string;
  prompt: string; crisisWords: string; crisisReply: string; memory: boolean; replies: Reply[];
}

export interface Notice { id: string; title: string; body: string; audience: string; channel: 'Push' | 'In-app' | 'Email'; link: string; status: 'draft' | 'scheduled' | 'sent'; at: number; reach: number; opened: number }
export interface Ticket { id: string; userId: string; subject: string; kind: 'Help' | 'Billing' | 'Bug' | 'Safety'; status: 'open' | 'waiting' | 'closed'; priority: 'normal' | 'high'; at: number; messages: { from: 'user' | 'team'; text: string; at: number }[] }
export interface Deletion { id: string; email: string; scope: 'Everything' | 'Reflections only' | 'Chats only'; reason: string; at: number; due: number; status: 'new' | 'working' | 'done' | 'rejected' }

export interface SitePage { id: string; slug: string; title: string; summary: string; html: string; draftHtml?: string; draftTitle?: string; draftSummary?: string; status: 'draft' | 'published'; updated: number; version: number; footer: boolean; core?: boolean; history: { version: number; at: number; html: string }[] }
export interface Faq { id: string; q: string; a: string }
export interface Site { banner: string; bannerOn: boolean; headline: string; sub: string; appStore: string; playStore: string; contact: string }
export interface Helpline { id: string; region: string; name: string; number: string; hours: string }

export type Role = 'Super admin' | 'Editor' | 'Support' | 'Analyst';
export interface Member { id: string; name: string; email: string; role: Role; avatar: string; status: 'active' | 'invited'; lastSeen: number }
export interface Entry { id: string; who: string; what: string; area: string; at: number }
export interface Flag { id: string; name: string; description: string; on: boolean }

export interface Db {
  users: User[]; plans: Plan[]; payments: Payment[]; coupons: Coupon[];
  releases: Release[]; reviews: Review[]; items: StoreItem[]; listing: Listing;
  books: Book[]; shelves: string[]; mori: Mori; notices: Notice[]; tickets: Ticket[]; deletions: Deletion[];
  pages: SitePage[]; faqs: Faq[]; site: Site; helplines: Helpline[]; waitlist: { email: string; at: number }[];
  team: Member[]; permissions: Record<Role, string[]>; audit: Entry[]; flags: Flag[];
  world: WorldConfig; phraseIdeas: PhraseIdea[]; worldTotals: WorldTotals;
  settings: { maintenance: boolean; maintenanceText: string; signUps: boolean; guests: boolean; minIos: string; minAndroid: string };
}
