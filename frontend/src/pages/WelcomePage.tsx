import { Navigate, useNavigate } from 'react-router-dom';
import { useAuth } from '../auth/AuthContext';
import { Button } from '../components/ui';

/** Onboarding "Welcome" screen (Figma 2013:85). */
export function WelcomePage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  if (user) return <Navigate to="/" replace />;

  return (
    <div className="min-h-screen bg-black p-2 sm:p-6 lg:px-[89px] lg:py-[82px]">
      <div className="relative mx-auto flex min-h-[calc(100vh-1rem)] max-w-[1550px] flex-col items-center justify-center overflow-hidden rounded-[40px] border border-[#ffffff38] bg-panel px-6 text-center sm:min-h-[calc(100vh-3rem)] lg:min-h-[952px] lg:rounded-[90px]">
        <div aria-hidden="true" className="pointer-events-none absolute inset-0">
          <div className="absolute left-[8%] top-[48%] h-[55%] w-[55%] rounded-full bg-orange/80 blur-[140px]" />
          <div className="absolute right-[2%] top-[20%] h-[55%] w-[55%] rounded-full bg-teal/70 blur-[140px]" />
          <div className="absolute bottom-[-10%] left-[-5%] h-[40%] w-[35%] rounded-full bg-[#b07a2c]/50 blur-[120px]" />
        </div>
        <div className="relative flex flex-col items-center">
          <svg width="96" height="96" viewBox="0 0 64 64" aria-hidden="true">
            <defs>
              <linearGradient id="q-ring-big" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stopColor="#e8642f" />
                <stop offset="100%" stopColor="#5f9e8f" />
              </linearGradient>
            </defs>
            <circle cx="28" cy="28" r="19" fill="none" stroke="url(#q-ring-big)" strokeWidth="10" />
            <path d="M38 38 L54 54" stroke="#cbf2ec" strokeWidth="10" strokeLinecap="round" />
          </svg>
          <h1 className="mt-8 text-6xl font-semibold tracking-[0.25em] text-text sm:text-[92px]">QUEUE</h1>
          <p className="mt-6 text-xl text-muted">Live shows. Zero stress.</p>
          <div className="mt-10 flex gap-4">
            <Button size="lg" onClick={() => navigate('/signup')}>
              Sign up
            </Button>
            <button
              onClick={() => navigate('/login')}
              className="rounded-full border border-white/60 bg-white/10 px-8 py-[18px] text-base font-medium text-text transition hover:bg-white/20"
            >
              Log in
            </button>
          </div>
          <button onClick={() => navigate('/login')} className="mt-6 text-sm text-text/90 hover:underline">
            Browse events after signing in
          </button>
        </div>
        <p className="absolute bottom-10 text-xs text-muted/80">Verified tickets · Secure checkout · Instant delivery</p>
      </div>
    </div>
  );
}
