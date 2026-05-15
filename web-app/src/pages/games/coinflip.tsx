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

export default function CoinflipGame() {
  const { user, token } = useAuth();
  const { toast } = useToast();
  const [bet, setBet] = useState("100");
  const [side, setSide] = useState<"heads" | "tails">("heads");
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<any>(null);
  const [flipping, setFlipping] = useState(false);

  async function placeBet() {
    if (!token) return toast({ title: "Login required", variant: "destructive" });
    const amount = parseFloat(bet);
    if (!amount || amount <= 0) return toast({ title: "Invalid bet", variant: "destructive" });

    setLoading(true);
    setResult(null);
    setFlipping(true);

    try {
      const res = await apiFetch<any>("/games/coinflip/bet", {
        method: "POST",
        body: JSON.stringify({ amount, side }),
      }, token);

      setTimeout(() => {
        setFlipping(false);
        setResult(res);
      }, 1000);
    } catch (e: any) {
      setFlipping(false);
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
          <h1 className="text-3xl font-display font-bold text-primary">Coinflip</h1>
        </div>

        <div className="space-y-6">
          <Card>
            <CardContent className="flex items-center justify-center py-16">
              <AnimatePresence mode="wait">
                {flipping ? (
                  <motion.div
                    key="flipping"
                    animate={{ rotateY: 720 }}
                    transition={{ duration: 1, ease: "easeInOut" }}
                    className="text-8xl"
                  >
                    🪙
                  </motion.div>
                ) : result ? (
                  <motion.div
                    key="result"
                    initial={{ scale: 0 }}
                    animate={{ scale: 1 }}
                    className="text-center"
                  >
                    <div className="text-8xl mb-4">{result.result === "heads" ? "🦅" : "🦁"}</div>
                    <div className={`text-2xl font-bold ${result.won ? "text-primary" : "text-destructive"}`}>
                      {result.won ? `+$${result.payout.toFixed(2)}` : `-$${parseFloat(bet).toFixed(2)}`}
                    </div>
                    <div className="text-muted-foreground capitalize mt-1">{result.result}</div>
                  </motion.div>
                ) : (
                  <motion.div key="idle" className="text-8xl">🪙</motion.div>
                )}
              </AnimatePresence>
            </CardContent>
          </Card>

          <Card>
            <CardHeader><CardTitle>Place Bet</CardTitle></CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-2 gap-3">
                {(["heads", "tails"] as const).map(s => (
                  <button
                    key={s}
                    onClick={() => setSide(s)}
                    className={`py-4 rounded-lg border-2 font-bold capitalize transition-all ${side === s ? "border-primary bg-primary/10 text-primary" : "border-border hover:border-border/80"}`}
                  >
                    {s === "heads" ? "🦅 Heads" : "🦁 Tails"}
                  </button>
                ))}
              </div>

              <div>
                <label className="text-xs text-muted-foreground mb-1 block">Bet Amount</label>
                <Input type="number" value={bet} onChange={e => setBet(e.target.value)} className="font-mono" />
                <div className="flex gap-1 mt-1">
                  {["10", "50", "100", "500", "1000"].map(v => (
                    <button key={v} onClick={() => setBet(v)} className="text-xs bg-muted px-2 py-1 rounded hover:bg-muted/80">{v}</button>
                  ))}
                </div>
              </div>

              <Button className="w-full font-bold" onClick={placeBet} disabled={loading || flipping}>
                {loading || flipping ? "Flipping..." : "Flip Coin"}
              </Button>

              {user && (
                <div className="text-center text-sm text-muted-foreground">Balance: <span className="font-mono text-primary">${user.balance.toFixed(2)}</span></div>
              )}
              {!user && <p className="text-xs text-muted-foreground text-center"><Link href="/login" className="text-primary">Login</Link> to play</p>}
            </CardContent>
          </Card>
        </div>
      </div>
    </Layout>
  );
}
