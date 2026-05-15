import { useState } from "react";
import { useLocation } from "wouter";
import { Layout } from "@/components/layout";
import { useAuth } from "@/hooks/use-auth";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Input } from "@/components/ui/input";
import { useToast } from "@/hooks/use-toast";
import { apiFetch } from "@/lib/api";
import { useAdminGetStats, useAdminGetUsers, useAdminGetWithdrawals, useAdminGetRtp } from "@workspace/api-client-react";

type Tab = "overview" | "users" | "withdrawals" | "rtp";

export default function Admin() {
  const { user, token } = useAuth();
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const [tab, setTab] = useState<Tab>("overview");
  const [search, setSearch] = useState("");
  const [rtpEdits, setRtpEdits] = useState<Record<string, string>>({});

  if (!user) { setLocation("/login"); return null; }
  if (user.role !== "admin") { setLocation("/"); return null; }

  const headers = { Authorization: `Bearer ${token}` };
  const { data: statsData, isLoading: statsLoading } = useAdminGetStats({ axios: { headers } });
  const { data: usersData, isLoading: usersLoading } = useAdminGetUsers({ limit: 50, offset: 0 }, { axios: { headers } });
  const { data: withdrawalsData, isLoading: wdLoading } = useAdminGetWithdrawals({ axios: { headers } });
  const { data: rtpData, isLoading: rtpLoading } = useAdminGetRtp({ axios: { headers } });

  const stats = statsData as any;
  const users = (usersData as any)?.users ?? [];
  const withdrawals = (withdrawalsData as any) ?? [];
  const rtpSettings = (rtpData as any) ?? [];

  const filteredUsers = users.filter((u: any) =>
    u.username.toLowerCase().includes(search.toLowerCase()) ||
    u.email.toLowerCase().includes(search.toLowerCase())
  );

  async function banUser(userId: number, reason = "Admin ban") {
    try {
      await apiFetch(`/admin/users/${userId}/ban`, { method: "POST", body: JSON.stringify({ reason }) }, token);
      toast({ title: "User banned" });
    } catch (e: any) {
      toast({ title: "Error", description: e.message, variant: "destructive" });
    }
  }

  async function approveWithdrawal(txId: number) {
    try {
      await apiFetch(`/admin/withdrawals/${txId}/approve`, { method: "POST" }, token);
      toast({ title: "Withdrawal approved", description: "The plugin will process it within 30 seconds." });
    } catch (e: any) {
      toast({ title: "Error", description: e.message, variant: "destructive" });
    }
  }

  async function saveRtp(game: string) {
    const rtp = parseFloat(rtpEdits[game] ?? "");
    if (!rtp || rtp < 1 || rtp > 100) {
      toast({ title: "Invalid RTP", description: "Must be between 1 and 100", variant: "destructive" });
      return;
    }
    try {
      await apiFetch("/admin/rtp", { method: "PATCH", body: JSON.stringify({ game, rtp }) }, token);
      toast({ title: "RTP updated", description: `${game} RTP set to ${rtp}%` });
    } catch (e: any) {
      toast({ title: "Error", description: e.message, variant: "destructive" });
    }
  }

  const TABS: { id: Tab; label: string }[] = [
    { id: "overview", label: "Overview" },
    { id: "users", label: "Users" },
    { id: "withdrawals", label: "Withdrawals" },
    { id: "rtp", label: "RTP Settings" },
  ];

  return (
    <Layout>
      <div className="container mx-auto px-4 py-8">
        <div className="mb-6">
          <h1 className="text-3xl font-display font-bold text-primary">Admin Dashboard</h1>
          <p className="text-muted-foreground">Manage GambleFezy platform</p>
        </div>

        <div className="flex gap-2 mb-6 border-b border-border">
          {TABS.map(t => (
            <button
              key={t.id}
              onClick={() => setTab(t.id)}
              className={`px-4 py-2 text-sm font-medium transition-colors border-b-2 -mb-px ${tab === t.id ? "border-primary text-primary" : "border-transparent text-muted-foreground hover:text-foreground"}`}
            >
              {t.label}
            </button>
          ))}
        </div>

        {tab === "overview" && (
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            {statsLoading ? Array.from({ length: 8 }).map((_, i) => <Skeleton key={i} className="h-24" />) : (
              <>
                {[
                  { label: "Total Users", value: stats?.totalUsers ?? 0 },
                  { label: "Total Bets", value: stats?.totalBets ?? 0 },
                  { label: "Total Wagered", value: `$${parseFloat(stats?.totalWagered ?? 0).toFixed(0)}` },
                  { label: "House Profit", value: `$${parseFloat(stats?.houseProfit ?? 0).toFixed(0)}` },
                  { label: "Active Today", value: stats?.activeToday ?? 0 },
                  { label: "Deposits Today", value: `$${parseFloat(stats?.depositsToday ?? 0).toFixed(0)}` },
                  { label: "Pending Withdrawals", value: stats?.pendingWithdrawals ?? 0 },
                  { label: "Banned Users", value: stats?.bannedUsers ?? 0 },
                ].map(item => (
                  <Card key={item.label}>
                    <CardHeader className="pb-1"><CardTitle className="text-xs text-muted-foreground">{item.label}</CardTitle></CardHeader>
                    <CardContent><div className="text-2xl font-mono font-bold">{item.value}</div></CardContent>
                  </Card>
                ))}
              </>
            )}
          </div>
        )}

        {tab === "users" && (
          <div className="space-y-4">
            <Input placeholder="Search users..." value={search} onChange={e => setSearch(e.target.value)} className="max-w-xs" />
            <Card>
              <CardContent className="p-0">
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="border-b border-border bg-muted/50">
                        <th className="text-left p-3 font-medium">User</th>
                        <th className="text-left p-3 font-medium">Balance</th>
                        <th className="text-left p-3 font-medium">Minecraft</th>
                        <th className="text-left p-3 font-medium">Status</th>
                        <th className="text-left p-3 font-medium">Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {usersLoading ? (
                        <tr><td colSpan={5} className="p-4 text-center text-muted-foreground">Loading...</td></tr>
                      ) : filteredUsers.map((u: any) => (
                        <tr key={u.id} className="border-b border-border/50 hover:bg-muted/30 transition-colors">
                          <td className="p-3">
                            <div className="font-medium">{u.username}</div>
                            <div className="text-xs text-muted-foreground">{u.email}</div>
                          </td>
                          <td className="p-3 font-mono">${parseFloat(u.balance).toFixed(2)}</td>
                          <td className="p-3 font-mono text-xs">{u.minecraftUsername ?? "—"}</td>
                          <td className="p-3">
                            {u.banned ? <Badge variant="destructive">Banned</Badge> :
                             u.role === "admin" ? <Badge className="bg-primary text-primary-foreground">Admin</Badge> :
                             <Badge variant="outline">Active</Badge>}
                          </td>
                          <td className="p-3">
                            {!u.banned && u.role !== "admin" && (
                              <Button size="sm" variant="destructive" onClick={() => banUser(u.id)}>Ban</Button>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </CardContent>
            </Card>
          </div>
        )}

        {tab === "withdrawals" && (
          <Card>
            <CardContent className="p-0">
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-border bg-muted/50">
                      <th className="text-left p-3 font-medium">ID</th>
                      <th className="text-left p-3 font-medium">Player</th>
                      <th className="text-left p-3 font-medium">Amount</th>
                      <th className="text-left p-3 font-medium">Status</th>
                      <th className="text-left p-3 font-medium">Date</th>
                      <th className="text-left p-3 font-medium">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {wdLoading ? (
                      <tr><td colSpan={6} className="p-4 text-center text-muted-foreground">Loading...</td></tr>
                    ) : withdrawals.length === 0 ? (
                      <tr><td colSpan={6} className="p-4 text-center text-muted-foreground">No withdrawals</td></tr>
                    ) : withdrawals.map((w: any) => (
                      <tr key={w.id} className="border-b border-border/50 hover:bg-muted/30 transition-colors">
                        <td className="p-3 font-mono text-xs">#{w.id}</td>
                        <td className="p-3">{w.username}</td>
                        <td className="p-3 font-mono font-bold text-primary">${parseFloat(w.amount).toFixed(2)}</td>
                        <td className="p-3">
                          <Badge variant={w.status === "completed" ? "default" : w.status === "approved" ? "outline" : "secondary"}>
                            {w.status}
                          </Badge>
                        </td>
                        <td className="p-3 text-muted-foreground text-xs">{new Date(w.createdAt).toLocaleDateString()}</td>
                        <td className="p-3">
                          {w.status === "pending" && (
                            <Button size="sm" onClick={() => approveWithdrawal(w.id)}>Approve</Button>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </CardContent>
          </Card>
        )}

        {tab === "rtp" && (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {rtpLoading ? Array.from({ length: 9 }).map((_, i) => <Skeleton key={i} className="h-24" />) : (
              rtpSettings.map((setting: any) => (
                <Card key={setting.game}>
                  <CardHeader className="pb-2">
                    <CardTitle className="capitalize">{setting.game}</CardTitle>
                  </CardHeader>
                  <CardContent className="flex gap-2">
                    <Input
                      type="number"
                      min="1"
                      max="100"
                      step="0.5"
                      defaultValue={parseFloat(setting.rtp).toFixed(1)}
                      onChange={e => setRtpEdits(prev => ({ ...prev, [setting.game]: e.target.value }))}
                      className="flex-1 font-mono"
                    />
                    <Button size="sm" onClick={() => saveRtp(setting.game)}>Save</Button>
                  </CardContent>
                </Card>
              ))
            )}
          </div>
        )}
      </div>
    </Layout>
  );
}
