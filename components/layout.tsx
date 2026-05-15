import { Link } from "wouter";
import { useAuth } from "@/hooks/use-auth";

export function Layout({ children }: { children: React.ReactNode }) {
  const { user, logout } = useAuth();

  return (
    <div className="min-h-screen bg-background text-foreground flex flex-col">
      <header className="border-b border-border/40 bg-card/50 backdrop-blur-sm sticky top-0 z-50">
        <div className="container mx-auto px-4 h-16 flex items-center justify-between">
          <Link href="/" className="text-xl font-display font-bold text-primary tracking-tight">
            GAMBLE<span className="text-foreground">FEZY</span>
          </Link>
          <nav className="flex items-center gap-6">
            <Link href="/games" className="text-sm font-medium hover:text-primary transition-colors">Games</Link>
            <Link href="/leaderboard" className="text-sm font-medium hover:text-primary transition-colors">Leaderboard</Link>
            {user ? (
              <div className="flex items-center gap-4">
                <div className="bg-muted px-3 py-1.5 rounded-md flex items-center gap-2">
                  <span className="text-xs text-muted-foreground">Balance</span>
                  <span className="font-mono font-bold text-primary">${user.balance.toFixed(2)}</span>
                </div>
                <Link href="/profile" className="text-sm font-medium hover:text-primary transition-colors">{user.username}</Link>
                <button onClick={logout} className="text-sm text-muted-foreground hover:text-destructive transition-colors">Logout</button>
              </div>
            ) : (
              <div className="flex items-center gap-4">
                <Link href="/login" className="text-sm font-medium hover:text-primary transition-colors">Login</Link>
                <Link href="/register" className="bg-primary text-primary-foreground px-4 py-2 rounded-md text-sm font-bold hover:bg-primary/90 transition-colors">Sign Up</Link>
              </div>
            )}
          </nav>
        </div>
      </header>
      <main className="flex-1">
        {children}
      </main>
    </div>
  );
}
