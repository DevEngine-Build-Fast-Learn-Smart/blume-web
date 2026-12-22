import { DAY } from '../lib/format';
import { ideasSeed, totalsSeed, worldSeed } from './world';
import books from './books.json';
import { pages } from './pages';
import type { Book, Db, Payment, User } from './types';

/** Made-up people and numbers, the same every time, so the console looks lived in. */
function random(seed: number) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const first = 'Rumi Ayesha Daniel Mei Tanvir Sofia Arjun Nadia Lucas Farah Noah Priya Omar Hana Elif Mateo Zara Imran Chloe Yusuf Anika Leon Sadia Ivy Rafi Maya Kofi Lina Tariq June Nabil Esme Ravi Amara Finn Samira Jonah Tisha Emil Noor'.split(' ');
const last = 'Rahman Costa Kim Ahmed Silva Okafor Das Novak Hassan Lee Moreau Chowdhury Park Haddad Singh Berg Akter Reyes Khan Tan'.split(' ');
const avatars = ['calm', 'content', 'good', 'loved', 'grateful', 'hopeful', 'proud', 'joyful'];
const countries = ['Bangladesh', 'Bangladesh', 'Bangladesh', 'United States', 'United States', 'India', 'United Kingdom', 'Canada', 'Australia', 'Germany'];
const pick = <T,>(r: () => number, list: T[]) => list[Math.floor(r() * list.length)];

