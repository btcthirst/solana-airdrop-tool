import {
    createAssociatedTokenAccountInstruction,
    createTransferInstruction,
    getAssociatedTokenAddress,
    getAccount,
    TOKEN_PROGRAM_ID,
} from "@solana/spl-token";
import {
    Connection,
    PublicKey,
    Transaction,
} from "@solana/web3.js";
import { WalletContextState } from "@solana/wallet-adapter-react";

const BATCH_SIZE = 5; // адрес в одній транзакції

export type AirdropResult = {
    success: string[];
    failed: string[];
};

export async function airdropTokens(
    connection: Connection,
    wallet: WalletContextState,
    mintAddress: PublicKey,
    recipients: string[],
    amount: number,
    decimals: number = 6,
    onProgress?: (done: number, total: number) => void,
): Promise<AirdropResult> {
    if (!wallet.publicKey || !wallet.sendTransaction) {
        throw new Error("Wallet not connected");
    }

    const owner = wallet.publicKey;
    const rawAmount = BigInt(Math.floor(amount * Math.pow(10, decimals)));
    const result: AirdropResult = { success: [], failed: [] };

    // ATA відправника
    const senderAta = await getAssociatedTokenAddress(mintAddress, owner);

    // Розбиваємо на батчі
    const batches: string[][] = [];
    for (let i = 0; i < recipients.length; i += BATCH_SIZE) {
        batches.push(recipients.slice(i, i + BATCH_SIZE));
    }

    let done = 0;

    for (const batch of batches) {
        try {
            const tx = new Transaction();

            for (const addr of batch) {
                const recipient = new PublicKey(addr);
                const recipientAta = await getAssociatedTokenAddress(mintAddress, recipient);

                // Створити ATA якщо не існує
                try {
                    await getAccount(connection, recipientAta);
                } catch {
                    tx.add(
                        createAssociatedTokenAccountInstruction(
                            owner,
                            recipientAta,
                            recipient,
                            mintAddress,
                        )
                    );
                }

                // Transfer інструкція
                tx.add(
                    createTransferInstruction(
                        senderAta,
                        recipientAta,
                        owner,
                        rawAmount,
                        [],
                        TOKEN_PROGRAM_ID,
                    )
                );
            }

            const latest = await connection.getLatestBlockhash();
            tx.recentBlockhash = latest.blockhash;
            tx.feePayer = owner;

            const signature = await wallet.sendTransaction(tx, connection);
            await connection.confirmTransaction({
                signature,
                blockhash: latest.blockhash,
                lastValidBlockHeight: latest.lastValidBlockHeight,
            });

            result.success.push(...batch);
        } catch (err) {
            console.error("Batch failed:", err);
            result.failed.push(...batch);
        }

        done += batch.length;
        onProgress?.(done, recipients.length);
    }

    return result;
}