import { Link } from "wouter";
import { Layout } from "@/components/layout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useGetPlatformStats } from "@workspace/api-client-react";
import { Skeleton } from "@/components/ui/skeleton";
import { LiveBetsTicker } from "@/components/live-bets-ticker";

const GAMES = [
  { id: "crash", name: "Crash", desc: "Cash out before it crashes" },
  { id: "roulette", name: "Roulette", desc: "Spin the wheel" },
  { id: "coinflip", name: "Coinflip", desc: "50/50 odds" },
  { id: "dice", name: "Dice", desc: "Roll the dice" },
  { id: "chicken", name: "Chicken", desc: "Cross the road safely" },
  { id: "blackjack", name: "Blackjack", desc: "Beat the dealer" },
  { id: "slots", name: "Slots", desc: "Spin to win" },
  { id: "towers", name: "Towers", desc: "Climb to the top" },
  { id: "mines", name: "Mines", desc: "Avoid the bombs" },
];

export default function Games() {
  const { data: stats, isLoading } = useGetPlatformStats();

  return (
    <Layout>
      <LiveBetsTicker />
      <div className="container mx-auto px-4 py-12">
        <div className="flex justify-between items-end mb-8">
          <div>
            <h1 className="text-4xl font-display font-bold text-primary mb-2">All Games</h1>
            <p className="text-muted-foreground">Select a game to start playing.</p>
          </div>
          <div className="text-right hidden sm:block">
            <div className="text-sm text-muted-foreground mb-1">Total Wagered</div>
            {isLoading ? <Skeleton className="h-8 w-32 ml-auto" /> : <div className="text-2xl font-mono font-bold text-primary">${stats?.totalWagered.toLocaleString()}</div>}
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {GAMES.map(game => (
            <Link key={game.id} href={`/games/${game.id}`}>
              <Card className="hover:border-primary/50 transition-colors cursor-pointer h-full group bg-card/50 hover:bg-card">
                <CardHeader>
                  <CardTitle className="text-xl group-hover:text-primary transition-colors">{game.name}</CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-muted-foreground">{game.desc}</p>
                </CardContent>
              </Card>
            </Link>
          ))}
        </div>
      </div>
    </Layout>
  );
}
