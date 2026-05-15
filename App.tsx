import { Switch, Route, Router as WouterRouter } from "wouter";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { AuthProvider } from "@/hooks/use-auth";
import NotFound from "@/pages/not-found";
import Home from "@/pages/home";
import Login from "@/pages/login";
import Register from "@/pages/register";
import Games from "@/pages/games/index";
import CrashGame from "@/pages/games/crash";
import CoinflipGame from "@/pages/games/coinflip";
import DiceGame from "@/pages/games/dice";
import RouletteGame from "@/pages/games/roulette";
import MinesGame from "@/pages/games/mines";
import BlackjackGame from "@/pages/games/blackjack";
import SlotsGame from "@/pages/games/slots";
import TowersGame from "@/pages/games/towers";
import ChickenGame from "@/pages/games/chicken";
import Profile from "@/pages/profile";
import Verify from "@/pages/verify";
import Leaderboard from "@/pages/leaderboard";
import Admin from "@/pages/admin";

const BASE_URL = import.meta.env.BASE_URL.replace(/\/$/, "");

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: 1,
      staleTime: 30_000,
    },
  },
});

function Router() {
  return (
    <Switch>
      <Route path="/" component={Home} />
      <Route path="/login" component={Login} />
      <Route path="/register" component={Register} />
      <Route path="/games" component={Games} />
      <Route path="/games/crash" component={CrashGame} />
      <Route path="/games/coinflip" component={CoinflipGame} />
      <Route path="/games/dice" component={DiceGame} />
      <Route path="/games/roulette" component={RouletteGame} />
      <Route path="/games/mines" component={MinesGame} />
      <Route path="/games/blackjack" component={BlackjackGame} />
      <Route path="/games/slots" component={SlotsGame} />
      <Route path="/games/towers" component={TowersGame} />
      <Route path="/games/chicken" component={ChickenGame} />
      <Route path="/profile" component={Profile} />
      <Route path="/verify" component={Verify} />
      <Route path="/leaderboard" component={Leaderboard} />
      <Route path="/admin" component={Admin} />
      <Route component={NotFound} />
    </Switch>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <AuthProvider>
          <WouterRouter base={BASE_URL}>
            <Router />
          </WouterRouter>
          <Toaster />
        </AuthProvider>
      </TooltipProvider>
    </QueryClientProvider>
  );
}

export default App;
