const env = import.meta.env;

// Defaults target gno.land mainnet. Point the VITE_* variables at another
// chain (see .env.example) to run the app against Onyx or a local gnodev.
export const config = {
  chainId: env.VITE_CHAIN_ID ?? "gnoland-1",
  chainName: env.VITE_CHAIN_NAME ?? "Gno.land Mainnet",
  rpcUrl: env.VITE_RPC_URL ?? "https://rpc.gno.land:443",
  gnowebUrl: env.VITE_GNOWEB_URL ?? "https://gno.land",
  pkgPath: env.VITE_PKG_PATH ?? "gno.land/r/nym-scottof001/mintquest/v0",
  // Mainnet has no faucet; testnets set one.
  faucetUrl: env.VITE_FAUCET_URL ?? "",
  // Both mainnet and Onyx produce a block roughly every 3.5 seconds.
  blockSeconds: 3.5,
} as const;

export const isMainnet = config.chainId === "gnoland-1";

export const realmWebUrl = `${config.gnowebUrl}${config.pkgPath.replace(/^gno\.land/, "")}`;
