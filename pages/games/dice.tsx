import { useState } from "react";
import { Layout } from "@/components/layout";
import { useAuth } from "@/hooks/use-auth";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Slider } from "@/components/ui/slider";
import { useToast } from "@/hooks/use-toast";
import { apiFetch } from "@/lib/api";
import { motion, AnimatePresence } from "framer-motion";
import { Link } from "wouter";

export default function DiceGame() {
  const { user, token } = useAuth();
  const { toast } = useToast();
  const [bet, setBet] = useState("100");
  const [target, setTarget] = useState(50);
  const [direction, setDirection] = useState<"over" | "under">("over");
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<any>(null);

  const winChance = direction === "over" ? 100 - target : target;
  const multiplier = (98 / winChance).toFixed(4);

  async function placeBet() {
    if (!token) return toast({ title: "Login required", variant: "destructive" });
    const amount = parseFloat(bet);
    if (!amount || amount <= 0) return toast({ title: "Invalid bet", variant: "destructive" });

    setLoading(true);
    setResult(null);
    try {
      const res = await apiFetch<any>("/games/dice/bet", {
        method: "POST",
        body: JSON.stringify({ amount, target, direction }),
      }, token);
      setResult(res);
    } catch (e: any) {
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
          <h1 className="text-3xl font-display font-bold text-primary">Dice</h1>
        </div>

        <div className="space-y-6">
          <Card>
            <CardContent className="py-12">
              <div className="flex items-center justify-center mb-8">
                <AnimatePresence mode="wait">
                  {result ? (
                    <motion.div
                      key={result.roll}
                      initial={{ scale: 0, rotate: -180 }}
                      animate={{ scale: 1, rotate: 0 }}
                      className="text-center"
                    >
                      <div className="text-7xl font-mono font-black mb-3">{result.roll.toFixed(2)}</div>
                      <div className={`text-xl font-bold ${result.won ? "text-primary" : "text-destructive"}`}>
                        {result.won ? `WON +$${result.payout.toFixed(2)}` : `LOST -$${parseFloat(bet).toFixed(2)}`}
                      </div>
                      <div className="text-sm text-muted-foreground mt-1">
                        {direction === "over" ? `Roll &gt; ${target}` : `Roll &lt; ${target}`}
                      </div>
                    </motion.div>
                  ) : (
                    <div className="text-7xl text-muted-foreground/30 font-mono font-black">??.??</div>
                  )}
                </AnimatePresence>
              </div>

              <div className="space-y-2">
                <div className="relative h-8 flex items-center">
                  <div className="absolute left-0 right-0 h-2 bg-muted rounded-full overflow-hidden">
                    <div
                      className="h-full bg-primary/30 rounded-full transition-all"
                      style={{ width: `${direction === "under" ? target : 100 - target}%`, ...(direction === "over" ? { marginLeft: `${target}%` } : {}) }}
                    />
                  </div>
                  <div
                    className="absolute h-6 w-1 bg-primary rounded transition-all"
                    style={{ left: `${target}%` }}
                  />
                </div>
                <Slider
                  value={[target]}
                  onValueChange={([v]) => setTarget(v)}
                  min={2}
                  max={98}
                  step={1}
                  className="mt-2"
                />
                <div className="flex justify-between text-xs text-muted-foreground">
                  <span>0</span><span>{target}</span><span>100</span>
                </div>
              </div>
            </CardContent>
          </Card>

          <div className="grid grid-cols-3 gap-4">
            <Card>
              <CardContent className="pt-4 text-center">
                <div className="text-xs text-muted-foreground">Win Chance</div>
                <div className="text-xl font-mono font-bold">{winChance}%</div>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="pt-4 text-center">
                <div className="text-xs text-muted-foreground">Multiplier</div>
                <div className="text-xl font-mono font-bold text-primary">{multiplier}x</div>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="pt-4 text-center">
                <div className="text-xs text-muted-foreground">Profit</div>
                <div className="text-xl font-mono font-bold text-primary">
                  ${((parseFloat(bet) || 0) * parseFloat(multiplier) - (parseFloat(bet) || 0)).toFixed(2)}
                </div>
              </CardContent>
            </Card>
          </div>

          <Card>
            <CardHeader><CardTitle>Place Bet</CardTitle></CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-2 gap-3">
                {(["over", "under"] as const).map(d => (
                  <button
                    key={d}
                    onClick={() => setDirection(d)}
                    className={`py-3 rounded-lg border-2 font-bold capitalize transition-all ${direction === d ? "border-primary bg-primary/10 text-primary" : "border-border hover:border-border/80"}`}
                  >
                    Roll {d === "over" ? `> ${target}` : `< ${target}`}
                  </button>
                ))}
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

              <Button className="w-full font-bold" onClick={placeBet} disabled={loading}>
                {loading ? "Rolling..." : "Roll Dice"}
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
