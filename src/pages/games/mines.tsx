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

type CellState = "hidden" | "gem" | "mine";

export default function MinesGame() {
  const { user, token } = useAuth();
  const { toast } = useToast();
  const [bet, setBet] = useState("100");
  const [mineCount, setMineCount] = useState(5);
  const [sessionId, setSessionId] = useState<string | null>(null);
  const [cells, setCells] = useState<CellState[]>(Array(25).fill("hidden"));
  const [loading, setLoading] = useState(false);
  const [currentMultiplier, setCurrentMultiplier] = useState(1);
  const [gameOver, setGameOver] = useState(false);
  const [minePositions, setMinePositions] = useState<number[]>([]);
  const [pendingCell, setPendingCell] = useState<number | null>(null);

  async function startGame() {
    if (!token) return toast({ title: "Login required", variant: "destructive" });
    const amount = parseFloat(bet);
    if (!amount || amount <= 0) return toast({ title: "Invalid bet", variant: "destructive" });

    setLoading(true);
    setCells(Array(25).fill("hidden"));
    setGameOver(false);
    setMinePositions([]);
    setCurrentMultiplier(1);

    try {
      const res = await apiFetch<any>("/games/mines/start", {
        method: "POST",
        body: JSON.stringify({ amount, mineCount }),
      }, token);
      setSessionId(res.sessionId);
    } catch (e: any) {
      toast({ title: "Failed to start", description: e.message, variant: "destructive" });
    } finally {
      setLoading(false);
    }
  }

  async function revealCell(index: number) {
    if (!sessionId || cells[index] !== "hidden" || gameOver || loading) return;
    setPendingCell(index);
    try {
      const res = await apiFetch<any>("/games/mines/reveal", {
        method: "POST",
        body: JSON.stringify({ index }),
        headers: { "X-Session-Id": sessionId },
      }, token);

      const newCells = [...cells];
      if (res.hit) {
        newCells[index] = "mine";
        if (res.minePositions) setMinePositions(res.minePositions);
        setCells(newCells);
        setGameOver(true);
        toast({ title: "BOOM! Mine hit!", variant: "destructive" });
      } else {
        newCells[index] = "gem";
        setCells(newCells);
        setCurrentMultiplier(res.multiplier ?? currentMultiplier);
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
      const res = await apiFetch<any>("/games/mines/cashout", {
        method: "POST",
        headers: { "X-Session-Id": sessionId },
      }, token);
      setGameOver(true);
      toast({ title: `Cashed out! +$${res.payout.toFixed(2)}`, description: `${res.multiplier.toFixed(2)}x multiplier` });
    } catch (e: any) {
      toast({ title: "Cashout failed", description: e.message, variant: "destructive" });
    }
  }

  const gemsFound = cells.filter(c => c === "gem").length;

  return (
    <Layout>
      <div className="container mx-auto px-4 py-8 max-w-3xl">
        <div className="flex items-center gap-3 mb-6">
          <Link href="/games" className="text-muted-foreground hover:text-foreground transition-colors text-sm">← Games</Link>
          <h1 className="text-3xl font-display font-bold text-primary">Mines</h1>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="md:col-span-2">
            <Card>
              <CardContent className="pt-6">
                <div className="grid grid-cols-5 gap-2">
                  {cells.map((cell, i) => {
                    const isMine = cell === "mine" || (gameOver && minePositions.includes(i));
                    const isGem = cell === "gem";
                    return (
                      <motion.button
                        key={i}
                        whileHover={cell === "hidden" && sessionId && !gameOver ? { scale: 1.05 } : {}}
                        whileTap={cell === "hidden" && sessionId && !gameOver ? { scale: 0.95 } : {}}
                        onClick={() => revealCell(i)}
                        disabled={!sessionId || gameOver || cell !== "hidden" || pendingCell === i}
                        className={`aspect-square rounded-lg text-2xl flex items-center justify-center transition-all ${
                          isMine ? "bg-destructive/30 border border-destructive" :
                          isGem ? "bg-primary/20 border border-primary" :
                          sessionId && !gameOver ? "bg-muted hover:bg-muted/80 cursor-pointer border border-border" :
                          "bg-muted border border-border cursor-not-allowed opacity-50"
                        }`}
                      >
                        {isMine ? "💣" : isGem ? "💎" : pendingCell === i ? "..." : ""}
                      </motion.button>
                    );
                  })}
                </div>
              </CardContent>
            </Card>
          </div>

          <div className="space-y-4">
            {sessionId && !gameOver ? (
              <>
                <Card>
                  <CardContent className="pt-4 text-center">
                    <div className="text-xs text-muted-foreground">Current Multiplier</div>
                    <div className="text-3xl font-mono font-bold text-primary">{currentMultiplier.toFixed(2)}x</div>
                    <div className="text-xs text-muted-foreground mt-1">{gemsFound} gems found</div>
                  </CardContent>
                </Card>
                <Button className="w-full font-bold" onClick={cashout}>
                  Cash Out ${((parseFloat(bet) || 0) * currentMultiplier).toFixed(2)}
                </Button>
              </>
            ) : (
              <Card>
                <CardHeader><CardTitle className="text-sm">New Game</CardTitle></CardHeader>
                <CardContent className="space-y-3">
                  <div>
                    <label className="text-xs text-muted-foreground mb-1 block">Mines: {mineCount}</label>
                    <div className="flex gap-1 flex-wrap">
                      {[1,3,5,10,15,20,24].map(v => (
                        <button key={v} onClick={() => setMineCount(v)} className={`text-xs px-2 py-1 rounded ${mineCount === v ? "bg-primary text-primary-foreground" : "bg-muted"}`}>{v}</button>
                      ))}
                    </div>
                  </div>
                  <div>
                    <label className="text-xs text-muted-foreground mb-1 block">Bet Amount</label>
                    <Input type="number" value={bet} onChange={e => setBet(e.target.value)} className="font-mono" />
                  </div>
                  <Button className="w-full font-bold" onClick={startGame} disabled={loading}>
                    {loading ? "Starting..." : gameOver ? "Play Again" : "Start Game"}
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
