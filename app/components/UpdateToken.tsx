"use client";
import { useWallet } from "@solana/wallet-adapter-react";
import { useCallback, useState } from "react";
import { updateMetadata } from "@/utils/metadata";

export default function UpdateToken() {
    const { wallet } = useWallet();
    const [mintAddress, setMintAddress] = useState("");
    const [name, setName] = useState("");
    const [symbol, setSymbol] = useState("");
    const [uri, setUri] = useState("");
    const [isLoading, setIsLoading] = useState(false);
    const [success, setSuccess] = useState(false);

    const handleUpdate = useCallback(async () => {
        if (!wallet?.adapter || !mintAddress || !uri) return;
        setIsLoading(true);
        setSuccess(false);
        try {
            await updateMetadata(wallet.adapter, mintAddress, name, symbol, uri);
            setSuccess(true);
        } catch (err) {
            console.error(err);
        } finally {
            setIsLoading(false);
        }
    }, [wallet, mintAddress, name, symbol, uri]);

    return (
        <div className="flex flex-col gap-3 w-full max-w-md mt-6">
            <h2 className="text-xl font-semibold">Оновити метадані</h2>
            <input className="border rounded px-2 py-1 font-mono text-sm"
                placeholder="Mint адреса" value={mintAddress}
                onChange={e => setMintAddress(e.target.value)} />
            <input className="border rounded px-2 py-1"
                placeholder="Нова назва" value={name}
                onChange={e => setName(e.target.value)} />
            <input className="border rounded px-2 py-1"
                placeholder="Новий символ" value={symbol}
                onChange={e => setSymbol(e.target.value)} />
            <input className="border rounded px-2 py-1 font-mono text-sm"
                placeholder="URI (посилання на metadata.json)" value={uri}
                onChange={e => setUri(e.target.value)} />
            <button onClick={handleUpdate} disabled={isLoading || !mintAddress || !uri}
                className="bg-blue-500 text-white px-4 py-2 rounded disabled:opacity-50">
                {isLoading ? "Оновлюємо..." : "Update"}
            </button>
            {success && <p className="text-green-600 text-sm">✓ Метадані оновлено</p>}
        </div>
    );
}