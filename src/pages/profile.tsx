import { useState } from "react";
import { Layout } from "@/components/layout";
import { useAuth } from "@/hooks/use-auth";
import { useGetPlayerProfile, useGetTransactionHistory } from "@workspace/api-client-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { apiFetch } from "@/lib/api";
import { useToast } from "@/hooks/use-toast";
import { useLocation } from "wouter";

export default function Profile() {
  const { user, token, logout } = useAuth();
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const [verifyLoading, setVerifyLoading] = useState(false);
  const [verifyCode, setVerifyCode] = useState<string | null>(null);
  const [withdrawAmount, setWithdrawAmount] = useState("");
  const [withdrawLoading, setWithdrawLoading] = useState(false);

  const { data: profile, isLoading } = useGetPlayerProfile({ axios: { headers: { Authorization: `Bearer ${token}` } } });
  const { data: txHistory } = useGetTransactionHistory({}, { axios: { headers: { Authorization: `Bearer ${token}` } } });

  if (!user) {
    setLocation("/login");
    return null;
  }

  async function handleGenerateVerifyCode() {
    setVerifyLoading(true);
    try {
      const res = await apiFetch<{ code: string; expiresAt: string }>("/verify/generate", { method: "POST" }, token);
      setVerifyCode(res.code);
      toast({ title: "Verification code generated!", description: `Enter code ${res.code} on your Minecraft server with /gamble verify` });
    } catch (e: any) {
      toast({ title: "Error", description: e.message, variant: "destructive" });
    } finally {
      setVerifyLoading(false);
    }
  }

  async function handleWithdraw() {
    const amount = parseFloat(withdrawAmount);
    if (!amount || amount <= 0) return;
    setWithdrawLoading(true);
    try {
      await apiFetch("/transactions/withdraw", { method: "POST", body: JSON.stringify({ amount }) }, token);
      toast({ title: "Withdrawal requested!", description: "It will be processed to your Minecraft account shortly." });
      setWithdrawAmount("");
    } catch (e: any) {
      toast({ title: "Withdrawal failed", description: e.message, variant: "destructive" });
    } finally {
      setWithdrawLoading(false);
    }
  }

  const stats = (profile as any)?.stats;
  const recentBets = (profile as any)?.recentBets ?? [];

  return (
    <Layout>
      <div className="container mx-auto px-4 py-12 max-w-4xl">
        <div className="flex items-center justify-between mb-8">
          <div>
            <h1 className="text-4xl font-display font-bold text-primary">{user.username}</h1>
            <p className="text-muted-foreground">{user.email}</p>
          </div>
          {user.role === "admin" && (
            <Button variant="outline" onClick={() => setLocation("/admin")}>Admin Dashboard</Button>
          )}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
          <Card>
            <CardHeader className="pb-2"><CardTitle className="text-sm text-muted-foreground">Balance</CardTitle></CardHeader>
            <CardContent><div className="text-3xl font-mono font-bold text-primary">${user.balance.toFixed(2)}</div></CardContent>
          </Card>
          <Card>
            <CardHeader className="pb-2"><CardTitle className="text-sm text-muted-foreground">Total Wagered</CardTitle></CardHeader>
            <CardContent>
              {isLoading ? <Skeleton className="h-8 w-24" /> : <div className="text-3xl font-mono font-bold">${(stats?.totalWagered ?? 0).toFixed(2)}</div>}
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="pb-2"><CardTitle className="text-sm text-muted-foreground">Win Rate</CardTitle></CardHeader>
            <CardContent>
              {isLoading ? <Skeleton className="h-8 w-24" /> : (
                <div className="text-3xl font-mono font-bold">
                  {stats?.totalBets ? ((stats.wins / stats.totalBets) * 100).toFixed(1) : "0.0"}%
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-8">
          <Card>
            <CardHeader><CardTitle>Minecraft Account</CardTitle></CardHeader>
            <CardContent className="space-y-4">
              {user.minecraftUsername ? (
                <div className="flex items-center gap-2">
                  <Badge variant="default" className="bg-primary text-primary-foreground">Linked</Badge>
                  <span className="font-mono">{user.minecraftUsername}</span>
                </div>
              ) : (
                <p className="text-muted-foreground text-sm">Link your Minecraft account to deposit and withdraw.</p>
              )}
              {verifyCode && (
                <div className="bg-muted p-4 rounded-lg">
                  <p className="text-sm text-muted-foreground mb-1">Verification code:</p>
                  <p className="text-3xl font-mono font-bold text-primary tracking-widest">{verifyCode}</p>
                  <p className="text-xs text-muted-foreground mt-2">Run <code className="bg-background px-1 py-0.5 rounded">/gamble verify</code> on your Minecraft server, then enter this code at <a href="/verify" className="text-primary underline">/verify</a></p>
                </div>
              )}
              <Button onClick={handleGenerateVerifyCode} disabled={verifyLoading} variant="outline" className="w-full">
                {verifyLoading ? "Generating..." : verifyCode ? "Generate New Code" : "Link Minecraft Account"}
              </Button>
            </CardContent>
          </Card>

          <Card>
            <CardHeader><CardTitle>Withdraw to Minecraft</CardTitle></CardHeader>
            <CardContent className="space-y-4">
              <p className="text-sm text-muted-foreground">Convert your website balance to in-game coins.</p>
              <div className="flex gap-2">
                <input
                  type="number"
                  value={withdrawAmount}
                  onChange={e => setWithdrawAmount(e.target.value)}
                  placeholder="Amount"
                  className="flex-1 bg-muted border border-border rounded-md px-3 py-2 text-sm focus:outline-none focus:ring-1 focus:ring-primary"
                />
                <Button onClick={handleWithdraw} disabled={withdrawLoading || !user.minecraftUsername}>
                  {withdrawLoading ? "..." : "Withdraw"}
                </Button>
              </div>
              {!user.minecraftUsername && (
                <p className="text-xs text-destructive">Link your Minecraft account first.</p>
              )}
            </CardContent>
          </Card>
        </div>

        <Card>
          <CardHeader><CardTitle>Recent Bets</CardTitle></CardHeader>
          <CardContent>
            {recentBets.length === 0 ? (
              <p className="text-muted-foreground text-sm">No bets yet. Start playing!</p>
            ) : (
              <div className="space-y-2">
                {recentBets.map((bet: any) => (
                  <div key={bet.id} className="flex items-center justify-between py-2 border-b border-border last:border-0">
                    <div className="flex items-center gap-3">
                      <Badge variant="outline" className="capitalize">{bet.game}</Badge>
                      <span className="text-sm text-muted-foreground">${parseFloat(bet.betAmount).toFixed(2)}</span>
                    </div>
                    <div className={`font-mono font-bold ${bet.outcome === "win" ? "text-primary" : "text-destructive"}`}>
                      {bet.outcome === "win" ? `+$${parseFloat(bet.payout).toFixed(2)}` : `-$${parseFloat(bet.betAmount).toFixed(2)}`}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </Layout>
  );
}
