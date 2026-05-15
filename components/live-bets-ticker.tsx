import { useEffect, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";

interface LiveBet {
  username: string;
  game: string;
  betAmount: number;
  payout: number;
  multiplier: number;
  outcome: string;
  createdAt: string;
}

export function LiveBetsTicker() {
  const [bets, setBets] = useState<LiveBet[]>([]);

  useEffect(() => {
    const protocol = window.location.protocol === "https:" ? "wss:" : "ws:";
    const wsUrl = `${protocol}//${window.location.host}/ws`;

    let ws: WebSocket;
    let reconnectTimer: ReturnType<typeof setTimeout>;

    function connect() {
      ws = new WebSocket(wsUrl);

      ws.onmessage = (event) => {
        try {
          const msg = JSON.parse(event.data);
          if (msg.type === "live_bet" && msg.data) {
            setBets(prev => [msg.data, ...prev].slice(0, 15));
          }
        } catch {
          // ignore parse errors
        }
      };

      ws.onclose = () => {
        reconnectTimer = setTimeout(connect, 3000);
      };

      ws.onerror = () => {
        ws.close();
      };
    }

    connect();

    return () => {
      clearTimeout(reconnectTimer);
      ws?.close();
    };
  }, []);

  if (bets.length === 0) return null;

  return (
    <div className="w-full overflow-hidden bg-card/80 border-b border-border py-2 flex items-center gap-2">
      <span className="text-xs text-muted-foreground px-3 shrink-0 font-semibold">LIVE</span>
      <div className="flex gap-3 overflow-hidden relative flex-1">
        <div className="flex gap-3 animate-[ticker_20s_linear_infinite] whitespace-nowrap">
          {bets.concat(bets).map((bet, i) => (
            <div
              key={i}
              className="flex items-center gap-2 bg-background/60 px-3 py-1 rounded-md border border-border/50 text-sm shrink-0"
            >
              <span className="font-bold text-primary capitalize">{bet.game}</span>
              <span className="text-muted-foreground">{bet.username}</span>
              <span className={bet.outcome === "win" ? "text-primary font-bold" : "text-destructive font-bold"}>
                {bet.outcome === "win" ? `+$${(bet.payout ?? 0).toFixed(2)}` : `-$${(bet.betAmount ?? 0).toFixed(2)}`}
              </span>
              {bet.multiplier > 0 && <span className="text-muted-foreground text-xs">{bet.multiplier.toFixed(2)}x</span>}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
