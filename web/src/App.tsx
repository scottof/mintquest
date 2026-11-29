import { useEffect, useState } from "react";
import { config, realmWebUrl } from "./config";
import { formatAmount, shortAddr } from "./format";
import { DemoPage } from "./components/DemoPage";
import { Home } from "./components/Home";
import { LaunchForm } from "./components/LaunchForm";
import { TokenPage } from "./components/TokenPage";
import { useWallet } from "./wallet-context";

type Route = { page: "home" } | { page: "launch" } | { page: "demo" } | { page: "token"; symbol: string };

function parseRoute(hash: string): Route {
  const h = hash.replace(/^#/, "");
  if (h === "/launch") return { page: "launch" };
  if (h === "/demo") return { page: "demo" };
  const m = h.match(/^\/t\/([^/]+)$/);
  if (m) return { page: "token", symbol: decodeURIComponent(m[1]) };
  return { page: "home" };
}

export function App() {
  const [route, setRoute] = useState(() => parseRoute(window.location.hash));

  useEffect(() => {
    const on = () => {
      setRoute(parseRoute(window.location.hash));
      // In-page anchors like #launches are handled by the browser; keep scroll for those.
      if (window.location.hash.startsWith("#/")) window.scrollTo({ top: 0 });
    };
    window.addEventListener("hashchange", on);
    return () => window.removeEventListener("hashchange", on);
  }, []);

  return (
    <div className="app">
      <Header />
      <main className="main">
        {route.page === "home" && <Home />}
        {route.page === "launch" && <LaunchForm />}
        {route.page === "demo" && <DemoPage />}
        {route.page === "token" && <TokenPage key={route.symbol} symbol={route.symbol} />}
      </main>
      <footer className="footer">
        <span>
          MintQuest runs on gno.land <code>{config.chainId}</code>
        </span>
        <a href={realmWebUrl} target="_blank" rel="noreferrer">
          Realm source ↗
        </a>
        <a href="https://github.com/scottof/mintquest" target="_blank" rel="noreferrer">
          GitHub ↗
        </a>
      </footer>
    </div>
  );
}

function Header() {
  const { account, connect, connecting, installed, error } = useWallet();
  return (
    <header className="header">
      <a href="#/" className="brand" aria-label="MintQuest home">
        <svg viewBox="0 0 32 32" width="28" height="28" aria-hidden="true">
          <rect x="3" y="3" width="12" height="12" rx="3" fill="currentColor" />
          <rect x="17" y="3" width="12" height="12" rx="3" fill="currentColor" />
          <rect x="3" y="17" width="12" height="12" rx="3" fill="currentColor" />
          <rect x="18" y="18" width="10" height="10" rx="2.5" fill="none" stroke="currentColor" strokeWidth="2" strokeDasharray="3 2.2" />
        </svg>
        MintQuest
      </a>
      <nav className="nav">
        <a href="#/demo">Demo</a>
        <a href="#/launch">Launch</a>
        <span className="net" title={config.rpcUrl}>
          <i /> {config.chainId}
        </span>
        {account ? (
          <span className="acct" title={account.address}>
            <code>{shortAddr(account.address)}</code>
            <small>{formatAmount(account.ugnot, 2)} GNOT</small>
          </span>
        ) : installed ? (
          <button className="btn btn-small" onClick={() => void connect()} disabled={connecting}>
            {connecting ? "Connecting…" : "Connect Adena"}
          </button>
        ) : (
          <a className="btn btn-small" href="https://adena.app" target="_blank" rel="noreferrer">
            Get Adena
          </a>
        )}
      </nav>
      {error && <p className="header-error">{error}</p>}
    </header>
  );
}
