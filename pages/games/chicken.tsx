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

const LANES = 5;

export default function ChickenGame() {
  const { user, token } = useAuth();
  const { toast } = useToast();
  const [bet, setBet] = useState("100");
  const [difficulty, setDifficulty] = useState<"easy" | "medium" | "hard">("easy");
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<any>(null);
  const [chickenPos, setChickenPos] = useState(0);
  const [animating, setAnimating] = useState(false);
  const [hitLane, setHitLane] = useState<number | null>(null);

  async function placeBet() {
    if (!token) return toast({ title: "Login required", variant: "destructive" });
    const amount = parseFloat(bet);
    if (!amount || amount <= 0) return toast({ title: "Invalid bet", variant: "destructive" });

    setLoading(true);
    setResult(null);
    setChickenPos(0);
    setHitLane(null);
    setAnimating(true);

    try {
      const res = await apiFetch<any>("/games/chicken/bet", {
        method: "POST",
        body: JSON.stringify({ amount, difficulty }),
      }, token);

      // Animate chicken crossing
      let pos = 0;
      const totalLanes = res.lanesCleared ?? 3;
      const hitAt = res.hitLane ?? null;

      const interval = setInterval(() => {
        pos++;
        setChickenPos(pos);
        if (hitAt !== null && pos === hitAt) {
          setHitLane(hitAt);
          clearInterval(interval);
          setTimeout(() => {
            setAnimating(false);
            setResult(res);
          }, 500);
        } else if (pos >= totalLanes) {
          clearInterval(interval);
          setTimeout(() => {
            setAnimating(false);
            setResult(res);
          }, 500);
        }
      }, 300);
    } catch (e: any) {
      setAnimating(false);
      toast({ title: "Bet failed", description: e.message, variant: "destructive" });
    } finally {
      setLoading(false);
    }
  }

  return (
    <Layout>
      <div className="container mx-auto px-4 py-8 max-w-2xl">
        <div className="flex items-center gap-3 mb-6">
          <Link href="/games" className="text-muted-foreground hover:text-foreground transition-colors text-sm">← Games</Link>
          <h1 className="text-3xl font-display font-bold text-primary">Chicken</h1>
          <span className="text-muted-foreground text-sm">Cross the road safely!</span>
        </div>

        <div className="space-y-6">
          <Card>
            <CardContent className="pt-6">
              <div className="relative h-48 bg-muted rounded-lg overflow-hidden flex items-center">
                {/* Road lanes */}
                {Array.from({ length: LANES }).map((_, i) => (
                  <div
                    key={i}
                    className={`flex-1 h-full flex items-center justify-center border-r border-dashed border-border/30 relative ${hitLane === i ? "bg-destructive/20" : ""}`}
                  >
                    <div className="text-2xl opacity-30">🚗</div>
                  </div>
                ))}

                {/* Chicken */}
                <AnimatePresence>
                  <motion.div
                    className="absolute text-4xl"
                    animate={{
                      left: `${(chickenPos / LANES) * 100}%`,
                      rotate: hitLane !== null ? [0, -20, 20, -20, 0] : 0
                    }}
                    transition={{ duration: 0.3, ease: "easeInOut" }}
                    style={{ top: "50%", transform: "translate(0, -50%)" }}
                  >
                    {hitLane !== null ? "💀" : "🐔"}
                  </motion.div>
                </AnimatePresence>
              </div>

              {result && !animating && (
                <motion.div
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  className={`mt-4 p-4 rounded-lg text-center ${result.won ? "bg-primary/10 border border-primary" : "bg-destructive/10 border border-destructive"}`}
                >
                  <div className={`text-xl font-bold ${result.won ? "text-primary" : "text-destructive"}`}>
                    {result.won ? `🎉 Safe! +$${result.payout.toFixed(2)}` : `💥 Hit! Lost $${parseFloat(bet).toFixed(2)}`}
                  </div>
                  <div className="text-sm text-muted-foreground mt-1">
                    Cleared {result.lanesCleared ?? 0}/{result.totalLanes ?? LANES} lanes at {result.multiplier?.toFixed(2) ?? "1.00"}x
                  </div>
                </motion.div>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader><CardTitle>Place Bet</CardTitle></CardHeader>
            <CardContent className="space-y-4">
              <div>
                <label className="text-xs text-muted-foreground mb-1 block">Difficulty</label>
                <div className="flex gap-2">
                  {(["easy", "medium", "hard"] as const).map(d => (
                    <button
                      key={d}
                      onClick={() => setDifficulty(d)}
                      className={`flex-1 py-2 rounded-lg font-bold capitalize text-sm transition-all ${difficulty === d ? "bg-primary text-primary-foreground" : "bg-muted hover:bg-muted/80"}`}
                    >
                      {d}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="text-xs text-muted-foreground mb-1 block">Bet Amount</label>
                <Input type="number" value={bet} onChange={e => setBet(e.target.value)} className="font-mono" />
                <div className="flex gap-1 mt-1">
                  {["10", "50", "100", "500"].map(v => (
                    <button key={v} onClick={() => setBet(v)} className="text-xs bg-muted px-2 py-1 rounded hover:bg-muted/80">{v}</button>
                  ))}
                </div>
              </div>

              <Button className="w-full font-bold" onClick={placeBet} disabled={loading || animating}>
                {animating ? "Crossing..." : loading ? "Placing..." : "Cross the Road"}
              </Button>

              {user && <div className="text-center text-sm text-muted-foreground">Balance: <span className="font-mono text-primary">${user.balance.toFixed(2)}</span></div>}
              {!user && <p className="text-xs text-muted-foreground text-center"><Link href="/login" className="text-primary">Login</Link> to play</p>}
            </CardContent>
          </Card>
        </div>
      </div>
    </Layout>
  );
}
