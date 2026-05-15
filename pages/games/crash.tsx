import { useState, useEffect, useRef } from "react";
import { Layout } from "@/components/layout";
import { useAuth } from "@/hooks/use-auth";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useToast } from "@/hooks/use-toast";
import { apiFetch } from "@/lib/api";
import { LiveBetsTicker } from "@/components/live-bets-ticker";
import { motion } from "framer-motion";
import { Link } from "wouter";

type Phase = "idle" | "betting" | "flying" | "crashed" | "won";

export default function CrashGame() {
  const { user, token } = useAuth();
  const { toast } = useToast();
  const [bet, setBet] = useState("100");
  const [autoCashout, setAutoCashout] = useState("2.00");
  const [phase, setPhase] = useState<Phase>("idle");
  const [multiplier, setMultiplier] = useState(1.0);
  const [crashPoint, setCrashPoint] = useState<number | null>(null);
  const [payout, setPayout] = useState<number | null>(null);
  const [serverSeed, setServerSeed] = useState("");
  const [result, setResult] = useState<any>(null);
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => () => { if (intervalRef.current) clearInterval(intervalRef.current); }, []);

  async function placeBet() {
    if (!token) return toast({ title: "Login required", variant: "destructive" });
    const amount = parseFloat(bet);
    const cashout = parseFloat(autoCashout);
    if (!amount || amount <= 0) return toast({ title: "Invalid bet", variant: "destructive" });

    setPhase("betting");
    setMultiplier(1.0);
    setCrashPoint(null);
    setPayout(null);
    setResult(null);

    try {
      const res = await apiFetch<any>("/games/crash/bet", {
        method: "POST",
        body: JSON.stringify({ amount, autoCashout: cashout }),
      }, token);

      setResult(res);
      setCrashPoint(res.crashPoint);
      setServerSeed(res.serverSeed);

      setPhase("flying");
      let current = 1.0;
      const target = res.crashPoint;

      intervalRef.current = setInterval(() => {
        current += current * 0.03;
        if (current >= target) {
          current = target;
          clearInterval(intervalRef.current!);
          setMultiplier(current);
          if (res.won) {
            setPayout(res.payout);
            setPhase("won");
          } else {
            setPhase("crashed");
          }
        } else {
          setMultiplier(current);
        }
      }, 50);
    } catch (e: any) {
      toast({ title: "Bet failed", description: e.message, variant: "destructive" });
      setPhase("idle");
    }
  }

  const isFlying = phase === "flying";
  const isCrashed = phase === "crashed";
  const isWon = phase === "won";

  return (
    <Layout>
      <LiveBetsTicker />
      <div className="container mx-auto px-4 py-8 max-w-4xl">
        <div className="flex items-center gap-3 mb-6">
          <Link href="/games" className="text-muted-foreground hover:text-foreground transition-colors text-sm">← Games</Link>
          <h1 className="text-3xl font-display font-bold text-primary">Crash</h1>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="md:col-span-2">
            <Card className="overflow-hidden">
              <div className="relative h-64 bg-muted flex items-center justify-center">
                <motion.div
                  className={`text-7xl font-mono font-black ${isCrashed ? "text-destructive" : isWon ? "text-primary" : "text-foreground"}`}
                  animate={{ scale: isFlying ? [1, 1.02, 1] : 1 }}
                  transition={{ repeat: isFlying ? Infinity : 0, duration: 0.5 }}
                >
                  {multiplier.toFixed(2)}x
                </motion.div>
                {isCrashed && (
                  <div className="absolute inset-0 flex items-end justify-center pb-4">
                    <span className="text-destructive font-bold text-lg">CRASHED @ {crashPoint?.toFixed(2)}x</span>
                  </div>
                )}
                {isWon && (
                  <div className="absolute inset-0 flex items-end justify-center pb-4">
                    <span className="text-primary font-bold text-lg">WON +${payout?.toFixed(2)}</span>
                  </div>
                )}
              </div>
              {result && (
                <CardContent className="pt-4 text-xs text-muted-foreground">
                  <span>Server seed: <code className="font-mono">{serverSeed.slice(0, 16)}...</code></span>
                </CardContent>
              )}
            </Card>
          </div>

          <div className="space-y-4">
            <Card>
              <CardHeader><CardTitle className="text-sm">Place Bet</CardTitle></CardHeader>
              <CardContent className="space-y-3">
                <div>
                  <label className="text-xs text-muted-foreground mb-1 block">Bet Amount</label>
                  <div className="flex gap-2">
                    <Input type="number" value={bet} onChange={e => setBet(e.target.value)} className="font-mono" />
                  </div>
                  <div className="flex gap-1 mt-1">
                    {["10", "50", "100", "500"].map(v => (
                      <button key={v} onClick={() => setBet(v)} className="text-xs bg-muted px-2 py-1 rounded hover:bg-muted/80">{v}</button>
                    ))}
                  </div>
                </div>
                <div>
                  <label className="text-xs text-muted-foreground mb-1 block">Auto Cashout at</label>
                  <Input type="number" step="0.01" min="1.01" value={autoCashout} onChange={e => setAutoCashout(e.target.value)} className="font-mono" />
                </div>
                <Button
                  className="w-full font-bold"
                  onClick={placeBet}
                  disabled={phase === "betting" || phase === "flying"}
                >
                  {phase === "betting" ? "Placing bet..." : phase === "flying" ? `${multiplier.toFixed(2)}x...` : "Bet"}
                </Button>
                {!user && <p className="text-xs text-muted-foreground text-center"><Link href="/login" className="text-primary">Login</Link> to play</p>}
              </CardContent>
            </Card>

            {user && (
              <Card>
                <CardContent className="pt-4">
                  <div className="text-xs text-muted-foreground">Balance</div>
                  <div className="text-xl font-mono font-bold text-primary">${user.balance.toFixed(2)}</div>
                </CardContent>
              </Card>
            )}
          </div>
        </div>
      </div>
    </Layout>
  );
}
