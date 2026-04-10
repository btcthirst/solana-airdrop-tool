/**
 * mintToken.ts
 * ─────────────────────────────────────────────────────────────────────────────
 * Full SPL-token mint flow using @solana-program/token instruction plans:
 *   getCreateMintInstructionPlan      → allocates + initializes the Mint account
 *   getMintToATAInstructionPlanAsync  → creates ATA (idempotent) + mints tokens
 *
 * Both plans are merged into one sequential plan and executed in a single tx.
 *
 * NOTE: ATA helpers live inside @solana-program/token — there is NO separate
 *       @solana-program/associated-token-account package on npm.
 * ─────────────────────────────────────────────────────────────────────────────
 */

import {
    generateKeyPairSigner,
    createTransactionMessage,
    setTransactionMessageFeePayerSigner,
    setTransactionMessageLifetimeUsingBlockhash,
    signTransactionMessageWithSigners,
    sendAndConfirmTransactionFactory,
    appendTransactionMessageInstructions,
    sequentialInstructionPlan,
    flattenInstructionPlan,
    type TransactionSigner,
    type Address,
    Instruction,
} from '@solana/kit';

import {
    findAssociatedTokenPda,
    getCreateMintInstructionPlan,
    getMintToATAInstructionPlanAsync,
    TOKEN_PROGRAM_ADDRESS,
} from '@solana-program/token';

import { rpc, rpcSubscriptions } from './rpc';

export interface MintTokenParams {
    /** Wallet that will pay for rent/fees and act as mint authority */
    payer: TransactionSigner;
    /** Recipient wallet address (defaults to payer if omitted) */
    recipient?: Address;
    /** Number of decimal places for the token (0-9) */
    decimals?: number;
    /** Raw amount to mint (before decimals). e.g. 1_000_000 for 1 token with 6 decimals */
    amount?: bigint;
}

export interface MintTokenResult {
    /** Address of the newly created Mint account */
    mint: Address;
    /** Address of the newly created Token Account */
    tokenAccount: Address;
    /** Transaction signature as base64 string */
    signature: string;
}

export async function mintToken({
    payer,
    recipient,
    decimals = 6,
    amount = 1_000_000n,
}: MintTokenParams): Promise<MintTokenResult> {
    const owner = (recipient ?? payer.address) as Address;

    // ── 1. Fresh keypair for the new Mint account ─────────────────────────────
    const mintKp = await generateKeyPairSigner();

    // ── 2. Build instruction plans ────────────────────────────────────────────
    // Plan A: System::CreateAccount + Token::InitializeMint2
    const createMintPlan = getCreateMintInstructionPlan({
        payer,
        newMint: mintKp,
        decimals,
        mintAuthority: payer.address,
        freezeAuthority: null,
    });

    // Plan B: ATA::CreateIdempotent + Token::MintToChecked
    const mintToAtaPlan = await getMintToATAInstructionPlanAsync({
        payer,
        mint: mintKp.address,
        mintAuthority: payer,
        owner,
        amount,
        decimals,
    });

    // Combine into a single sequential plan and flatten to IInstruction[]
    const instructions = flattenInstructionPlan(
        sequentialInstructionPlan([createMintPlan, mintToAtaPlan]),
    ).filter(node => node.kind === 'single').map(node => (node as { kind: 'single', instruction: Instruction }).instruction);

    // ── 3. Build, sign and send ───────────────────────────────────────────────
    const { value: latestBlockhash } = await rpc.getLatestBlockhash().send();

    const message = setTransactionMessageFeePayerSigner(
        payer,
        setTransactionMessageLifetimeUsingBlockhash(
            latestBlockhash,
            appendTransactionMessageInstructions(
                instructions,
                createTransactionMessage({ version: 0 }),
            ),
        ),
    );

    const signed = await signTransactionMessageWithSigners(message);

    const sendAndConfirm = sendAndConfirmTransactionFactory({ rpc, rpcSubscriptions });
    await (sendAndConfirm as (tx: typeof signed, opts: object) => Promise<void>)(signed, {
        commitment: 'confirmed',
    });

    const firstKey = Object.keys(signed.signatures)[0];
    const sigBytes = signed.signatures[firstKey as keyof typeof signed.signatures];
    const signature = btoa(String.fromCharCode(...(sigBytes as Uint8Array)));
    const [ataAddress] = await findAssociatedTokenPda({
        owner: owner,
        mint: mintKp.address,
        tokenProgram: TOKEN_PROGRAM_ADDRESS,
    });

    return { mint: mintKp.address, tokenAccount: ataAddress, signature };
}