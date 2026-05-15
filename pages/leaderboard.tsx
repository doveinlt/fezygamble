import { Layout } from "@/components/layout";
import { useGetLeaderboard } from "@workspace/api-client-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Badge } from "@/components/ui/badge";

const RANK_STYLES: Record<number, string> = {
  1: "text-yellow-400",
  2: "text-slate-300",
  3: "text-amber-600",
};

export default function Leaderboard() {
  const { data: entries, isLoading } = useGetLeaderboard();
  const list = (entries as any[]) ?? [];

  return (
    <Layout>
      <div className="container mx-auto px-4 py-12 max-w-3xl">
        <div className="mb-8 text-center">
          <h1 className="text-4xl font-display font-bold text-primary mb-2">Leaderboard</h1>
          <p className="text-muted-foreground">Top players ranked by total wagered.</p>
        </div>

        <Card>
          <CardHeader>
            <CardTitle>Top 20 Players</CardTitle>
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <div className="space-y-3">
                {Array.from({ length: 10 }).map((_, i) => (
                  <Skeleton key={i} className="h-12 w-full" />
                ))}
              </div>
            ) : list.length === 0 ? (
              <p className="text-muted-foreground text-center py-8">No data yet. Start playing!</p>
            ) : (
              <div className="space-y-2">
                {list.map((entry: any, i: number) => {
                  const rank = i + 1;
                  return (
                    <div key={entry.username} className={`flex items-center gap-4 p-3 rounded-lg ${rank <= 3 ? "bg-muted" : "hover:bg-muted/50"} transition-colors`}>
                      <div className={`w-8 text-center font-mono font-bold text-lg ${RANK_STYLES[rank] ?? "text-muted-foreground"}`}>
                        {rank <= 3 ? ["🥇", "🥈", "🥉"][rank - 1] : `#${rank}`}
                      </div>
                      <div className="flex-1">
                        <div className="font-semibold">{entry.username}</div>
                        {entry.minecraftUsername && (
                          <div className="text-xs text-muted-foreground font-mono">{entry.minecraftUsername}</div>
                        )}
                      </div>
                      <div className="text-right">
                        <div className="font-mono font-bold text-primary">${parseFloat(entry.totalWagered ?? 0).toFixed(0)}</div>
                        <div className="text-xs text-muted-foreground">wagered</div>
                      </div>
                      <div className="text-right hidden sm:block">
                        <div className="font-mono">{entry.totalBets ?? 0}</div>
                        <div className="text-xs text-muted-foreground">bets</div>
                      </div>
                      <div className="text-right hidden sm:block">
                        <div className={`font-mono font-bold ${parseFloat(entry.netProfit ?? 0) >= 0 ? "text-primary" : "text-destructive"}`}>
                          {parseFloat(entry.netProfit ?? 0) >= 0 ? "+" : ""}${parseFloat(entry.netProfit ?? 0).toFixed(0)}
                        </div>
                        <div className="text-xs text-muted-foreground">net</div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </Layout>
  );
}
