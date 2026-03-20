"use client";
import { PublicKey } from "@solana/web3.js";
import { useCallback, useState } from "react";
import { useConnection, useWallet } from "@solana/wallet-adapter-react";
import { airdropTokens, AirdropResult } from "@/utils/airdrop";

export default function AirdropTool() {
    const { connection } = useConnection();
    const wallet = useWallet();
    const [wallets, setWallets] = useState<string[]>([]);
    const [mintAddress, setMintAddress] = useState("");
    const [amount, setAmount] = useState(0);
    const [decimals, setDecimals] = useState(6);
    const [rawInput, setRawInput] = useState("");
    const [invalidWallets, setInvalidWallets] = useState<string[]>([]);
    const [isLoading, setIsLoading] = useState(false);
    const [progress, setProgress] = useState({ done: 0, total: 0 });
    const [result, setResult] = useState<AirdropResult | null>(null);

    const handleWalletsChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
        setRawInput(e.target.value);
        const lines = e.target.value.split("\n").map(w => w.trim()).filter(Boolean);
        const valid: string[] = [];
        const invalid: string[] = [];
        lines.forEach(addr => {
            try { new PublicKey(addr); valid.push(addr); }
            catch { invalid.push(addr); }
        });
        setWallets(valid);
        setInvalidWallets(invalid);
    };

    const handleAirdrop = useCallback(async (e: React.FormEvent) => {
        e.preventDefault();
        if (!wallet.publicKey || !mintAddress || !amount || wallets.length === 0) return;

        setIsLoading(true);
        setResult(null);
        setProgress({ done: 0, total: wallets.length });

        try {
            const res = await airdropTokens(
                connection,
                wallet,
                new PublicKey(mintAddress),
                wallets,
                amount,
                decimals,
                (done, total) => setProgress({ done, total }),
            );
            setResult(res);
        } catch (err) {
            console.error(err);
        } finally {
            setIsLoading(false);
        }
    }, [connection, wallet, mintAddress, amount, decimals, wallets]);

    return (
        <div className="flex flex-col gap-4 w-full max-w-md mt-6">
            <h2 className="text-xl font-semibold">Airdrop Tool</h2>
            <form onSubmit={handleAirdrop} className="flex flex-col gap-2">
                <textarea
                    placeholder={"Адреси гаманців (одна на рядок)"}
                    value={rawInput}
                    onChange={handleWalletsChange}
                    rows={6}
                    className="border border-gray-300 rounded px-2 py-1 w-full font-mono text-sm"
                />
                {wallets.length > 0 && (
                    <p className="text-sm text-green-600">✓ {wallets.length} валідних адрес</p>
                )}
                {invalidWallets.length > 0 && (
                    <p className="text-sm text-red-500">✗ {invalidWallets.length} невалідних</p>
                )}

                <input
                    className="border border-gray-300 rounded px-2 py-1 font-mono text-sm"
                    type="text"
                    placeholder="Mint адреса"
                    value={mintAddress}
                    onChange={e => setMintAddress(e.target.value)}
                />
                <div className="flex gap-2">
                    <input
                        className="border border-gray-300 rounded px-2 py-1 flex-1"
                        type="number"
                        placeholder="Кількість на адресу"
                        value={amount || ""}
                        min={1}
                        onChange={e => setAmount(Number(e.target.value))}
                    />
                    <div className="flex items-center gap-1">
                        <label className="text-sm text-gray-500">Dec:</label>
                        <input
                            type="number"
                            className="border border-gray-300 rounded px-2 py-1 w-16"
                            value={decimals}
                            min={0} max={9}
                            onChange={e => setDecimals(Number(e.target.value))}
                        />
                    </div>
                </div>

                <button
                    type="submit"
                    disabled={isLoading || wallets.length === 0 || !mintAddress || !amount}
                    className="bg-blue-500 text-white px-4 py-2 rounded disabled:opacity-50"
                >
                    {isLoading
                        ? `Відправляємо... ${progress.done}/${progress.total}`
                        : `Airdrop → ${wallets.length} адрес`}
                </button>
            </form>

            {/* Результат */}
            {result && (
                <div className="flex flex-col gap-2">
                    {result.success.length > 0 && (
                        <div className="p-3 bg-green-50 border border-green-200 rounded">
                            <p className="text-sm text-green-700 font-medium">
                                ✓ Успішно: {result.success.length} адрес
                            </p>
                        </div>
                    )}
                    {result.failed.length > 0 && (
                        <div className="p-3 bg-red-50 border border-red-200 rounded">
                            <p className="text-sm text-red-700 font-medium">
                                ✗ Помилка: {result.failed.length} адрес
                            </p>
                            <ul className="mt-1">
                                {result.failed.map(addr => (
                                    <li key={addr} className="font-mono text-xs text-red-600">
                                        {addr.slice(0, 4)}...{addr.slice(-4)}
                                    </li>
                                ))}
                            </ul>
                        </div>
                    )}
                </div>
            )}
        </div>
    );
}