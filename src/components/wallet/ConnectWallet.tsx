"use client";

import { polygonAmoy } from "wagmi/chains";
import { useAccount, useChainId, useConnect, useDisconnect, useSwitchChain } from "wagmi";

export function ConnectWallet() {
  const { address, isConnected } = useAccount();
  const chainId = useChainId();
  const { connect, connectors, isPending } = useConnect();
  const { disconnect } = useDisconnect();
  const { switchChain } = useSwitchChain();

  const injected = connectors.find((c) => c.type === "injected") ?? connectors[0];
  const onAmoy = chainId === polygonAmoy.id;

  if (isConnected && address) {
    return (
      <div className="space-y-2">
        <div className="flex items-center gap-2">
          <span className="truncate text-sm text-slate-700">
            {address.slice(0, 6)}...{address.slice(-4)}
          </span>
          <button
            onClick={() => disconnect()}
            className="min-h-[48px] rounded-lg border border-amber-300 px-4 text-sm hover:bg-amber-50"
          >
            Disconnect
          </button>
        </div>
        <div className="flex items-center gap-2 text-xs text-slate-600">
          <span>Network: {onAmoy ? "Polygon Amoy" : `Chain ${chainId}`}</span>
          {!onAmoy && (
            <button
              onClick={() => switchChain({ chainId: polygonAmoy.id })}
              className="rounded border border-amber-300 px-2 py-1 hover:bg-amber-50"
            >
              Switch to Amoy
            </button>
          )}
        </div>
      </div>
    );
  }

  return (
    <button
      onClick={() => injected && connect({ connector: injected })}
      disabled={!injected || isPending}
      className="min-h-[48px] rounded-lg bg-emerald-600 px-4 text-white hover:bg-emerald-700 disabled:opacity-50"
    >
      {isPending ? "Connecting..." : "Connect MetaMask"}
    </button>
  );
}
