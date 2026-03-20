"use client";
import { useConnection, useWallet } from "@solana/wallet-adapter-react";
import { Keypair, SystemProgram, Transaction } from "@solana/web3.js";
import {
    createInitializeMint2Instruction,
    getMinimumBalanceForRentExemptMint,
    MINT_SIZE,
    TOKEN_PROGRAM_ID,
} from "@solana/spl-token";
import { useCallback, useState } from "react";
import { addMetadata } from "@/utils/metadata";

export default function CreateToken() {
    const { connection } = useConnection();
    const { publicKey, sendTransaction, wallet } = useWallet();
    const [mint, setMint] = useState<string | null>(null);
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState("");

    // Форма
    const [name, setName] = useState("");
    const [symbol, setSymbol] = useState("");
    const [imageUrl, setImageUrl] = useState("");
    const [decimals, setDecimals] = useState(6);

    const handleCreateMint = useCallback(async () => {
        if (!publicKey || !wallet?.adapter) return;
        if (!name || !symbol) {
            setError("Заповни назву і символ");
            return;
        }
        setIsLoading(true);
        setError("");

        try {
            // Step 1 — створити Mint акаунт
            const mintKeypair = Keypair.generate();
            const lamports = await getMinimumBalanceForRentExemptMint(connection);

            const tx = new Transaction().add(
                SystemProgram.createAccount({
                    fromPubkey: publicKey,
                    newAccountPubkey: mintKeypair.publicKey,
                    space: MINT_SIZE,
                    lamports,
                    programId: TOKEN_PROGRAM_ID,
                }),
                createInitializeMint2Instruction(
                    mintKeypair.publicKey,
                    decimals,
                    publicKey,
                    null,
                )
            );

            const latest = await connection.getLatestBlockhash();
            tx.recentBlockhash = latest.blockhash;
            tx.feePayer = publicKey;
            tx.partialSign(mintKeypair);

            const signature = await sendTransaction(tx, connection);
            await connection.confirmTransaction({
                signature,
                blockhash: latest.blockhash,
                lastValidBlockHeight: latest.lastValidBlockHeight,
            });

            const mintAddress = mintKeypair.publicKey.toBase58();

            // Step 2 — додати метадані через Metaplex
            // URI може бути посиланням на JSON або просто image URL для тесту
            const metadataUri = imageUrl || "https://raw.githubusercontent.com/solana-labs/token-list/main/assets/mainnet/So11111111111111111111111111111111111111112/logo.png";

            await addMetadata(
                wallet.adapter,
                mintKeypair,
                name,
                symbol,
                metadataUri,
            );

            setMint(mintAddress);
        } catch (err) {
            console.error(err);
            setError("Помилка: " + (err as Error).message);
        } finally {
            setIsLoading(false);
        }
    }, [connection, publicKey, sendTransaction, wallet, name, symbol, imageUrl, decimals]);

    if (!publicKey) return <p className="text-gray-500">Підключи гаманець</p>;

    return (
        <div className="flex flex-col gap-4 w-full max-w-md">
            <h2 className="text-xl font-semibold">Створити токен</h2>

            <div className="flex flex-col gap-2">
                <input
                    className="border border-gray-300 rounded px-2 py-1"
                    placeholder="Назва (напр. My Token)"
                    value={name}
                    onChange={e => setName(e.target.value)}
                />
                <input
                    className="border border-gray-300 rounded px-2 py-1"
                    placeholder="Символ (напр. MTK)"
                    value={symbol}
                    onChange={e => setSymbol(e.target.value.toUpperCase())}
                    maxLength={10}
                />
                <input
                    className="border border-gray-300 rounded px-2 py-1"
                    placeholder="Image URL (опційно)"
                    value={imageUrl}
                    onChange={e => setImageUrl(e.target.value)}
                />
                <div className="flex items-center gap-2">
                    <label className="text-sm text-gray-500">Decimals:</label>
                    <input
                        type="number"
                        className="border border-gray-300 rounded px-2 py-1 w-20"
                        value={decimals}
                        min={0}
                        max={9}
                        onChange={e => setDecimals(Number(e.target.value))}
                    />
                </div>
            </div>

            <button
                onClick={handleCreateMint}
                disabled={isLoading || !name || !symbol}
                className="bg-blue-500 text-white px-4 py-2 rounded disabled:opacity-50"
            >
                {isLoading ? "Створюємо..." : "Create Token"}
            </button>

            {error && <p className="text-red-500 text-sm">{error}</p>}

            {mint && (
                <div className="flex flex-col gap-1 p-3 bg-green-50 rounded border border-green-200">
                    <p className="text-sm font-medium text-green-700">✓ Токен створено</p>
                    <p className="font-mono text-xs break-all">{mint}</p>
                    <a
                        href={`https://explorer.solana.com/address/${mint}?cluster=devnet`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-blue-500 text-sm"
                    >
                        Переглянути в Explorer →
                    </a>
                </div>
            )}
        </div>
    );
}