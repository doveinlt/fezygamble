import { Link } from "wouter";
import { Layout } from "@/components/layout";

export default function Home() {
  return (
    <Layout>
      <div className="container mx-auto px-4 py-20 flex flex-col items-center text-center">
        <h1 className="text-6xl font-display font-bold mb-6 max-w-4xl tracking-tight">
          Where <span className="text-primary">Minecraft</span> Meets High-Stakes Gambling
        </h1>
        <p className="text-xl text-muted-foreground max-w-2xl mb-12">
          Link your account. Deposit in-game currency. Play premium casino games. Withdraw back to your server instantly.
        </p>
        <div className="flex gap-4">
          <Link href="/games" className="bg-primary text-primary-foreground px-8 py-4 rounded-lg font-bold text-lg hover:bg-primary/90 transition-all hover:scale-105 active:scale-95 shadow-[0_0_20px_rgba(0,255,128,0.3)]">
            Explore Games
          </Link>
          <Link href="/register" className="bg-card border border-border px-8 py-4 rounded-lg font-bold text-lg hover:border-primary/50 transition-all">
            Join the Casino
          </Link>
        </div>
      </div>
    </Layout>
  );
}
