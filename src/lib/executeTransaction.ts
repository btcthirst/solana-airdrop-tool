import {
    createTransactionMessage,
    appendTransactionMessageInstructions,
    setTransactionMessageFeePayerSigner,
    setTransactionMessageLifetimeUsingBlockhash,
    signTransactionMessageWithSigners,
    sendAndConfirmTransactionFactory,
    type TransactionSigner,
    type Instruction,
} from '@solana/kit';
import { rpc, rpcSubscriptions } from './rpc';

const sendAndConfirm = sendAndConfirmTransactionFactory({ rpc, rpcSubscriptions });

/**
 * Build, sign and send a transaction.
 * @returns base58 signature string
 */
export async function executeTransaction(
    signer: TransactionSigner,
    instructions: Instruction[],
): Promise<string> {
    const { value: latestBlockhash } = await rpc.getLatestBlockhash().send();

    const message = setTransactionMessageFeePayerSigner(
        signer,
        setTransactionMessageLifetimeUsingBlockhash(
            latestBlockhash,
            appendTransactionMessageInstructions(
                instructions,
                createTransactionMessage({ version: 0 }),
            ),
        ),
    );

    const signed = await signTransactionMessageWithSigners(message);

    await (sendAndConfirm as (tx: typeof signed, opts: object) => Promise<void>)(
        signed,
        { commitment: 'confirmed' },
    );

    // Return the first signer's signature as base64 (unique tx id)
    const firstKey = Object.keys(signed.signatures)[0];
    const sigBytes = signed.signatures[firstKey as keyof typeof signed.signatures];
    return Buffer.from(sigBytes as Uint8Array).toString('base64');
}