/**
 * useMintToken
 *
 * Covers the full SPL-token minting flow:
 *   1. Generate a fresh mint keypair
 *   2. Create the mint account (createMint)
 *   3. Create / get the ATA for the recipient
 *   4. Mint `amount` tokens into that ATA
 *
 * All four instructions are batched into a single transaction.
 */
import { useState, useCallback } from 'react';
import { useWalletConnection } from '@solana/react-hooks';
import { createWalletTransactionSigner } from '@solana/client';
import {
    generateKeyPairSigner,
    address,
    type TransactionSigner,
    type Address,
} from '@solana/kit';
import {
    getCreateAccountInstruction,
} from '@solana-program/system';
import {
    getInitializeMintInstruction,
    getMintToInstruction,
    TOKEN_PROGRAM_ADDRESS,
    getMintSize,
    findAssociatedTokenPda,
    getCreateAssociatedTokenIdempotentInstruction,
} from '@solana-program/token';
import { rpc } from './rpc';
import { executeTransaction } from './executeTransaction';

export interface MintParams {
    /** Number of decimal places (0–9) */
    decimals: number;
    /** How many tokens to mint (in human units — multiplied by 10^decimals internally) */
    amount: number;
    /** Base58 address that will receive the minted tokens (defaults to connected wallet) */
    recipient?: string;
}

export interface MintResult {
    /** The new mint address */
    mint: string;
    /** The recipient's ATA address */
    tokenAccount: string;
    /** Transaction signature */
    signature: string;
}

export type MintStatus = 'idle' | 'pending' | 'success' | 'error';

export function useMintToken() {
    const { wallet } = useWalletConnection();
    const [status, setStatus] = useState<MintStatus>('idle');
    const [result, setResult] = useState<MintResult | null>(null);
    const [error, setError] = useState<string | null>(null);

    const mint = useCallback(
        async ({ decimals, amount, recipient }: MintParams): Promise<MintResult | null> => {
            if (!wallet) {
                setError('Wallet not connected');
                return null;
            }

            setStatus('pending');
            setError(null);
            setResult(null);

            try {
                // ── 1. Signer from connected wallet ───────────────────────────────
                const { signer: payerSigner } = createWalletTransactionSigner(wallet);
                const payerAddress = payerSigner.address;

                // ── 2. Fresh keypair for the mint account ─────────────────────────
                const mintKeypair = await generateKeyPairSigner();
                const mintAddress = mintKeypair.address;

                // ── 3. Resolve recipient ──────────────────────────────────────────
                const recipientAddress: Address = recipient
                    ? address(recipient)
                    : payerAddress;

                // ── 4. Rent-exempt lamports for the mint account ──────────────────
                const mintSpace = BigInt(getMintSize());
                const rentLamports = await rpc
                    .getMinimumBalanceForRentExemption(mintSpace)
                    .send();

                // ── 5. ATA for the recipient ──────────────────────────────────────
                const [ataAddress] = await findAssociatedTokenPda({
                    owner: recipientAddress,
                    mint: mintAddress,
                    tokenProgram: TOKEN_PROGRAM_ADDRESS,
                });

                // ── 6. Build the four instructions ────────────────────────────────

                // 6a. Allocate space + fund for the mint account
                const createAccountIx = getCreateAccountInstruction({
                    payer: payerSigner as TransactionSigner,
                    newAccount: mintKeypair as TransactionSigner,
                    lamports: rentLamports,
                    space: mintSpace,
                    programAddress: TOKEN_PROGRAM_ADDRESS,
                });

                // 6b. Initialize the mint
                const initMintIx = getInitializeMintInstruction({
                    mint: mintAddress,
                    decimals,
                    mintAuthority: payerAddress,
                    freezeAuthority: payerAddress,
                });

                // 6c. Create the ATA (idempotent — safe to call even if it already exists)
                const createAtaIx = getCreateAssociatedTokenIdempotentInstruction({
                    payer: payerSigner,
                    owner: recipientAddress,
                    mint: mintAddress,
                    ata: ataAddress,          // ← was 'associatedToken', now 'ata'
                    tokenProgram: TOKEN_PROGRAM_ADDRESS,
                });

                // 6d. Mint tokens to the ATA
                const rawAmount = BigInt(Math.round(amount * 10 ** decimals));
                const mintToIx = getMintToInstruction({
                    mint: mintAddress,
                    token: ataAddress,
                    mintAuthority: payerSigner as TransactionSigner,
                    amount: rawAmount,
                });

                // ── 7. Execute as a single transaction ────────────────────────────
                const signature = await executeTransaction(payerSigner as TransactionSigner, [
                    createAccountIx,
                    initMintIx,
                    createAtaIx,
                    mintToIx,
                ]);

                const mintResult: MintResult = {
                    mint: String(mintAddress),
                    tokenAccount: String(ataAddress),
                    signature,
                };

                setResult(mintResult);
                setStatus('success');
                return mintResult;
            } catch (err) {
                const message = err instanceof Error ? err.message : String(err);
                setError(message);
                setStatus('error');
                return null;
            }
        },
        [wallet],
    );

    const reset = useCallback(() => {
        setStatus('idle');
        setResult(null);
        setError(null);
    }, []);

    return { mint, status, result, error, reset };
}