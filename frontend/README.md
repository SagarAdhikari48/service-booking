This is a [Next.js](https://nextjs.org) project bootstrapped with [`create-next-app`](https://nextjs.org/docs/app/api-reference/cli/create-next-app).

## Getting Started

First, run the development server:

```bash
npm run dev
# or
yarn dev
# or
pnpm dev
# or
bun dev
```

Open [http://localhost:3000](http://localhost:3000) with your browser to see the result.

You can start editing the page by modifying `app/page.tsx`. The page auto-updates as you edit the file.

This project uses [`next/font`](https://nextjs.org/docs/app/building-your-application/optimizing/fonts) to automatically optimize and load [Geist](https://vercel.com/font), a new font family for Vercel.

## Learn More

To learn more about Next.js, take a look at the following resources:

- [Next.js Documentation](https://nextjs.org/docs) - learn about Next.js features and API.
- [Learn Next.js](https://nextjs.org/learn) - an interactive Next.js tutorial.

You can check out [the Next.js GitHub repository](https://github.com/vercel/next.js) - your feedback and contributions are welcome!

## Deploy on Vercel

The easiest way to deploy your Next.js app is to use the [Vercel Platform](https://vercel.com/new?utm_medium=default-template&filter=next.js&utm_source=create-next-app&utm_campaign=create-next-app-readme) from the creators of Next.js.

Check out our [Next.js deployment documentation](https://nextjs.org/docs/app/building-your-application/deploying) for more details.


# Hooks zod and resolvers
npm install react-hook-form zod @hookform/resolvers



# Mode A: run everything in Docker (demo, testing, recording the video)

Before you start: open Docker Desktop (wait for the whale icon to stop animating), and make sure no local uvicorn or npm run dev is running, since they'd take ports 8000 and 3000.

From the project root:

bash
cd "/Users/sagar/work/assesment/Fourteen Zones Technology PL (FZTPL)/service-booking"
docker compose up -d

-d (detached) runs it in the background, so your terminal stays free. Then open:

App: http://localhost:3000
API docs: http://localhost:8000/docs

Add --build, otherwise Docker runs the old images:

bash
docker compose up -d --build



# Terminal 1 — database and Redis (project root):

bash
docker compose stop backend frontend   # only if the full stack is running
docker compose up -d db redis

Terminal 2 — backend:

bash
cd backend
source .venv/bin/activate
uvicorn app.main:app --reload

Terminal 3 — frontend:

bash
cd frontend
npm run dev