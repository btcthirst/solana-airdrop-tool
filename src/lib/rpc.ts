import { createSolanaRpc, createSolanaRpcSubscriptions, devnet } from '@solana/kit';

const rpcUrl =
    (import.meta.env.VITE_SOLANA_RPC_URL as string) ?? 'https://api.devnet.solana.com';
const wsUrl =
    (import.meta.env.VITE_SOLANA_WS_URL as string) ?? 'wss://api.devnet.solana.com';

export const rpc = createSolanaRpc(devnet(rpcUrl));
export const rpcSubscriptions = createSolanaRpcSubscriptions(devnet(wsUrl));