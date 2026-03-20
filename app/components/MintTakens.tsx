"use client";
import { useConnection, useWallet } from "@solana/wallet-adapter-react";
import { PublicKey } from "@solana/web3.js";
import { useCallback, useState } from "react";
import { mintTokens, getTokenBalance } from "@/utils/token";

export default function MintTokens() {
    const { connection } = useConnection();
    const wallet = useWallet();

    const [mintAddress, setMintAddress] = useState("");
    const [amount, setAmount] = useState(100);
    const [decimals, setDecimals] = useState(6);
    const [balance, setBalance] = useState<number | null>(null);
    const [ata, setAta] = useState<string | null>(null);
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState("");

    const handleMint = useCallback(async () => {
        if (!wallet.publicKey || !mintAddress) return;
        setIsLoading(true);
        setError("");

        try {
            const mint = new PublicKey(mintAddress);

            const ataAddress = await mintTokens(
                connection,
                wallet,
                mint,
                amount,
                decimals
            );
            setAta(ataAddress);

            // Оновити баланс після мінту
            const newBalance = await getTokenBalance(
                connection,
                mint,
                wallet.publicKey,
                decimals
            );
            setBalance(newBalance);
        } catch (err) {
            console.error(err);
            setError("Помилка: " + (err as Error).message);
        } finally {
            setIsLoading(false);
        }
    }, [connection, wallet, mintAddress, amount, decimals]);

    const handleCheckBalance = useCallback(async () => {
        if (!wallet.publicKey || !mintAddress) return;
        try {
            const mint = new PublicKey(mintAddress);
            const b = await getTokenBalance(connection, mint, wallet.publicKey, decimals);
            setBalance(b);
        } catch (err) {
            setError("Помилка отримання балансу");
        }
    }, [connection, wallet.publicKey, mintAddress, decimals]);

    if (!wallet.publicKey) return null;

    return (
        <div className="flex flex-col gap-4 w-full max-w-md mt-6">
            <h2 className="text-xl font-semibold">Мінтинг токенів</h2>

            <div className="flex flex-col gap-2">
                <input
                    className="border border-gray-300 rounded px-2 py-1 font-mono text-sm"
                    placeholder="Mint адреса"
                    value={mintAddress}
                    onChange={e => setMintAddress(e.target.value)}
                />
                <div className="flex gap-2">
                    <input
                        type="number"
                        className="border border-gray-300 rounded px-2 py-1 flex-1"
                        placeholder="Кількість токенів"
                        value={amount}
                        min={1}
                        onChange={e => setAmount(Number(e.target.value))}
                    />
                    <div className="flex items-center gap-1">
                        <label className="text-sm text-gray-500">Dec:</label>
                        <input
                            type="number"
                            className="border border-gray-300 rounded px-2 py-1 w-16"
                            value={decimals}
                            min={0}
                            max={9}
                            onChange={e => setDecimals(Number(e.target.value))}
                        />
                    </div>
                </div>
            </div>

            <div className="flex gap-2">
                <button
                    onClick={handleMint}
                    disabled={isLoading || !mintAddress}
                    className="bg-blue-500 text-white px-4 py-2 rounded disabled:opacity-50 flex-1"
                >
                    {isLoading ? "Мінтимо..." : `Mint ${amount} токенів`}
                </button>
                <button
                    onClick={handleCheckBalance}
                    disabled={!mintAddress}
                    className="bg-gray-500 text-white px-4 py-2 rounded disabled:opacity-50"
                >
                    Баланс
                </button>
            </div>

            {error && <p className="text-red-500 text-sm">{error}</p>}

            {balance !== null && (
                <div className="p-3 bg-blue-50 rounded border border-blue-200">
                    <p className="text-sm text-blue-700">
                        Баланс: <span className="font-bold">{balance.toLocaleString()}</span> токенів
                    </p>
                    {ata && (
                        <p className="font-mono text-xs text-gray-500 mt-1 break-all">
                            ATA: {ata}
                        </p>
                    )}
                </div>
            )}
        </div>
    );
}