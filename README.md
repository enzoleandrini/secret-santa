# secret-santa

Secret santa draws for family events, plus a name-picking wheel.

## Stack

Next.js 16, React 19, TypeScript, Tailwind CSS and shadcn/ui. Data and authentication use Supabase. Email notifications are not built yet.

## Development

1. Create a Supabase project and run the files in `supabase/migrations` in name order in its SQL Editor.
2. Copy `.env.example` to `.env.local` and fill in the project URL and publishable key.
3. In Authentication > URL Configuration, set the Site URL and add `<url>/**` to the redirect URLs.
4. Without custom SMTP, turn off "Confirm email"; password recovery will not reach other users.

```bash
npm install
npm run dev
```

Open http://localhost:3000.
