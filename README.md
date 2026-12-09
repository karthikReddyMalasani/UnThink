# UNTHINK

An open-ended creative thinking playground. Bring any question, theory, problem, or hypothetical and explore it through six different reasoning modes.

## Run it

1. Install Node.js 20 or newer.
2. From this folder, run `npm install`.
3. Copy `.env.example` to `.env` and add a Gemini API key.
4. Run `npm run dev` and open the local address printed by Vite.

The API key stays on the server. The local Vite middleware and the Vercel function both use `api/think.js`; the browser never receives the key.

## Deploy to Vercel

Import this folder as a Vercel project, set `GEMINI_API_KEY` in the project environment variables, and deploy. `GEMINI_MODEL` is optional and defaults to `gemini-3.5-flash-lite`.

## What is included

- Any free-form question up to 5,000 characters.
- Balanced, Crazy Mode, Reverse Reality, Assumption Breaker, Combine Worlds, and Future Thinking.
- Idea cards with originality, usefulness, and feasibility scores.
- Assumption challenges, a reality check, and a small experiment.
- Browser-local saved ideas and recent sessions.
- Copy and text blueprint export actions.
"# UnThink" 
