"use client";

import { useConnection, useWallet } from "@solana/wallet-adapter-react";
import { PublicKey } from "@solana/web3.js";
import { getMint } from "@solana/spl-token";
import { useCallback, useState } from "react";
import { getTokenBalance } from "@/utils/token";
import { createUmi } from "@metaplex-foundation/umi-bundle-defaults";
import { fetchDigitalAsset, mplTokenMetadata } from "@metaplex-foundation/mpl-token-metadata";
import { publicKey as umiPublicKey } from "@metaplex-foundation/umi";

type TokenInfo = {
    name: string;
    symbol: string;
    decimals: number;
    supply: number;
    balance: number;
};

export default function TokenInfo() {
    const { connection } = useConnection();
    const { publicKey } = useWallet();
    const [mintAddress, setMintAddress] = useState("");
    const [info, setInfo] = useState<TokenInfo | null>(null);
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState("");

    const handleCheck = useCallback(async () => {
        if (!publicKey || !mintAddress) return;
        setIsLoading(true);
        setError("");
        setInfo(null);

        try {
            const mint = new PublicKey(mintAddress);

            // Дані з SPL Token Program
            const mintInfo = await getMint(connection, mint);

            // Метадані з Metaplex
            const umi = createUmi(connection.rpcEndpoint).use(mplTokenMetadata());
            const asset = await fetchDigitalAsset(umi, umiPublicKey(mintAddress));

            // Баланс підключеного гаманця
            const balance = await getTokenBalance(
                connection,
                mint,
                publicKey,
                mintInfo.decimals
            );

            setInfo({
                name: asset.metadata.name,
                symbol: asset.metadata.symbol,
                decimals: mintInfo.decimals,
                supply: Number(mintInfo.supply) / Math.pow(10, mintInfo.decimals),
                balance,
            });
        } catch (err) {
            console.error(err);
            setError("Токен не знайдено або немає метаданих");
        } finally {
            setIsLoading(false);
        }
    }, [connection, publicKey, mintAddress]);

    if (!publicKey) return null;

    return (
        <div className="flex flex-col gap-4 w-full max-w-md mt-6">
            <h2 className="text-xl font-semibold">Інформація про токен</h2>

            <div className="flex gap-2">
                <input
                    className="border border-gray-300 rounded px-2 py-1 font-mono text-sm flex-1"
                    placeholder="Mint адреса"
                    value={mintAddress}
                    onChange={e => setMintAddress(e.target.value)}
                />
                <button
                    onClick={handleCheck}
                    disabled={isLoading || !mintAddress}
                    className="bg-blue-500 text-white px-4 py-2 rounded disabled:opacity-50"
                >
                    {isLoading ? "..." : "Знайти"}
                </button>
            </div>

            {error && <p className="text-red-500 text-sm">{error}</p>}

            {info && (
                <div className="flex flex-col gap-2 p-4 border border-gray-200 rounded-lg">
                    <div className="flex justify-between">
                        <span className="text-gray-500 text-sm">Назва</span>
                        <span className="font-medium">{info.name}</span>
                    </div>
                    <div className="flex justify-between">
                        <span className="text-gray-500 text-sm">Символ</span>
                        <span className="font-medium">{info.symbol}</span>
                    </div>
                    <div className="flex justify-between">
                        <span className="text-gray-500 text-sm">Decimals</span>
                        <span className="font-medium">{info.decimals}</span>
                    </div>
                    <div className="flex justify-between border-t pt-2">
                        <span className="text-gray-500 text-sm">Total Supply</span>
                        <span className="font-medium">{info.supply.toLocaleString()}</span>
                    </div>
                    <div className="flex justify-between bg-blue-50 p-2 rounded">
                        <span className="text-blue-700 text-sm">Твій баланс</span>
                        <span className="font-bold text-blue-700">{info.balance.toLocaleString()}</span>
                    </div>
                </div>
            )}
        </div>
    );
}