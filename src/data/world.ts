/**
 * "World and play": the newer, gentler parts of the app. `WorldConfig` is the
 * exact JSON the app reads (see `WorldConfig.fromJson` in the Flutter app's
 * lib/data/models/world.dart). When the backend exists, the app fetches this
 * object and the admin saves it; nothing else needs to change.
 *
 * Only totals ever reach the admin. What someone writes in their jar, their
 * letters or a worry bubble stays on their phone.
 */

export type GameId = 'fireflies' | 'bubbles' | 'glide' | 'merge' | 'stones' | 'window' | 'sand' | 'petMori';
export type Season = 'auto' | 'none' | 'spring' | 'summer' | 'autumn' | 'winter';
export interface GameSwitch { id: GameId; on: boolean; plusOnly: boolean }
export interface MoriLetter { id: string; afterDays: number; title: string; body: string }

export interface WorldConfig {
  features: { lanterns: boolean; livingGarden: boolean; comfortJar: boolean; moriLetters: boolean; futureLetters: boolean; nightCorner: boolean; holdHand: boolean; play: boolean };
  garden: { timeOfDay: boolean; weather: boolean; season: Season; visitors: boolean; sounds: boolean };
  lanterns: { phrases: string[]; showCount: boolean };
  moriLetters: MoriLetter[];
  games: GameSwitch[];
  play: { breakMinutes: number };
  nightCorner: { fromHour: number; toHour: number };
}

/** A phrase someone asked to add to the lantern list. Lanterns only ever carry approved phrases. */
export interface PhraseIdea { id: string; text: string; at: number; status: 'new' | 'approved' | 'declined' }

/** Added-up counts from every phone, never one person's. Keys match the app's `World.count` keys. */
export type WorldTotals = Record<string, number>;

export const FEATURES: [keyof WorldConfig['features'], string, string][] = [
  ['lanterns', 'Lantern sky', 'Light a lantern with a kind phrase and see how many others did tonight'],
  ['livingGarden', 'Living garden', 'The garden follows the time of day, the weather and the seasons'],
  ['comfortJar', 'Comfort jar', 'Keep good moments, shake the jar on a hard day'],
  ['moriLetters', 'Letters from Mori', 'Mori leaves a letter in the mailbox after some days together'],
  ['futureLetters', 'Letter to future me', 'Write a letter that opens in a week, a month or a year'],
  ['nightCorner', 'Can\'t sleep corner', 'A dim corner on Home during the night hours'],
  ['holdHand', 'Hold my hand', 'A calm heartbeat on the phone to follow'],
  ['play', 'Play', 'Endless calm games in Calm and Home'],
];

export const GAMES: Record<GameId, { title: string; about: string; mood: string; counts: [string, string][] }> = {
  fireflies: { title: 'Firefly catch', about: 'Fill a lantern with light, then let it go', mood: 'hopeful', counts: [['fireflies', 'Fireflies caught'], ['lanterns_released', 'Lanterns let go']] },
  bubbles: { title: 'Worry bubbles', about: 'Put a worry in a bubble and pop it. The words are never saved.', mood: 'anxious', counts: [['bubbles', 'Bubbles popped']] },
  glide: { title: 'Ghost glide', about: 'Float through the night, collecting stars', mood: 'joyful', counts: [['stars', 'Stars collected']] },
  merge: { title: 'Seed merge', about: 'Join seeds until they bloom', mood: 'content', counts: [['blooms', 'Blooms'], ['golden_blooms', 'Golden blooms']] },
  stones: { title: 'Stone stacking', about: 'Balance smooth stones, one at a time', mood: 'calm', counts: [['stones', 'Stones stacked']] },
  window: { title: 'Rainy window', about: 'Wipe the glass and look outside', mood: 'sad', counts: [['wipes', 'Wipes']] },
  sand: { title: 'Zen sand', about: 'Draw slow lines in the sand', mood: 'numb', counts: [['rakes', 'Lines raked'], ['gardens', 'Gardens smoothed']] },
  petMori: { title: 'Play with Mori', about: 'Tickle, cuddle and feed Mori a star', mood: 'loved', counts: [['smiles', 'Smiles'], ['snacks', 'Stars fed']] },
};

