# `<RedirectToSignIn>` loses the destination under React StrictMode

`<RedirectToSignIn>` from `@clerk/react` (6.19.7) sends a signed-out user to the sign-in page with `redirect_url` set to that same sign-in page, not the protected page they asked for. After signing in they end up on `/login` instead of the protected page.

It happens when all three are true:

- `<StrictMode>` in development (the default in `npm create vite` and the React quickstart)
- `routerPush` / `routerReplace` wired to React Router on `<ClerkProvider>`
- `<RedirectToSignIn>` guarding a route

Remove either StrictMode or the router props and the flow lands on the protected page.

## Cause

`RedirectToSignIn` calls `clerk.redirectToSignIn(props)` in a `useEffect` with no guard (`packages/react/src/components/controlComponents.tsx`). StrictMode runs that effect twice. The first call navigates with `routerPush`, and React Router updates `window.location` right away. The second call runs while the component is still mounted and builds `redirect_url` from the current URL, which is now `/login#/?redirect_url=/feed`. The real destination ends up nested inside a `redirect_url` that points at the sign-in page.

## Run it

```sh
npm install
npx playwright install chromium
cp .env.example .env.local   # fill in your dev keys, and create that user with a password
npm run dev
npm run repro                       # StrictMode + router props: bug
STRICT=0 npm run repro              # no StrictMode: lands on /feed
ROUTER=0 npm run repro              # no routerPush/routerReplace: lands on /feed
npm run repro:known-device          # trusted device, no Client Trust step: still bugs
npm run history                     # history entries the redirect adds (StrictMode double redirect adds an extra one)
```

Seen first in Firegoat run `clerk-dev-7b66a6bf`, where it surfaced at the Client Trust code step. Client Trust isn't required: `repro:known-device` gets the same result.
