import { createUmi } from "@metaplex-foundation/umi-bundle-defaults";
import {
    mplTokenMetadata,
    createV1,
    TokenStandard,
    fetchMetadataFromSeeds,
    updateV1,
} from "@metaplex-foundation/mpl-token-metadata";
import { walletAdapterIdentity } from "@metaplex-foundation/umi-signer-wallet-adapters";
import {
    publicKey as umiPublicKey,
    percentAmount,
    createSignerFromKeypair,
    signerIdentity,
    generateSigner,
} from "@metaplex-foundation/umi";
import { WalletAdapter } from "@solana/wallet-adapter-base";
import { Keypair } from "@solana/web3.js";

export async function addMetadata(
    wallet: WalletAdapter,
    mintKeypair: Keypair,   // ← передаємо keypair а не просто адресу
    name: string,
    symbol: string,
    uri: string,
) {
    const umi = createUmi("https://api.devnet.solana.com")
        .use(mplTokenMetadata())
        .use(walletAdapterIdentity(wallet));

    // Конвертуємо web3.js Keypair в UMI signer
    const mintSigner = createSignerFromKeypair(umi, {
        publicKey: umiPublicKey(mintKeypair.publicKey.toBase58()),
        secretKey: mintKeypair.secretKey,
    });

    await createV1(umi, {
        mint: mintSigner,           // ← signer а не просто publicKey
        authority: umi.identity,
        name,
        symbol,
        uri,
        sellerFeeBasisPoints: percentAmount(0),
        tokenStandard: TokenStandard.Fungible,
    }).sendAndConfirm(umi);
}

export async function updateMetadata(
    wallet: WalletAdapter,
    mintAddress: string,
    name: string,
    symbol: string,
    uri: string,
) {
    const umi = createUmi("https://api.devnet.solana.com")
        .use(mplTokenMetadata())
        .use(walletAdapterIdentity(wallet));

    // Читаємо існуючі метадані
    const metadata = await fetchMetadataFromSeeds(umi, {
        mint: umiPublicKey(mintAddress),
    });

    await updateV1(umi, {
        mint: umiPublicKey(mintAddress),
        authority: umi.identity,
        data: {
            ...metadata,  // зберігаємо існуючі поля
            name,
            symbol,
            uri,          // ← новий URI на JSON файл
        },
    }).sendAndConfirm(umi);
}