# Blume website and admin

The public website and the super admin for Blume. This is the UI phase: there is no server yet.

## Run it

```bash
npm install
npm run dev
```

- Website: http://localhost:5173
- Admin: http://localhost:5173/admin (any email and password works, or press "Look around with demo data")

## Deploy

Every push to `main` builds the website and puts it on GitHub Pages (`.github/workflows/deploy.yml`). Pages must be on in the repository settings, with "GitHub Actions" as the source.

## Where things are

| Folder | What it holds |
| --- | --- |
| `src/site` | Landing page, Leo's film, storybook reader, public policy pages |
| `src/admin` | Admin shell and shared parts (`ui.tsx`), one file per section in `pages` |
| `src/store.ts` | All data and every change. This is the file to replace with real API calls |
| `src/data` | Data types, made-up starting data, first drafts of the policy pages |
| `src/lib/files.ts` | Uploaded pictures and sounds |
| `public` | Copies of Blume's art, fonts and sounds |

## World and play (shared with the app)

`/admin/world` controls the lantern sky, living garden, comfort jar, letters, night corner, hold my hand and the 8 games.

- **What the app reads:** the `world` object in `src/data/world.ts`. It is the exact JSON the Flutter app reads in `lib/data/models/world.dart` (`WorldConfig.fromJson`). You can see and copy it under **World and play → For the app**.
- **Connecting a backend:**
  - Serve that object, for example at `GET /v1/world`.
  - Swap `DemoConfigRepository` in the app for one that fetches it.
  - Swap `DemoLanternRepository` for the real lantern count.
- **Totals only:** the app sends added-up counts (the `World.count` keys) and nothing anyone wrote. Jar notes, letters to the future and worry bubbles stay on the phone.

## What is pretend

- Sign-in protects nothing. Real access rules must be checked on a server.
- People, payments, reviews and numbers are made up.
- Data is saved in this browser only (localStorage, and IndexedDB for uploads). Settings has a reset button.
- Notifications, emails, refunds and store releases are recorded but never sent.
- Mori's answers are word matches. No AI model is connected.

## Before release

- Have a lawyer read the privacy policy and terms.
- Have a mental health professional review Mori's safety words and reply.
- Check every helpline number.
- Replace `hello@blume.example` and the sample prices.
- Keep reflections, moods and chats out of the admin when the server is built.
