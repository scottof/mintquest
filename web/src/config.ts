const env = import.meta.env;

export const config = {
  chainId: env.VITE_CHAIN_ID ?? "onyx-1",
  chainName: env.VITE_CHAIN_NAME ?? "Gno.land Onyx Testnet",
  rpcUrl: env.VITE_RPC_URL ?? "https://rpc.onyx.testnets.gno.land:443",
  gnowebUrl: env.VITE_GNOWEB_URL ?? "https://onyx.testnets.gno.land",
  pkgPath: env.VITE_PKG_PATH ?? "gno.land/r/nym-scottof001/mintquest/v0",
  faucetUrl: "https://faucet.gno.land",
  // Onyx produces a block roughly every 3.5 seconds.
  blockSeconds: 3.5,
} as const;

export const realmWebUrl = `${config.gnowebUrl}${config.pkgPath.replace(/^gno\.land/, "")}`;
