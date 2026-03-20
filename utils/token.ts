import {
    ASSOCIATED_TOKEN_PROGRAM_ID,
    createAssociatedTokenAccountInstruction,
    createInitializeMint2Instruction,
    createMintToInstruction,
    getAccount,
    getAssociatedTokenAddress,
    getMinimumBalanceForRentExemptMint,
    MINT_SIZE,
    TOKEN_PROGRAM_ID,
} from "@solana/spl-token";
import { WalletContextState } from "@solana/wallet-adapter-react";
import { Connection, Keypair, PublicKey, SystemProgram, Transaction } from "@solana/web3.js";

export async function createTokenMint(
    connection: Connection,
    payer: PublicKey,
    sendTransaction: (tx: Transaction, connection: Connection) => Promise<string>,
    decimals: number = 6
): Promise<PublicKey> {
    // Генеруємо keypair для mint акаунта
    const mintKeypair = Keypair.generate();

    // Скільки SOL потрібно для rent-exempt
    const lamports = await getMinimumBalanceForRentExemptMint(connection);

    const tx = new Transaction().add(
        // Створити акаунт для mint
        SystemProgram.createAccount({
            fromPubkey: payer,
            newAccountPubkey: mintKeypair.publicKey,
            space: MINT_SIZE,
            lamports,
            programId: TOKEN_PROGRAM_ID,
        }),
        // Ініціалізувати mint
        createInitializeMint2Instruction(
            mintKeypair.publicKey,
            decimals,
            payer,          // mintAuthority
            null,           // freezeAuthority
            TOKEN_PROGRAM_ID
        )
    );


    // Підписуємо mintKeypair (новий акаунт) + гаманець підписує через sendTransaction
    const signature = await sendTransaction(tx, connection);

    // Чекаємо підтвердження
    const latest = await connection.getLatestBlockhash();
    await connection.confirmTransaction({
        signature,
        blockhash: latest.blockhash,
        lastValidBlockHeight: latest.lastValidBlockHeight,
    });

    return mintKeypair.publicKey;
}

export async function mintTokens(
    connection: Connection,
    wallet: WalletContextState,
    mintAddress: PublicKey,
    amount: number,
    decimals: number = 6
): Promise<string> {
    if (!wallet.publicKey || !wallet.sendTransaction) {
        throw new Error("Wallet not connected");
    }

    const owner = wallet.publicKey;

    // Отримати або створити ATA
    const ata = await getAssociatedTokenAddress(
        mintAddress,
        owner,
        false,
        TOKEN_PROGRAM_ID,
        ASSOCIATED_TOKEN_PROGRAM_ID
    );

    const tx = new Transaction();

    // Перевірити чи ATA вже існує
    try {
        await getAccount(connection, ata);
    } catch {
        // ATA не існує — додаємо інструкцію створення
        tx.add(
            createAssociatedTokenAccountInstruction(
                owner,      // payer
                ata,        // ATA адреса
                owner,      // owner
                mintAddress,
            )
        );
    }

    // Додати інструкцію mint
    // amount враховує decimals: 1 токен з decimals=6 → 1_000_000
    const rawAmount = amount * Math.pow(10, decimals);
    tx.add(
        createMintToInstruction(
            mintAddress,
            ata,
            owner,          // mintAuthority
            BigInt(Math.floor(rawAmount)),
        )
    );

    const latest = await connection.getLatestBlockhash();
    tx.recentBlockhash = latest.blockhash;
    tx.feePayer = owner;

    const signature = await wallet.sendTransaction(tx, connection);
    await connection.confirmTransaction({
        signature,
        blockhash: latest.blockhash,
        lastValidBlockHeight: latest.lastValidBlockHeight,
    });

    return ata.toBase58();
}

export async function getTokenBalance(
    connection: Connection,
    mintAddress: PublicKey,
    owner: PublicKey,
    decimals: number = 6
): Promise<number> {
    try {
        const ata = await getAssociatedTokenAddress(mintAddress, owner);
        const account = await getAccount(connection, ata);
        return Number(account.amount) / Math.pow(10, decimals);
    } catch {
        return 0; // ATA не існує — баланс 0
    }
}