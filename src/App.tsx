import type { ReactNode } from 'react'
import { Link, Route, Routes, useLocation, useNavigate } from 'react-router-dom'
import { ClerkLoaded, ClerkProvider, RedirectToSignIn, Show, SignIn, UserButton } from '@clerk/react'

const publishableKey = import.meta.env.VITE_CLERK_PUBLISHABLE_KEY

// Same wiring as the Firegoat run (clerk-dev-7b66a6bf): ClerkProvider inside BrowserRouter,
// routerPush/routerReplace bound to React Router, signInUrl pointing at a path-routed <SignIn>.
function ClerkProviderWithRouter({ children }: { children: ReactNode }) {
  const navigate = useNavigate()
  // ?router=0 drops routerPush/routerReplace so Clerk navigates with full page loads.
  const useRouter = new URLSearchParams(window.location.search).get('router') !== '0'
  const routerProps = useRouter
    ? {
        routerPush: (to: string) => void navigate(to),
        routerReplace: (to: string) => void navigate(to, { replace: true }),
      }
    : {}
  return (
    <ClerkProvider
      publishableKey={publishableKey}
      {...routerProps}
      signInUrl="/login"
      signInFallbackRedirectUrl="/feed"
      afterSignOutUrl="/"
    >
      {children}
    </ClerkProvider>
  )
}

function ProtectedRoute({ children }: { children: ReactNode }) {
  const location = useLocation()
  const returnTo = `${location.pathname}${location.search}`
  return (
    <ClerkLoaded>
      <Show when="signed-in" fallback={<RedirectToSignIn signInFallbackRedirectUrl={returnTo} />}>
        {children}
      </Show>
    </ClerkLoaded>
  )
}

function Login() {
  return <SignIn routing="path" path="/login" fallbackRedirectUrl="/feed" />
}

export default function App() {
  return (
    <ClerkProviderWithRouter>
      <nav>
        <Link to="/">Home</Link> · <Link to="/feed">Feed (protected)</Link> · <UserButton />
      </nav>
      <Routes>
        <Route path="/" element={<h1>Home</h1>} />
        <Route path="/login/*" element={<Login />} />
        <Route
          path="/feed"
          element={
            <ProtectedRoute>
              <h1 data-testid="feed">Feed</h1>
            </ProtectedRoute>
          }
        />
      </Routes>
    </ClerkProviderWithRouter>
  )
}