export function seed(): Db {
  const r = random(7), now = Date.now();
  const users: User[] = Array.from({ length: 96 }, (_, i) => {
    const name = `${first[(i * 7) % first.length]} ${last[(i * 3 + Math.floor(i / 20)) % last.length]}`;
    const joined = now - Math.floor(Math.pow(r(), 1.5) * 320) * DAY - r() * DAY;
    const guest = r() < 0.16, paid = !guest && r() < 0.42, yearly = r() < 0.4;
    const roll = r(), sub = !paid ? 'none' : roll < 0.74 ? 'active' : roll < 0.86 ? 'trial' : roll < 0.93 ? 'past_due' : 'cancelled';
    const platform = r() < 0.58 ? 'Android' : 'iOS', status = i === 9 || i === 41 ? 'suspended' : i === 23 ? 'banned' : 'active';
    return {
      id: `u${1001 + i}`, name, email: guest ? '' : `${name.toLowerCase().replace(' ', '.')}@example.com`, avatar: pick(r, avatars), status,
      planId: paid ? 'plus' : 'free', billing: yearly ? 'year' : 'month', subStatus: sub,
      renews: paid ? now + Math.ceil(r() * (yearly ? 330 : 29)) * DAY : null,
      platform, version: r() < 0.7 ? '1.0.4' : '1.0.2', country: pick(r, countries), signIn: guest ? 'Guest' : r() < 0.6 ? 'Google' : 'Email',
      joined, lastSeen: Math.max(joined, now - Math.pow(r(), 3) * 40 * DAY), sessions: 3 + Math.floor(r() * 140),
      warnings: [], notes: i === 9 ? [{ at: now - 2 * DAY, text: 'Asked for a pause while they sort out a shared login.' }] : [],
      ...(status !== 'active' ? { reason: status === 'banned' ? 'Repeated payment fraud' : 'Account shared with several people' } : {}),
    } as User;
  });
  const payments: Payment[] = users.filter((u) => u.planId === 'plus' && u.subStatus !== 'trial').flatMap((u) => {
    const gap = u.billing === 'year' ? 365 : 30, many = Math.min(Math.floor((now - u.joined) / DAY / gap) + 1, 7);
    return Array.from({ length: many }, (_, k): Payment => ({
      id: `p${u.id.slice(1)}${k}`, userId: u.id, planId: 'plus', amount: u.billing === 'year' ? 39.99 : 4.99, at: u.joined + k * gap * DAY,
      status: k === many - 1 && u.subStatus === 'past_due' ? 'failed' : r() < 0.03 ? 'refunded' : 'paid', store: u.platform === 'iOS' ? 'App Store' : 'Google Play',
    }));
  }).sort((a, b) => b.at - a.at);
  const icon = (id: string, name: string, color: string, access: 'free' | 'plus' = 'free') =>
    ({ id: `icon_${id}`, kind: 'App icon' as const, name, description: `${name} ghost for the home screen`, access, live: true, image: `/art/moods/${id}.svg`, color });
  const sound = (id: string, name: string, color: string) =>
    ({ id: `bed_${id}`, kind: 'Sound' as const, name, description: 'Loops in the Calm sound mixer', access: 'free' as const, live: true, audio: `/audio/bed_${id}.m4a`, color });

  return {
    users, payments,
    plans: [
      { id: 'free', name: 'Blume Free', tagline: 'Everything you need on a hard day', month: 0, year: 0, trialDays: 0, features: ['Unlimited reflections and garden', 'Breathing and grounding', 'Talk to Mori every day', 'Three storybooks', 'Helplines, always free'], highlight: false, active: true },
      { id: 'plus', name: 'Blume Plus', tagline: 'A little more room to grow', month: 4.99, year: 39.99, trialDays: 7, features: ['Everything in Free', 'The full story library, read by Mori', 'All music and sound mixes', 'Every ghost icon from day one', 'Longer talks with Mori'], highlight: true, active: true },
      { id: 'family', name: 'Blume Family', tagline: 'One quiet place each, for up to five', month: 8.99, year: 69.99, trialDays: 7, features: ['Plus for up to five people', 'Separate, private gardens', 'Bedtime stories for children', 'One simple bill'], highlight: false, active: true },
    ],
    coupons: [
      { id: 'c1', code: 'GENTLE20', percent: 20, used: 48, limit: 200, ends: now + 24 * DAY, active: true },
      { id: 'c2', code: 'STUDENT50', percent: 50, used: 131, limit: 500, ends: now + 180 * DAY, active: true },
      { id: 'c3', code: 'NOVEMBER', percent: 30, used: 92, limit: 100, ends: now - 18 * DAY, active: false },
    ],
    releases: [
      { id: 'r1', version: '1.0.5', build: 5, platform: 'Android', status: 'draft', rollout: 0, notes: 'Leo\'s story now shows his everyday fight, with new music.', at: now },
      { id: 'r2', version: '1.0.4', build: 4, platform: 'Android', status: 'rolling', rollout: 40, notes: 'Storybooks, read aloud by Mori. New navigation.', at: now - 3 * DAY },
      { id: 'r3', version: '1.0.4', build: 4, platform: 'iOS', status: 'review', rollout: 0, notes: 'Storybooks, read aloud by Mori. New navigation.', at: now - 2 * DAY },
      { id: 'r4', version: '1.0.2', build: 2, platform: 'iOS', status: 'live', rollout: 100, notes: 'Background music and calmer breathing colours.', at: now - 21 * DAY },
      { id: 'r5', version: '1.0.2', build: 2, platform: 'Android', status: 'live', rollout: 100, notes: 'Background music and calmer breathing colours.', at: now - 23 * DAY },
    ],
    reviews: [
      { id: 'v1', name: 'Sample reviewer 1', stars: 5, text: 'The little ghosts made me open it on a day I did not want to open anything.', platform: 'iOS', at: now - 2 * DAY },
      { id: 'v2', name: 'Sample reviewer 2', stars: 4, text: 'Love the stories. Could Mori read a bit slower?', platform: 'Android', at: now - 5 * DAY },
      { id: 'v3', name: 'Sample reviewer 3', stars: 2, text: 'Music stops when my screen turns off.', platform: 'Android', at: now - 6 * DAY },
      { id: 'v4', name: 'Sample reviewer 4', stars: 5, text: 'Simple, quiet, kind.', platform: 'iOS', at: now - 12 * DAY, reply: 'Thank you for telling us. We are glad you are here.' },
    ],
    items: [
      icon('content', 'Content', '#A98AF6'), icon('calm', 'Calm', '#75BFAA'), icon('joyful', 'Joyful', '#EAA563'), icon('loved', 'Loved', '#E589B8'), icon('proud', 'Proud', '#BC8BE7', 'plus'), icon('hopeful', 'Hopeful', '#86BBDD', 'plus'),
      { id: 'm1', kind: 'Music', name: 'Moonlight', description: 'Soft felt piano', access: 'free', live: true, audio: '/audio/music_moonlight.m4a', color: '#A98AF6' },
      { id: 'm2', kind: 'Music', name: 'Lullaby', description: 'A slow music box', access: 'free', live: true, audio: '/audio/music_lullaby.m4a', color: '#E589B8' },
      { id: 'm3', kind: 'Music', name: 'Stillness', description: 'Deep, drifting bells', access: 'plus', live: true, audio: '/audio/music_stillness.m4a', color: '#75BFAA' },
      sound('rain', 'Rain', '#859FE5'), sound('ocean', 'Ocean', '#86BBDD'), sound('forest', 'Night forest', '#75BFAA'), sound('fire', 'Fireside', '#EAA563'), sound('wind', 'Wind', '#8996AD'), sound('birds', 'Birdsong', '#DDB171'), sound('dream', 'Dream pad', '#BC8BE7'),
    ],
    listing: { name: 'Blume: You Are Not Alone', subtitle: 'A gentle place for hard days', description: 'Blume is a quiet companion for the days you are not okay.\n\nSay how you feel with fifteen little ghosts. Write, breathe, listen to a story, or talk to Mori. Every reflection grows a flower in your garden.\n\nBlume offers comfort, not medical care. Helplines are always one tap away.', keywords: 'mood, journal, calm, breathing, anxiety, stories, sleep', category: 'Health & Fitness', age: '12+' },
    books: (books as Omit<Book, 'status' | 'access' | 'reads' | 'updated'>[]).map((b, i) => ({ ...b, status: 'published', access: 'free', reads: [1840, 1312, 967][i], updated: now - (4 + i * 3) * DAY })),
    shelves: ['courage', 'feelings', 'friendship', 'bedtime', 'kindness', 'nature'],
    mori: {
      live: true, model: 'Written replies (no AI model yet)', temperature: 0.6, maxWords: 70, dailyLimit: 60, style: 'Gentle', memory: false,
      greeting: 'Hi, I\'m Mori. You can tell me anything, or nothing at all.',
      prompt: 'You are Mori, a small lantern spirit who keeps people company. You listen first. You never diagnose, never give medical advice, and never pretend to be human. Use short, warm sentences. Ask at most one question. If someone may be in danger, stop and send them to a real person.',
      crisisWords: 'kill myself, end my life, suicide, want to die, hurt myself, self harm, can\'t go on, better off without me, আত্মহত্যা, মরে যেতে চাই',
      crisisReply: 'I\'m really glad you told me. What you\'re feeling matters, and you deserve more than I can give: a real person, right now. Please reach out to someone on the next screen, or to anyone you trust. If you might be in danger, call your local emergency number.',
      replies: [
        { id: 'y1', topic: 'Anxious', words: 'anxious, anxiety, panic, worried, nervous', text: 'That sounds like a lot of noise in one small head. Shall we take one slow breath together, before anything else?', live: true },
        { id: 'y2', topic: 'Lonely', words: 'lonely, alone, nobody, no one', text: 'I\'m glad you said it out loud. I\'m here, with my lantern on. Who is one person you could send a small hello to?', live: true },
        { id: 'y3', topic: 'Tired', words: 'tired, exhausted, sleep, burnt out', text: 'You\'ve been carrying things for a long time. You\'re allowed to put some down. What could wait until tomorrow?', live: true },
        { id: 'y4', topic: 'Happy', words: 'happy, good, proud, excited, great', text: 'Oh, I love this. Tell me the best bit, so we can keep a little of it.', live: true },
        { id: 'y5', topic: 'Who is Mori', words: 'who are you, are you real, human, robot, ai', text: 'I\'m Mori, a little lantern spirit who lives in this app. I\'m not a person or a therapist. For big things, someone you trust is always better than me.', live: true },
        { id: 'y0', topic: 'Anything else', words: '', text: 'I\'m listening. Take your time, there\'s no right way to say it.', live: true },
      ],
    },
    notices: [
      { id: 'n1', title: 'A small check-in', body: 'No need to be okay. How are you, really?', audience: 'Everyone', channel: 'Push', link: 'Reflect', status: 'sent', at: now - DAY, reach: 81, opened: 34 },
      { id: 'n2', title: 'Mori found a new story', body: 'The Seed Who Was Late is on your shelf tonight.', audience: 'Everyone', channel: 'In-app', link: 'Storybooks', status: 'sent', at: now - 6 * DAY, reach: 79, opened: 41 },
      { id: 'n3', title: 'One quiet minute', body: 'Breathe with us before the weekend starts.', audience: 'Plus members', channel: 'Push', link: 'Breathing', status: 'scheduled', at: now + 2 * DAY, reach: 0, opened: 0 },
    ],
    tickets: [
      { id: 't1', userId: users[4].id, subject: 'Paid for Plus but still see Free', kind: 'Billing', status: 'open', priority: 'high', at: now - 0.2 * DAY, messages: [{ from: 'user', text: 'I paid this morning and the stories are still locked. Can you check?', at: now - 0.2 * DAY }] },
      { id: 't2', userId: users[12].id, subject: 'Mori\'s answer worried me', kind: 'Safety', status: 'open', priority: 'high', at: now - 0.6 * DAY, messages: [{ from: 'user', text: 'I said I was very low and Mori asked about my day. I would have liked the helpline sooner.', at: now - 0.6 * DAY }] },
      { id: 't3', userId: users[18].id, subject: 'Rain sound stops', kind: 'Bug', status: 'waiting', priority: 'normal', at: now - 2 * DAY, messages: [{ from: 'user', text: 'When my phone locks, the rain stops after a few minutes.', at: now - 2 * DAY }, { from: 'team', text: 'Thank you, we can see it too. A fix is on the way. Which phone do you use?', at: now - 1.8 * DAY }] },
      { id: 't4', userId: users[30].id, subject: 'How do I change my name?', kind: 'Help', status: 'closed', priority: 'normal', at: now - 5 * DAY, messages: [{ from: 'user', text: 'I typed my name wrong when I joined.', at: now - 5 * DAY }, { from: 'team', text: 'Open Settings and tap your name at the top. It changes everywhere.', at: now - 4.9 * DAY }] },
    ],
    deletions: [
      { id: 'd1', email: users[7].email || 'nadia@example.com', scope: 'Everything', reason: 'Not using it any more', at: now - 3 * DAY, due: now + 27 * DAY, status: 'new' },
      { id: 'd2', email: users[25].email || 'ivy@example.com', scope: 'Chats only', reason: '', at: now - 9 * DAY, due: now + 21 * DAY, status: 'working' },
      { id: 'd3', email: 'old.account@example.com', scope: 'Everything', reason: 'Changed phone', at: now - 34 * DAY, due: now - 4 * DAY, status: 'done' },
    ],
    pages: pages(now),
    faqs: [
      { id: 'f1', q: 'Is Blume therapy?', a: 'No. Blume offers comfort and a place to put your thoughts. It can\'t diagnose or treat anything, and it doesn\'t replace a professional. If things feel too heavy, the app can show you a helpline in two taps.' },
      { id: 'f2', q: 'Who is Mori?', a: 'Mori is a little lantern spirit who keeps you company. Mori isn\'t a person. Mori can miss things, so for anything big, a person you trust is always better.' },
      { id: 'f3', q: 'Do I need an account?', a: 'No. You can come in as a guest with just a name. Add an account later if you\'d like one.' },
      { id: 'f4', q: 'What if I miss a day?', a: 'Nothing happens. There are no streaks to break, and no flower ever wilts.' },
      { id: 'f5', q: 'Can I delete everything?', a: 'Yes, from Settings in the app, or with the form on our data deletion page. Once it\'s gone, nobody can bring it back.' },
    ],
    site: { banner: 'Blume is getting ready for its first release. Leave your email and we\'ll tell you when.', bannerOn: true, headline: 'You don\'t have to pretend you\'re okay.', sub: 'Blume is a gentle place for the days that are hard, and the ones that aren\'t. Pick how you feel. We\'ll start there.', appStore: '', playStore: '', contact: 'hello@blume.example' },
    helplines: [
      { id: 'h1', region: 'United States', name: '988 Suicide & Crisis Lifeline', number: '988', hours: 'Free, 24 hours, call or text' },
      { id: 'h2', region: 'UK & Ireland', name: 'Samaritans', number: '116 123', hours: 'Free, 24 hours' },
      { id: 'h3', region: 'Bangladesh', name: 'Kaan Pete Roi', number: '09612-119911', hours: 'Every day, 3 PM to 3 AM' },
    ],
    waitlist: [],
    team: [
      { id: 'a1', name: 'You', email: 'admin@blume.example', role: 'Super admin', avatar: 'content', status: 'active', lastSeen: now },
      { id: 'a2', name: 'Sample editor', email: 'editor@blume.example', role: 'Editor', avatar: 'hopeful', status: 'active', lastSeen: now - 0.1 * DAY },
      { id: 'a3', name: 'Sample support', email: 'support@blume.example', role: 'Support', avatar: 'calm', status: 'active', lastSeen: now - 0.4 * DAY },
    ],
    permissions: {
      'Super admin': ['Users', 'Subscriptions', 'App store', 'Mori AI', 'Storybooks', 'Notifications', 'Support', 'Pages', 'Team'],
      Editor: ['App store', 'Storybooks', 'Notifications', 'Pages'], Support: ['Users', 'Notifications', 'Support'], Analyst: [],
    },
    audit: [
      { id: 'e1', who: 'Sample editor', what: 'Published “The Seed Who Was Late”', area: 'Storybooks', at: now - 4 * DAY },
      { id: 'e2', who: 'Sample support', what: 'Suspended an account shared by several people', area: 'Users', at: now - 2 * DAY },
      { id: 'e3', who: 'Sample editor', what: 'Sent “A small check-in” to everyone', area: 'Notifications', at: now - DAY },
    ].reverse(),
    flags: [
      { id: 'leo', name: 'Leo\'s story on first open', description: 'Plays once, before Home', on: true },
      { id: 'stories', name: 'Mori reads storybooks', description: 'The narration button in the reader', on: true },
      { id: 'chat', name: 'Chat with Mori', description: 'The middle tab in the app', on: true },
      { id: 'plus', name: 'Sell subscriptions', description: 'Shows plans inside the app', on: false },
    ],
    world: worldSeed(), phraseIdeas: ideasSeed(now), worldTotals: totalsSeed(),
    settings: { maintenance: false, maintenanceText: 'Blume is resting for a moment. Your garden is safe. Please come back soon.', signUps: true, guests: true, minIos: '1.0.0', minAndroid: '1.0.0' },
  };
}
