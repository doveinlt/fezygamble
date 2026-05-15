import { useState } from "react";
import { Layout } from "@/components/layout";
import { useAuth } from "@/hooks/use-auth";
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";
import { apiFetch } from "@/lib/api";
import { Link, useLocation } from "wouter";

export default function Verify() {
  const { user, token, login } = useAuth();
  const { toast } = useToast();
  const [, setLocation] = useLocation();
  const [code, setCode] = useState<string | null>(null);
  const [expiresAt, setExpiresAt] = useState<string | null>(null);
  const [generating, setGenerating] = useState(false);
  const [copied, setCopied] = useState(false);
  const [checking, setChecking] = useState(false);

  if (!user) {
    return (
      <Layout>
        <div className="flex items-center justify-center min-h-[calc(100vh-64px)]">
          <Card className="w-full max-w-md">
            <CardHeader>
              <CardTitle className="text-primary font-display">Link Minecraft Account</CardTitle>
              <CardDescription>You must be logged in to link your Minecraft account.</CardDescription>
            </CardHeader>
            <CardContent className="flex gap-3">
              <Link href="/login"><Button>Login</Button></Link>
              <Link href="/register"><Button variant="outline">Register</Button></Link>
            </CardContent>
          </Card>
        </div>
      </Layout>
    );
  }

  async function generateCode() {
    setGenerating(true);
    setCopied(false);
    try {
      const data = await apiFetch("/verify/generate", { method: "POST" }, token);
      setCode(data.code);
      setExpiresAt(data.expiresAt);
    } catch (e: any) {
      toast({ title: "Failed to generate code", description: e.message, variant: "destructive" });
    } finally {
      setGenerating(false);
    }
  }

  function copyCode() {
    if (!code) return;
    navigator.clipboard.writeText(code).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    });
  }

  async function checkLinked() {
    setChecking(true);
    try {
      const freshUser = await apiFetch("/auth/me", {}, token);
      if (freshUser.minecraftUsername) {
        login(token!, freshUser);
        toast({ title: "Account linked!", description: `Linked to Minecraft user: ${freshUser.minecraftUsername}` });
        setLocation("/profile");
      } else {
        toast({ title: "Not linked yet", description: "Make sure you typed /gamble verify " + (code ?? "<code>") + " in Minecraft.", variant: "destructive" });
      }
    } catch (e: any) {
      toast({ title: "Error checking status", description: e.message, variant: "destructive" });
    } finally {
      setChecking(false);
    }
  }

  const minutesLeft = expiresAt
    ? Math.max(0, Math.round((new Date(expiresAt).getTime() - Date.now()) / 60000))
    : null;

  return (
    <Layout>
      <div className="flex items-center justify-center min-h-[calc(100vh-64px)] py-8">
        <Card className="w-full max-w-lg">
          <CardHeader>
            <CardTitle className="text-2xl font-display text-primary">Link Minecraft Account</CardTitle>
            <CardDescription>
              {user.minecraftUsername
                ? <>Currently linked to <span className="text-primary font-semibold">{user.minecraftUsername}</span>. Generate a new code to re-link.</>
                : "Connect your Minecraft account so you can deposit and withdraw coins."}
            </CardDescription>
          </CardHeader>

          <CardContent className="space-y-6">
            {/* Steps */}
            <div className="space-y-3">
              <Step n={1} title="Generate a code" desc="Click the button below to get a unique verification code." />
              <Step n={2} title="Open Minecraft" desc="Join your server that has the GambleFezy plugin installed." />
              <Step
                n={3}
                title={<>Type <code className="bg-muted px-1.5 py-0.5 rounded text-primary font-mono">/gamble verify &lt;code&gt;</code></>}
                desc="Replace <code> with the number shown below. Your account links instantly."
              />
            </div>

            {/* Code box */}
            {code ? (
              <div className="border border-primary/40 bg-primary/5 rounded-xl p-5 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs text-muted-foreground font-medium uppercase tracking-wider">Your Code</span>
                  {minutesLeft !== null && (
                    <span className="text-xs text-muted-foreground">Expires in ~{minutesLeft} min</span>
                  )}
                </div>

                {/* The code */}
                <div className="flex items-center gap-3">
                  <div className="flex-1 bg-background border border-border rounded-lg px-5 py-4 text-center font-mono text-4xl font-bold tracking-[0.3em] text-primary select-all">
                    {code}
                  </div>
                  <Button variant="outline" size="sm" onClick={copyCode} className="flex-shrink-0 px-4 h-14">
                    {copied ? "✓ Copied" : "Copy"}
                  </Button>
                </div>

                {/* Command to type */}
                <div className="bg-muted rounded-lg px-4 py-3">
                  <p className="text-xs text-muted-foreground mb-1">Type this in Minecraft chat:</p>
                  <p className="font-mono text-sm text-foreground select-all">
                    /gamble verify {code}
                  </p>
                </div>

                {/* Actions */}
                <div className="flex gap-2 pt-1">
                  <Button className="flex-1" onClick={checkLinked} disabled={checking}>
                    {checking ? "Checking..." : "I've linked it — Check Status"}
                  </Button>
                  <Button variant="outline" onClick={generateCode} disabled={generating} className="flex-shrink-0">
                    New Code
                  </Button>
                </div>
              </div>
            ) : (
              <Button className="w-full h-12 text-base font-bold" onClick={generateCode} disabled={generating}>
                {generating ? "Generating..." : "Generate Verification Code"}
              </Button>
            )}

            {user.minecraftUsername && (
              <div className="bg-primary/10 border border-primary/30 rounded-lg px-4 py-3 flex items-center gap-3">
                <span className="text-primary text-lg">✓</span>
                <div>
                  <p className="text-sm font-medium text-primary">Currently linked</p>
                  <p className="text-xs text-muted-foreground">Minecraft: <strong>{user.minecraftUsername}</strong></p>
                </div>
                <Button variant="ghost" size="sm" className="ml-auto" onClick={() => setLocation("/profile")}>
                  Profile
                </Button>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </Layout>
  );
}

function Step({ n, title, desc }: { n: number; title: React.ReactNode; desc: React.ReactNode }) {
  return (
    <div className="flex items-start gap-3 bg-muted/50 border border-border/50 rounded-lg px-4 py-3">
      <div className="w-6 h-6 bg-primary text-primary-foreground rounded-full flex items-center justify-center text-xs font-bold flex-shrink-0 mt-0.5">
        {n}
      </div>
      <div>
        <p className="text-sm font-medium">{title}</p>
        <p className="text-xs text-muted-foreground mt-0.5">{desc}</p>
      </div>
    </div>
  );
}
