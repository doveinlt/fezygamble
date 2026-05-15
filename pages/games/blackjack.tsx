import { useState } from "react";
import { Layout } from "@/components/layout";
import { useAuth } from "@/hooks/use-auth";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useToast } from "@/hooks/use-toast";
import { apiFetch } from "@/lib/api";
import { motion, AnimatePresence } from "framer-motion";
import { Link } from "wouter";

const SUIT_COLORS: Record<string, string> = {
  H: "text-red-500", D: "text-red-500", S: "text-foreground", C: "text-foreground"
};
const SUIT_SYMBOLS: Record<string, string> = { H: "♥", D: "♦", S: "♠", C: "♣" };

function PlayingCard({ card, hidden }: { card: string; hidden?: boolean }) {
  if (hidden) return (
    <div className="w-16 h-24 rounded-lg bg-gradient-to-br from-blue-900 to-blue-700 border border-blue-600 flex items-center justify-center text-2xl select-none">
      🂠
    </div>
  );
  const rank = card.slice(0, -1);
  const suit = card.slice(-1);
  const color = SUIT_COLORS[suit] ?? "text-foreground";
  const symbol = SUIT_SYMBOLS[suit] ?? suit;
  return (
    <motion.div
      initial={{ scale: 0, rotateY: 90 }}
      animate={{ scale: 1, rotateY: 0 }}
      className={`w-16 h-24 rounded-lg bg-card border border-border flex flex-col items-center justify-center select-none ${color}`}
    >
      <div className="text-sm font-bold">{rank}</div>
      <div className="text-xl">{symbol}</div>
    </motion.div>
  );
}

export default function BlackjackGame() {
  const { user, token } = useAuth();
  const { toast } = useToast();
  const [bet, setBet] = useState("100");
  const [sessionId, setSessionId] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [actionLoading, setActionLoading] = useState(false);
  const [gameState, setGameState] = useState<any>(null);

  async function startGame() {
    if (!token) return toast({ title: "Login required", variant: "destructive" });
    const amount = parseFloat(bet);
    if (!amount || amount <= 0) return toast({ title: "Invalid bet", variant: "destructive" });

    setLoading(true);
    setGameState(null);
    try {
      const res = await apiFetch<any>("/games/blackjack/start", {
        method: "POST",
        body: JSON.stringify({ amount }),
      }, token);
      setSessionId(res.sessionId);
      setGameState(res);
    } catch (e: any) {
      toast({ title: "Failed to start", description: e.message, variant: "destructive" });
    } finally {
      setLoading(false);
    }
  }

  async function takeAction(action: "hit" | "stand") {
    if (!sessionId) return;
    setActionLoading(true);
    try {
      const res = await apiFetch<any>("/games/blackjack/action", {
        method: "POST",
        body: JSON.stringify({ action }),
        headers: { "X-Session-Id": sessionId },
      }, token);
      setGameState(res);
      if (res.status !== "playing") {
        const won = res.payout > 0;
        if (won) toast({ title: `You won! +$${res.payout.toFixed(2)}` });
        else toast({ title: "Dealer wins", variant: "destructive" });
      }
    } catch (e: any) {
      toast({ title: "Error", description: e.message, variant: "destructive" });
    } finally {
      setActionLoading(false);
    }
  }

  const playing = gameState?.status === "playing";
  const done = gameState && !playing;

  return (
    <Layout>
      <div className="container mx-auto px-4 py-8 max-w-3xl">
        <div className="flex items-center gap-3 mb-6">
          <Link href="/games" className="text-muted-foreground hover:text-foreground transition-colors text-sm">← Games</Link>
          <h1 className="text-3xl font-display font-bold text-primary">Blackjack</h1>
        </div>

        <div className="space-y-6">
          <Card>
            <CardContent className="pt-6 space-y-8">
              {gameState ? (
                <>
                  <div>
                    <div className="text-xs text-muted-foreground mb-2">Dealer {gameState.dealerScore ? `(${gameState.dealerScore})` : ""}</div>
                    <div className="flex gap-2">
                      {gameState.dealerHand?.map((card: string, i: number) => (
                        <PlayingCard key={i} card={card} hidden={playing && i === 1} />
                      ))}
                    </div>
                  </div>

                  <div>
                    <div className="text-xs text-muted-foreground mb-2">You ({gameState.playerScore})</div>
                    <div className="flex gap-2 flex-wrap">
                      {gameState.playerHand?.map((card: string, i: number) => (
                        <PlayingCard key={i} card={card} />
                      ))}
                    </div>
                  </div>

                  {done && (
                    <div className={`text-center text-2xl font-bold py-4 rounded-lg ${gameState.payout > 0 ? "bg-primary/10 text-primary" : "bg-destructive/10 text-destructive"}`}>
                      {gameState.payout > 0 ? `Won +$${gameState.payout.toFixed(2)}` : "Bust / Dealer Wins"}
                      <div className="text-sm text-muted-foreground mt-1 capitalize">{gameState.status}</div>
                    </div>
                  )}
                </>
              ) : (
                <div className="text-center py-12 text-muted-foreground">Place a bet to start</div>
              )}
            </CardContent>
          </Card>

          <div className="flex gap-3">
            {playing ? (
              <>
                <Button className="flex-1 font-bold" onClick={() => takeAction("hit")} disabled={actionLoading}>Hit</Button>
                <Button className="flex-1 font-bold" variant="outline" onClick={() => takeAction("stand")} disabled={actionLoading}>Stand</Button>
              </>
            ) : (
              <div className="flex-1 flex gap-3">
                <Input type="number" value={bet} onChange={e => setBet(e.target.value)} className="font-mono w-40" placeholder="Bet" />
                <Button className="flex-1 font-bold" onClick={startGame} disabled={loading}>
                  {loading ? "Dealing..." : done ? "Play Again" : "Deal"}
                </Button>
              </div>
            )}
          </div>

          {user && <div className="text-center text-sm text-muted-foreground">Balance: <span className="font-mono text-primary">${user.balance.toFixed(2)}</span></div>}
          {!user && <p className="text-xs text-muted-foreground text-center"><Link href="/login" className="text-primary">Login</Link> to play</p>}
        </div>
      </div>
    </Layout>
  );
}
