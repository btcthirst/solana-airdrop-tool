"use client"

import { useConnection, useWallet } from "@solana/wallet-adapter-react";
import { LAMPORTS_PER_SOL, PublicKey } from "@solana/web3.js";
import { useCallback, useEffect, useState } from "react";
import WalletButton from "./WalletsButton";

const formattedPublicKey = (publicKey: PublicKey | null) => {
    if (!publicKey) return "";
    return publicKey.toBase58().slice(0, 4) + "..." + publicKey.toBase58().slice(-4);
}


export default function WalletPanel() {
    const { publicKey, connecting, connected, disconnect } = useWallet();
    const [copied, setCopied] = useState(false);
    const [loading, setLoading] = useState(false);
    const { connection } = useConnection();
    const [balance, setBalance] = useState(0);
    const [network, setNetwork] = useState<string>("");

    const handleCopy = useCallback(() => {
        if (!publicKey) return;
        navigator.clipboard.writeText(publicKey.toBase58());
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
    }, [publicKey])

    const handleReset = useCallback(async () => {
        try {
            setLoading(true);
            await disconnect();
            setLoading(false);
        } catch (error) {
            console.error(error);
            setLoading(false);
        }
    }, [disconnect])

    const getBalance = useCallback(async () => {
        if (!publicKey) return;
        try {
            setLoading(true);
            const balance = await connection.getBalance(publicKey);
            setBalance(balance / LAMPORTS_PER_SOL);
            setLoading(false);
        } catch (error) {
            console.error(error);
            setLoading(false);
        }
    }, [connection, publicKey])

    useEffect(() => {
        getBalance();
    }, [getBalance])

    useEffect(() => {
        if (!publicKey) return;
        const id = connection.onAccountChange(publicKey, () => {
            getBalance();
        });
        return () => {
            connection.removeAccountChangeListener(id);
        };
    }, [connection, publicKey, getBalance])

    useEffect(() => {
        const endpoint = connection.rpcEndpoint;
        setNetwork(endpoint.includes("devnet") ? "DEVNET" : endpoint.includes("testnet") ? "TESTNET" : "MAINNET");
    }, [connection])

    return (
        < div className="flex flex-col items-center justify-center p-5" >
            {
                connected ? (
                    <div className="flex flex-col items-center gap-2" >
                        <div className="flex items-center gap-2">
                            <span>Connected: {formattedPublicKey(publicKey)}</span>
                            <button onClick={handleCopy} className="cursor-pointer text-green-500 hover:text-green-600 dark:hover:text-green-400 transition-colors">{copied ? "✓" : "Copy"} {loading ? "Loading..." : ""}</button>
                        </div>
                        <div className="flex items-center gap-2">
                            <span>Balance: {balance.toFixed(4)} SOL</span>
                            <button onClick={getBalance} className="cursor-pointer text-green-500 hover:text-green-600 dark:hover:text-green-400 transition-colors">Refresh {loading ? "Loading..." : ""}</button>
                        </div>
                        <div className="flex items-center gap-2">
                            <span className="ml-2 text-green-500">{network !== "" && "•"}</span><span className="ml-2">{network}</span>
                        </div>
                        <button onClick={handleReset} className="cursor-pointer bg-gray-500 rounded-md text-white hover:text-red-600 dark:hover:text-red-400 transition-colors px-2 py-1">Disconnect {loading ? "Loading..." : ""}</button>
                    </div>
                ) : (
                    <div className="flex flex-col items-center gap-4">
                        <WalletButton />
                        {
                            connecting && (
                                <div className="flex flex-col items-center mt-4">
                                    <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-gray-900 dark:border-white mb-2"></div>
                                    <span className="text-sm text-gray-500 mb-2">Підключення...</span>
                                    <button onClick={handleReset} className="text-xs px-4 py-1.5 cursor-pointer border rounded hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors">
                                        x скинути {loading ? "Loading..." : ""}
                                    </button>
                                </div>
                            )
                        }
                    </div>
                )
            }

        </div >
    );
}