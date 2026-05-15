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

const SYMBOLS = ["🍒", "🍋", "🍊", "🍇", "⭐", "💎", "🔔", "7️⃣"];
const SYMBOL_NAMES: Record<string, string> = {
  "🍒": "Cherry", "🍋": "Lemon", "🍊": "Orange", "🍇": "Grape",
  "⭐": "Star", "💎": "Diamond", "🔔": "Bell", "7️⃣": "Seven"
};

export default function SlotsGame() {
  const { user, token } = useAuth();
  const { toast } = useToast();
  const [bet, setBet] = useState("100");
  const [loading, setLoading] = useState(false);
  const [spinning, setSpinning] = useState(false);
  const [reels, setReels] = useState(["❓", "❓", "❓"]);
  const [result, setResult] = useState<any>(null);

  async function spin() {
    if (!token) return toast({ title: "Login required", variant: "destructive" });
    const amount = parseFloat(bet);
    if (!amount || amount <= 0) return toast({ title: "Invalid bet", variant: "destructive" });

    setLoading(true);
    setSpinning(true);
    setResult(null);

    try {
      const res = await apiFetch<any>("/games/slots/bet", {
        method: "POST",
        body: JSON.stringify({ amount }),
      }, token);

      // Animate reels
      let ticks = 0;
      const maxTicks = 20;
      const interval = setInterval(() => {
        ticks++;
        if (ticks < maxTicks) {
          setReels([
            SYMBOLS[Math.floor(Math.random() * SYMBOLS.length)],
            SYMBOLS[Math.floor(Math.random() * SYMBOLS.length)],
            SYMBOLS[Math.floor(Math.random() * SYMBOLS.length)],
          ]);
        } else {
          clearInterval(interval);
          setReels(res.reels ?? ["❓", "❓", "❓"]);
          setSpinning(false);
          setResult(res);
        }
      }, 80);
    } catch (e: any) {
      setSpinning(false);
      toast({ title: "Spin failed", description: e.message, variant: "destructive" });
    } finally {
      setLoading(false);
    }
  }

  return (
    <Layout>
      <div className="container mx-auto px-4 py-8 max-w-md">
        <div className="flex items-center gap-3 mb-6">
          <Link href="/games" className="text-muted-foreground hover:text-foreground transition-colors text-sm">← Games</Link>
          <h1 className="text-3xl font-display font-bold text-primary">Slots</h1>
        </div>

        <div className="space-y-6">
          <Card className="overflow-hidden">
            <div className="bg-muted/50 p-6">
              <div className="flex gap-3 justify-center mb-6">
                {reels.map((symbol, i) => (
                  <motion.div
                    key={i}
                    animate={spinning ? { y: [0, -10, 10, -10, 10, 0] } : { y: 0 }}
                    transition={spinning ? { repeat: Infinity, duration: 0.3 } : {}}
                    className="w-20 h-24 bg-card border-2 border-border rounded-xl flex items-center justify-center text-4xl shadow-inner"
                  >
                    {symbol}
                  </motion.div>
                ))}
              </div>

              {result && !spinning && (
                <motion.div
                  initial={{ opacity: 0, scale: 0.8 }}
                  animate={{ opacity: 1, scale: 1 }}
                  className={`text-center py-3 rounded-lg ${result.won ? "bg-primary/20 border border-primary" : "bg-muted"}`}
                >
                  {result.won ? (
                    <div>
                      <div className="text-primary font-bold text-xl">🎉 WIN! +${result.payout.toFixed(2)}</div>
                      <div className="text-sm text-primary/70">{result.multiplier}x multiplier</div>
                    </div>
                  ) : (
                    <div className="text-muted-foreground">No win this time...</div>
                  )}
                </motion.div>
              )}
            </div>

            <CardContent className="pt-4 space-y-3">
              <div>
                <label className="text-xs text-muted-foreground mb-1 block">Bet Amount</label>
                <Input type="number" value={bet} onChange={e => setBet(e.target.value)} className="font-mono" />
                <div className="flex gap-1 mt-1">
                  {["10", "50", "100", "500"].map(v => (
                    <button key={v} onClick={() => setBet(v)} className="text-xs bg-muted px-2 py-1 rounded hover:bg-muted/80">{v}</button>
                  ))}
                </div>
              </div>

              <Button className="w-full font-bold text-lg py-6" onClick={spin} disabled={loading || spinning}>
                {spinning ? "Spinning..." : "🎰 Spin"}
              </Button>

              {user && <div className="text-center text-sm text-muted-foreground">Balance: <span className="font-mono text-primary">${user.balance.toFixed(2)}</span></div>}
              {!user && <p className="text-xs text-muted-foreground text-center"><Link href="/login" className="text-primary">Login</Link> to play</p>}
            </CardContent>
          </Card>

          <Card>
            <CardHeader><CardTitle className="text-sm">Paytable</CardTitle></CardHeader>
            <CardContent>
              <div className="grid grid-cols-2 gap-1 text-sm">
                {[["7️⃣7️⃣7️⃣", "50x"], ["💎💎💎", "25x"], ["🔔🔔🔔", "15x"], ["⭐⭐⭐", "10x"],
                  ["🍇🍇🍇", "6x"], ["🍊🍊🍊", "5x"], ["🍋🍋🍋", "4x"], ["🍒🍒🍒", "3x"]].map(([combo, mult]) => (
                  <div key={combo} className="flex justify-between">
                    <span className="font-mono">{combo}</span>
                    <span className="text-primary font-bold">{mult}</span>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </Layout>
  );
}
