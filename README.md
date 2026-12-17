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
