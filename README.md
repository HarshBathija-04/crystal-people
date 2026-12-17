# Crystal People (Lite)

Live demo: https://crystal-people-one.vercel.app

Monthly performance check-ins for a team of 20. Built with Next.js, Supabase and Groq.

- **Manager:** scores an employee from 1 to 5 on output quality, attendance and teamwork, writes a comment, and submits. Before submitting, the manager can ask AI to check the draft.
- **Employee:** sees every review in a timeline and can ask questions about them.

The AI never writes a review and never suggests a score. The [short note](docs/short-note.md) gives the reason, and the [technical document](docs/technical-document.pdf) explains the design on one page.

## Run it locally

You need Node 24 or later, Docker, and a free [Groq key](https://console.groq.com/keys).

```
npm install
npx supabase start
npx supabase status -o env
```

Copy `.env.example` to `.env.local`. Fill in `API_URL`, `SECRET_KEY` and your Groq key. Then:

```
npm run embed
npm run dev
```

`npm run embed` builds the search index for the demo reviews. New reviews are indexed when they are saved.

## Deploy it

1. Create a Supabase project. Then run these commands:

   ```
   npx supabase login
   npx supabase link --project-ref YOUR_REF
   npx supabase db push --include-seed
   npx supabase functions deploy embed
   ```

2. Put the project URL, secret key and Groq key in `.env.local`, and run `npm run embed` once.
3. Run `npx vercel link`, add the same three variables with `npx vercel env add`, then run `npx vercel deploy --prod`.

## Where things are

| Path | What it does |
| --- | --- |
| `app/page.tsx` | Login, manager page and employee page |
| `app/shell.tsx`, `app/score-card.tsx` | Sidebar, avatars, icons, and the score cards with trends |
| `components/react-bits` | Motion and controls from [React Bits](https://reactbits.dev), under its own licence |
| `app/actions.ts` | Every write and AI call, with role and input checks |
| `lib/ai.ts` | Prompts, retrieval and the Groq call |
| `lib/verify.ts` | Rubric, name removal, and the rules that block unproven AI claims |
| `supabase/migrations` | Tables, constraints, access rules and the search function |
| `supabase/functions/embed` | Turns text into vectors inside Supabase |

Run the tests with `npm test`.

All people and reviews in the demo are fictional.
