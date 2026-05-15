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

const BET_TYPES = [
  { id: "red", label: "Red", color: "bg-red-600 text-white", payout: "2x" },
  { id: "black", label: "Black", color: "bg-zinc-900 text-white border border-zinc-700", payout: "2x" },
  { id: "green", label: "0 Green", color: "bg-emerald-600 text-white", payout: "36x" },
  { id: "even", label: "Even", color: "bg-muted text-foreground", payout: "2x" },
  { id: "odd", label: "Odd", color: "bg-muted text-foreground", payout: "2x" },
];

const RED_NUMBERS = [1,3,5,7,9,12,14,16,18,19,21,23,25,27,30,32,34,36];

export default function RouletteGame() {
  const { user, token } = useAuth();
  const { toast } = useToast();
  const [bet, setBet] = useState("100");
  const [betType, setBetType] = useState("red");
  const [betValue, setBetValue] = useState("");
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<any>(null);
  const [spinning, setSpinning] = useState(false);

  async function placeBet() {
    if (!token) return toast({ title: "Login required", variant: "destructive" });
    const amount = parseFloat(bet);
    if (!amount || amount <= 0) return toast({ title: "Invalid bet", variant: "destructive" });

    setLoading(true);
    setResult(null);
    setSpinning(true);

    try {
      const res = await apiFetch<any>("/games/roulette/bet", {
        method: "POST",
        body: JSON.stringify({ amount, betType, betValue: betType === "number" ? betValue : undefined }),
      }, token);

      setTimeout(() => {
        setSpinning(false);
        setResult(res);
      }, 1500);
    } catch (e: any) {
      setSpinning(false);
      toast({ title: "Bet failed", description: e.message, variant: "destructive" });
    } finally {
      setLoading(false);
    }
  }

  const getNumberColor = (n: number) => {
    if (n === 0) return "bg-emerald-600";
    return RED_NUMBERS.includes(n) ? "bg-red-600" : "bg-zinc-800";
  };

  return (
    <Layout>
      <div className="container mx-auto px-4 py-8 max-w-3xl">
        <div className="flex items-center gap-3 mb-6">
          <Link href="/games" className="text-muted-foreground hover:text-foreground transition-colors text-sm">← Games</Link>
          <h1 className="text-3xl font-display font-bold text-primary">Roulette</h1>
        </div>

        <div className="space-y-6">
          <Card>
            <CardContent className="flex flex-col items-center justify-center py-12 gap-6">
              <motion.div
                className="w-32 h-32 rounded-full border-4 border-primary flex items-center justify-center text-4xl font-mono font-black bg-muted"
                animate={{ rotate: spinning ? 720 : 0 }}
                transition={{ duration: 1.5, ease: "easeOut" }}
              >
                {spinning ? "?" : result ? (
                  <span className={result.number === 0 ? "text-emerald-400" : RED_NUMBERS.includes(result.number) ? "text-red-400" : "text-white"}>
                    {result.number}
                  </span>
                ) : "?"}
              </motion.div>

              <AnimatePresence>
                {result && !spinning && (
                  <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="text-center">
                    <div className={`text-2xl font-bold ${result.won ? "text-primary" : "text-destructive"}`}>
                      {result.won ? `WON +$${result.payout.toFixed(2)}` : `LOST -$${parseFloat(bet).toFixed(2)}`}
                    </div>
                    <div className="text-sm text-muted-foreground capitalize mt-1">
                      {result.number} — {result.color}
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </CardContent>
          </Card>

          <Card>
            <CardHeader><CardTitle>Place Bet</CardTitle></CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-3 md:grid-cols-5 gap-2">
                {BET_TYPES.map(bt => (
                  <button
                    key={bt.id}
                    onClick={() => setBetType(bt.id)}
                    className={`py-3 rounded-lg font-bold text-sm transition-all ${bt.color} ${betType === bt.id ? "ring-2 ring-primary ring-offset-2 ring-offset-card scale-105" : ""}`}
                  >
                    {bt.label}
                    <div className="text-xs opacity-70">{bt.payout}</div>
                  </button>
                ))}
              </div>

              <div className="flex items-center gap-2">
                <button
                  onClick={() => setBetType("number")}
                  className={`py-2 px-3 rounded-lg border font-bold text-sm transition-all ${betType === "number" ? "border-primary bg-primary/10 text-primary" : "border-border"}`}
                >
                  Number (36x)
                </button>
                {betType === "number" && (
                  <Input
                    type="number"
                    min="0"
                    max="36"
                    value={betValue}
                    onChange={e => setBetValue(e.target.value)}
                    placeholder="0-36"
                    className="w-24 font-mono"
                  />
                )}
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

              <Button className="w-full font-bold" onClick={placeBet} disabled={loading || spinning}>
                {loading || spinning ? "Spinning..." : "Place Bet"}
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