export const SEASONS: [Season, string][] = [['auto', 'By the calendar'], ['none', 'No seasons'], ['spring', 'Spring'], ['summer', 'Summer'], ['autumn', 'Autumn'], ['winter', 'Winter']];

export const worldSeed = (): WorldConfig => ({
  features: { lanterns: true, livingGarden: true, comfortJar: true, moriLetters: true, futureLetters: true, nightCorner: true, holdHand: true, play: true },
  garden: { timeOfDay: true, weather: true, season: 'auto', visitors: true, sounds: true },
  lanterns: {
    showCount: true,
    phrases: [
      'I\'m still here too.', 'Rest is allowed tonight.', 'You made it through today.', 'Someone out here is rooting for you.',
      'It\'s okay to not be okay.', 'The sun is coming back.', 'You are not too much.', 'Breathe. You don\'t have to fix it all tonight.',
      'Small steps still count.', 'I hope tomorrow is softer.', 'Thank you for staying.', 'You are someone\'s reason to smile.',
    ],
  },
  moriLetters: [
    { id: 'first', afterDays: 1, title: 'You came', body: 'Hello. I wanted to say it properly: I\'m glad you\'re here. You don\'t have to do anything special in this garden. Just come as you are. I\'ll keep the lantern on.\n\nMori' },
    { id: 'third', afterDays: 3, title: 'About the hard days', body: 'Some flowers here grew on hard days. I think they\'re the bravest ones. You don\'t need a good day to belong here.\n\nMori' },
    { id: 'week', afterDays: 7, title: 'A little secret', body: 'When you\'re away, I water your garden and tell the fireflies about you. Nothing ever wilts here because you were gone. Come back whenever you like.\n\nMori' },
    { id: 'fortnight', afterDays: 14, title: 'Look how far', body: 'Two weeks of showing up, in your own way. Even on the days you only said "tired". That counts. You count.\n\nMori' },
    { id: 'month', afterDays: 30, title: 'Our garden', body: 'A whole month of flowers. I keep thinking how many small moments it took. Thank you for letting me be part of them.\n\nMori' },
  ],
  games: (Object.keys(GAMES) as GameId[]).map((id) => ({ id, on: true, plusOnly: false })),
  play: { breakMinutes: 20 },
  nightCorner: { fromHour: 22, toHour: 5 },
});

export const ideasSeed = (now: number): PhraseIdea[] => [
  { id: 'i1', text: 'You did your best today, and that is enough.', at: now - 3_600_000 * 5, status: 'new' },
  { id: 'i2', text: 'The night is long but it always ends.', at: now - 3_600_000 * 30, status: 'new' },
  { id: 'i3', text: 'Sending you a warm cup of tea.', at: now - 3_600_000 * 70, status: 'new' },
];

export const totalsSeed = (): WorldTotals => ({
  lanterns_lit: 48210, lanterns_caught: 131902, jar_notes: 22874, jarShakes: 40118, letters_read: 18233, future_letters: 6120,
  night_visits: 9312, hands: 15877,
  fireflies: 402331, lanterns_released: 39870, bubbles: 288410, stars: 512007, blooms: 190455, golden_blooms: 2210,
  stones: 120884, wipes: 77452, rakes: 98102, gardens: 12007, smiles: 230981, snacks: 41760,
  play_fireflies: 3_100_000, play_bubbles: 2_640_000, play_glide: 2_210_000, play_merge: 3_880_000,
  play_stones: 1_720_000, play_window: 2_050_000, play_sand: 1_330_000, play_petMori: 2_960_000,
});

/** Hours like 22 read as "10 pm". */
export const hour = (h: number) => (h === 0 ? 'midnight' : h === 12 ? 'noon' : h < 12 ? `${h} am` : `${h - 12} pm`);
