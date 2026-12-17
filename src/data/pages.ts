import { DAY } from '../lib/format';
import type { SitePage } from './types';

/** First drafts in plain language. They need a lawyer's eye before release. */
const draft = (sections: [string, string][]) => sections.map(([h, b]) => `<h2>${h}</h2>${b}`).join('');

export const pages = (now: number): SitePage[] => {
  const page = (id: string, slug: string, title: string, summary: string, sections: [string, string][], core = true): SitePage => ({
    id, slug, title, summary, html: draft(sections), status: 'published', updated: now - 5 * DAY, version: 1, footer: true, core, history: [],
  });
  return [
    page('pg1', 'privacy', 'Privacy policy', 'What Blume keeps, what it never sees, and how to take it all back.', [
      ['The short version', '<p>What you write in Blume is yours. We don\'t sell it, we don\'t show you adverts, and nobody on our team can open your reflections.</p>'],
      ['What stays on your phone', '<p>In the current version, your reflections, moods, garden and chats with Mori are saved only on your device. If you remove the app, they go with it.</p>'],
      ['What we hold about an account', '<p>If you choose to make an account, we keep:</p><ul><li>your name and email address</li><li>how you signed in</li><li>your plan, and whether it\'s active</li><li>your app version and country, so we can fix problems</li></ul><p>You can use Blume as a guest and share none of this.</p>'],
      ['Payments', '<p>Apple or Google handle payments. We see that a plan was bought, never your card number.</p>'],
      ['Messages to our team', '<p>If you write to us for help, we keep the conversation so we can answer it.</p>'],
      ['Younger people', '<p>Blume is meant for people aged 13 and over. If you think a younger child has made an account, please tell us and we\'ll remove it.</p>'],
      ['Your choices', '<ul><li>Copy or delete everything from Settings in the app</li><li>Ask us for a copy of your account details</li><li>Ask us to delete your account on the <a href="/data-deletion">data deletion page</a></li></ul>'],
      ['When this changes', '<p>If we change something that matters, we\'ll tell you in the app before it happens.</p>'],
    ]),
    page('pg2', 'terms', 'Terms of use', 'The agreement between you and Blume, in ordinary words.', [
      ['A companion, not care', '<p>Blume offers comfort and space to reflect. It isn\'t medical advice, diagnosis or treatment, and it can\'t replace a professional.</p><p><strong>In an emergency, don\'t wait for an app. Call your local emergency number.</strong></p>'],
      ['About Mori', '<p>Mori is a character, not a person. Mori can be wrong and can miss things, including when someone is in danger. Please don\'t make big decisions based on what Mori says.</p>'],
      ['Your account', '<p>Keep your sign-in details to yourself, and use your own name or one you like. One account is for one person, unless you\'re on a family plan.</p>'],
      ['Plans and payments', '<p>Paid plans renew until you cancel. You can cancel any time in your App Store or Google Play settings, and you keep what you paid for until the period ends. Refunds follow the store\'s rules.</p>'],
      ['Being fair', '<p>Please don\'t copy, resell or try to break Blume, or use it to hurt anyone. We may pause or close an account that does.</p>'],
      ['What belongs to whom', '<p>Your words are yours. Blume\'s art, stories, music and characters are ours.</p>'],
      ['Reaching us', '<p>Questions are welcome. Our address is at the bottom of this page.</p>'],
    ]),
    page('pg3', 'data-deletion', 'Delete your data', 'Ask us to remove your account, your chats or everything. No questions you have to answer.', [
      ['From inside the app', '<p>Open <strong>Settings</strong>, then <strong>Delete everything</strong>. It happens straight away.</p>'],
      ['Without the app', '<p>Use the form on this page with the email you signed up with. We\'ll write to that address first, to make sure it\'s really you.</p>'],
      ['What gets removed', '<ul><li>Your name, email and sign-in</li><li>Anything from Blume that is stored with your account</li><li>Your messages to our team</li></ul>'],
      ['What we must keep', '<p>We may need to keep payment records for tax rules. They never include your reflections.</p>'],
      ['How long it takes', '<p>Up to 30 days. Once it\'s done, nobody can bring it back.</p>'],
    ]),
    page('pg4', 'usage', 'Using Blume well', 'What Blume is good for, what it isn\'t, and how to look after yourself here.', [
      ['Good days and bad days', '<p>Come when you need to. There are no streaks, and nothing wilts if you stay away.</p>'],
      ['There is no right way', '<p>One word is a reflection. So is a whole page. You don\'t have to finish, and you don\'t have to feel better afterwards.</p>'],
      ['When Blume isn\'t enough', '<p>If you feel unsafe, or the same heavy feeling stays for weeks, please talk to a person. The heart button on Home opens helplines near you.</p>'],
      ['For parents and carers', '<p>The storybooks are made for reading together. Mori can read aloud while you turn the pages.</p>'],
      ['Sharing a device', '<p>Blume doesn\'t have its own lock yet. If others use your phone, use the phone\'s lock.</p>'],
    ]),
    page('pg5', 'community', 'Community promise', 'How we treat people, and how we hope you\'ll treat each other.', [
      ['Kind first', '<p>When you write to us, a person reads it. We\'ll be kind, and we ask the same of you.</p>'],
      ['No feeling is wrong', '<p>You won\'t be judged here for what you feel.</p>'],
      ['If you\'re worried about someone', '<p>Tell someone near them, or call a helpline together. You don\'t have to carry it alone.</p>'],
    ], false),
  ];
};
