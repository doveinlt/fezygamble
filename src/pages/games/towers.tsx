import { useState } from "react";
import { Layout } from "@/components/layout";
import { useAuth } from "@/hooks/use-auth";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useToast } from "@/hooks/use-toast";
import { apiFetch } from "@/lib/api";
import { motion } from "framer-motion";
import { Link } from "wouter";

const COLS_BY_DIFF: Record<string, number> = { easy: 3, medium: 2, hard: 1 };

export default function TowersGame() {
  const { user, token } = useAuth();
  const { toast } = useToast();
  const [bet, setBet] = useState("100");
  const [difficulty, setDifficulty] = useState("medium");
  const [sessionId, setSessionId] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [currentRow, setCurrentRow] = useState(0);
  const [revealed, setRevealed] = useState<Record<string, "safe" | "bomb">>({});
  const [multiplier, setMultiplier] = useState(1);
  const [gameOver, setGameOver] = useState(false);
  const [pendingCell, setPendingCell] = useState<string | null>(null);

  const ROWS = 8;
  const cols = COLS_BY_DIFF[difficulty] ?? 2;

  async function startGame() {
    if (!token) return toast({ title: "Login required", variant: "destructive" });
    const amount = parseFloat(bet);
    if (!amount || amount <= 0) return toast({ title: "Invalid bet", variant: "destructive" });

    setLoading(true);
    setRevealed({});
    setCurrentRow(0);
    setMultiplier(1);
    setGameOver(false);

    try {
      const res = await apiFetch<any>("/games/towers/start", {
        method: "POST",
        body: JSON.stringify({ amount, difficulty }),
      }, token);
      setSessionId(res.sessionId);
    } catch (e: any) {
      toast({ title: "Failed to start", description: e.message, variant: "destructive" });
    } finally {
      setLoading(false);
    }
  }

  async function pickCell(row: number, col: number) {
    if (!sessionId || gameOver || row !== currentRow) return;
    const key = `${row}-${col}`;
    if (revealed[key]) return;

    setPendingCell(key);
    try {
      const res = await apiFetch<any>("/games/towers/pick", {
        method: "POST",
        body: JSON.stringify({ row, col }),
        headers: { "X-Session-Id": sessionId },
      }, token);

      const newRevealed = { ...revealed, [key]: res.safe ? "safe" as const : "bomb" as const };
      setRevealed(newRevealed);

      if (!res.safe) {
        setGameOver(true);
        toast({ title: "Bomb! Game over.", variant: "destructive" });
      } else {
        setCurrentRow(row + 1);
        setMultiplier(res.multiplier ?? multiplier);
        if (res.completed) {
          setGameOver(true);
          toast({ title: `Tower complete! Cashed out automatically.` });
        }
      }
    } catch (e: any) {
      toast({ title: "Error", description: e.message, variant: "destructive" });
    } finally {
      setPendingCell(null);
    }
  }

  async function cashout() {
    if (!sessionId || gameOver) return;
    try {
      const res = await apiFetch<any>("/games/towers/cashout", {
        method: "POST",
        headers: { "X-Session-Id": sessionId },
      }, token);
      setGameOver(true);
      toast({ title: `Cashed out! +$${res.payout.toFixed(2)}` });
    } catch (e: any) {
      toast({ title: "Cashout failed", description: e.message, variant: "destructive" });
    }
  }

  const rows = Array.from({ length: ROWS }, (_, i) => ROWS - 1 - i);

  return (
    <Layout>
      <div className="container mx-auto px-4 py-8 max-w-3xl">
        <div className="flex items-center gap-3 mb-6">
          <Link href="/games" className="text-muted-foreground hover:text-foreground transition-colors text-sm">← Games</Link>
          <h1 className="text-3xl font-display font-bold text-primary">Towers</h1>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="md:col-span-2">
            <Card>
              <CardContent className="pt-6">
                <div className="space-y-2">
                  {rows.map(row => (
                    <div key={row} className={`flex gap-2 ${row === currentRow && sessionId && !gameOver ? "opacity-100" : row > currentRow && sessionId && !gameOver ? "opacity-30" : "opacity-70"}`}>
                      <div className="w-6 flex items-center justify-center text-xs text-muted-foreground">{row + 1}</div>
                      {Array.from({ length: cols }, (_, col) => {
                        const key = `${row}-${col}`;
                        const state = revealed[key];
                        return (
                          <motion.button
                            key={col}
                            whileHover={row === currentRow && sessionId && !gameOver && !state ? { scale: 1.05 } : {}}
                            whileTap={row === currentRow && sessionId && !gameOver && !state ? { scale: 0.95 } : {}}
                            onClick={() => pickCell(row, col)}
                            disabled={!sessionId || gameOver || row !== currentRow || !!state}
                            className={`flex-1 h-12 rounded-lg font-bold text-xl transition-all ${
                              state === "safe" ? "bg-primary/20 border-2 border-primary" :
                              state === "bomb" ? "bg-destructive/30 border-2 border-destructive" :
                              row === currentRow && sessionId && !gameOver ? "bg-muted hover:bg-muted/80 border-2 border-border cursor-pointer" :
                              "bg-muted border-2 border-border/30"
                            }`}
                          >
                            {state === "safe" ? "💎" : state === "bomb" ? "💣" : pendingCell === key ? "..." : ""}
                          </motion.button>
                        );
                      })}
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </div>

          <div className="space-y-4">
            {sessionId && !gameOver ? (
              <>
                <Card>
                  <CardContent className="pt-4 text-center">
                    <div className="text-xs text-muted-foreground">Multiplier</div>
                    <div className="text-3xl font-mono font-bold text-primary">{multiplier.toFixed(2)}x</div>
                    <div className="text-xs text-muted-foreground mt-1">Row {currentRow}/{ROWS}</div>
                  </CardContent>
                </Card>
                <Button className="w-full font-bold" onClick={cashout}>
                  Cash Out ${((parseFloat(bet) || 0) * multiplier).toFixed(2)}
                </Button>
              </>
            ) : (
              <Card>
                <CardHeader><CardTitle className="text-sm">New Game</CardTitle></CardHeader>
                <CardContent className="space-y-3">
                  <div>
                    <label className="text-xs text-muted-foreground mb-1 block">Difficulty</label>
                    <div className="flex gap-1">
                      {["easy", "medium", "hard"].map(d => (
                        <button key={d} onClick={() => setDifficulty(d)} className={`flex-1 py-2 rounded text-xs font-bold capitalize transition-all ${difficulty === d ? "bg-primary text-primary-foreground" : "bg-muted hover:bg-muted/80"}`}>{d}</button>
                      ))}
                    </div>
                  </div>
                  <div>
                    <label className="text-xs text-muted-foreground mb-1 block">Bet Amount</label>
                    <Input type="number" value={bet} onChange={e => setBet(e.target.value)} className="font-mono" />
                  </div>
                  <Button className="w-full font-bold" onClick={startGame} disabled={loading}>
                    {loading ? "Starting..." : gameOver ? "Play Again" : "Start"}
                  </Button>
                </CardContent>
              </Card>
            )}

            {user && (
              <Card>
                <CardContent className="pt-4">
                  <div className="text-xs text-muted-foreground">Balance</div>
                  <div className="text-xl font-mono font-bold text-primary">${user.balance.toFixed(2)}</div>
                </CardContent>
              </Card>
            )}
            {!user && <p className="text-xs text-muted-foreground text-center"><Link href="/login" className="text-primary">Login</Link> to play</p>}
          </div>
        </div>
      </div>
    </Layout>
  );
}
