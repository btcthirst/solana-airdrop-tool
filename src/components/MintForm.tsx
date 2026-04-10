import { useState } from 'react';
import { useWalletConnection } from '@solana/react-hooks';
import { createWalletTransactionSigner } from '@solana/client';
import { Coins, Loader2, CheckCircle2, XCircle, ExternalLink } from 'lucide-react';
import { mintToken } from '../lib/mintToken';

type Status = 'idle' | 'pending' | 'success' | 'error';

interface MintResult {
    mint: string;
    tokenAccount: string;
    signature: string;
}

export function MintForm() {
    const { connected, wallet } = useWalletConnection();

    const [decimals, setDecimals] = useState(9);
    const [amount, setAmount] = useState('1000000000');
    const [status, setStatus] = useState<Status>('idle');
    const [result, setResult] = useState<MintResult | null>(null);
    const [error, setError] = useState<string>('');

    const handleMint = async () => {
        if (!wallet) return;

        setStatus('pending');
        setError('');
        setResult(null);

        try {
            const { signer } = createWalletTransactionSigner(wallet);

            const res = await mintToken({
                payer: signer,
                decimals,
                amount: BigInt(amount),
            });

            setResult({
                mint: String(res.mint),
                tokenAccount: String(res.tokenAccount),
                signature: res.signature,
            });
            setStatus('success');
        } catch (err: unknown) {
            setError(err instanceof Error ? err.message : String(err));
            setStatus('error');
        }
    };

    if (!connected) {
        return (
            <div className="flex flex-col items-center justify-center gap-3 rounded-2xl border border-slate-700 bg-slate-800/50 p-10 text-slate-400">
                <Coins className="w-10 h-10 opacity-40" />
                <p className="text-sm">Підключіть гаманець, щоб мінтити токени</p>
            </div>
        );
    }

    return (
        <div className="flex flex-col gap-5">
            {/* ── Inputs ── */}
            <div className="flex flex-col gap-4 rounded-2xl border border-slate-700 bg-slate-800/60 p-6">
                <h2 className="flex items-center gap-2 text-base font-semibold text-slate-100">
                    <Coins className="w-5 h-5 text-violet-400" />
                    Параметри токена
                </h2>

                <label className="flex flex-col gap-1.5">
                    <span className="text-xs font-medium text-slate-400">Десяткові знаки (0 – 9)</span>
                    <input
                        type="number"
                        min={0}
                        max={9}
                        value={decimals}
                        onChange={e => setDecimals(Number(e.target.value))}
                        disabled={status === 'pending'}
                        className="rounded-lg border border-slate-600 bg-slate-900 px-3 py-2 text-sm text-slate-100 outline-none focus:border-violet-500 disabled:opacity-50"
                    />
                </label>

                <label className="flex flex-col gap-1.5">
                    <span className="text-xs font-medium text-slate-400">
                        Кількість (сира, до десяткових знаків)
                    </span>
                    <input
                        type="text"
                        value={amount}
                        onChange={e => setAmount(e.target.value.replace(/[^0-9]/g, ''))}
                        disabled={status === 'pending'}
                        placeholder="1000000000"
                        className="rounded-lg border border-slate-600 bg-slate-900 px-3 py-2 text-sm text-slate-100 outline-none focus:border-violet-500 disabled:opacity-50"
                    />
                    <span className="text-xs text-green-500">
                        = {(Number(amount) / 10 ** decimals).toLocaleString()} токенів
                    </span>
                </label>

                <button
                    onClick={handleMint}
                    disabled={status === 'pending' || !amount}
                    className="mt-1 flex items-center justify-center gap-2 rounded-xl bg-violet-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-violet-500 disabled:cursor-not-allowed disabled:opacity-50 transition-colors"
                >
                    {status === 'pending' ? (
                        <>
                            <Loader2 className="w-4 h-4 animate-spin" />
                            Мінтимо…
                        </>
                    ) : (
                        <>
                            <Coins className="w-4 h-4" />
                            Мінтити токен
                        </>
                    )}
                </button>
            </div>

            {/* ── Success ── */}
            {status === 'success' && result && (
                <div className="flex flex-col gap-3 rounded-2xl border border-green-800 bg-green-950/40 p-5">
                    <div className="flex items-center gap-2 text-green-400">
                        <CheckCircle2 className="w-5 h-5" />
                        <span className="font-semibold text-sm">Токен успішно змінтований!</span>
                    </div>

                    <ResultRow label="Mint адреса" value={result.mint} />
                    <ResultRow label="Token Account" value={result.tokenAccount} />

                    <a
                        href={`https://explorer.solana.com/tx/${result.signature}?cluster=devnet`}
                        target="_blank"
                        rel="noreferrer"
                        className="flex items-center gap-1.5 text-xs text-violet-400 hover:text-violet-300 transition-colors"
                    >
                        <ExternalLink className="w-3.5 h-3.5" />
                        Переглянути транзакцію в Explorer
                    </a>
                </div>
            )}

            {/* ── Error ── */}
            {status === 'error' && (
                <div className="flex items-start gap-2 rounded-2xl border border-red-800 bg-red-950/40 p-4">
                    <XCircle className="mt-0.5 w-4 h-4 shrink-0 text-red-400" />
                    <p className="text-xs text-red-300 break-all">{error}</p>
                </div>
            )}
        </div>
    );
}

function ResultRow({ label, value }: { label: string; value: string }) {
    return (
        <div className="flex flex-col gap-0.5">
            <span className="text-xs text-slate-500">{label}</span>
            <span className="break-all font-mono text-xs text-slate-300">{value}</span>
        </div>
    );
}