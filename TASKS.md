# #05 SPL Token + Airdrop Tool — TASKS.md

## Мета
Створити власний SPL токен з метаданими та інструментом
для масового розсилання (airdrop). Без написання власного
смарт-контракту — використовуємо існуючі програми Solana.

---

## Стек
- Next.js 14+ (App Router)
- `@solana/web3.js`
- `@solana/spl-token`
- `@metaplex-foundation/umi`
- `@metaplex-foundation/mpl-token-metadata`
- `@solana/wallet-adapter-react`
- TypeScript

---

## Архітектура

```
spl-token-app/
└── app/
    ├── layout.tsx
    ├── page.tsx
    └── components/
    │       ├── CreateToken.tsx    ← створення токена
    │       ├── TokenInfo.tsx      ← інформація про токен
    │       └── AirdropTool.tsx    ← масова розсилка
    └── utils/
        ├── token.ts               ← логіка створення токена
        └── airdrop.ts             ← логіка airdrop
```

**Правило:** вся робота з токенами — у `utils/`.
Компоненти тільки викликають утиліти і показують результат.

---

## Нові концепти (перед стартом прочитай)

### SPL Token Program
Solana має вбудовану програму для токенів — Token Program.
Не треба писати Rust. Потрібно тільки викликати її інструкції.

```
Mint Account        ← "фабрика" токена (decimals, supply, authority)
    ↓
Token Account       ← баланс конкретного гаманця
    ↓
Associated Token    ← стандартна адреса Token Account для гаманця
Account (ATA)           (одна адреса на гаманець на токен)
```

### Metadata (Metaplex)
Token Program не зберігає назву/символ/іконку.
Metaplex Token Metadata Program додає цю інформацію окремо.

```
Mint Account  →  Metadata Account (PDA від Metaplex)
                     name, symbol, uri (посилання на JSON)
```

### Batching транзакцій
Airdrop на 100 адрес = 100 транзакцій.
Solana має ліміт розміру транзакції (1232 bytes).
Кілька transfer можна об'єднати в одну транзакцію.

```ts
// Замість 100 окремих транзакцій — групи по 5-10
const BATCH_SIZE = 5;
const batches = chunk(addresses, BATCH_SIZE);
for (const batch of batches) { ... }
```

---

## Tasks

### Task 1 — Scaffold
- [x] Новий Next.js проєкт `spl-token-app`
- [x] Встановити залежності (spl-token, umi, mpl-token-metadata)
- [x] Налаштувати `layout.tsx` з WalletProvider
- [x] Створити структуру папок

> Встановлення:
> ```bash
> npm install @solana/spl-token \
>   @metaplex-foundation/umi \
>   @metaplex-foundation/umi-bundle-defaults \
>   @metaplex-foundation/mpl-token-metadata
> ```

---

### Task 2 — Створення Mint акаунта
- [ ] Функція `createMint()` у `utils/token.ts`
- [ ] Параметри: `decimals` (скільки знаків після крапки)
- [ ] Повертає адресу Mint акаунта
- [ ] Показати адресу mint після створення

> Підказка: використовуй `createMint` з `@solana/spl-token`
> ```ts
> import { createMint } from "@solana/spl-token";
> const mint = await createMint(connection, payer, mintAuthority, freezeAuthority, decimals);
> ```
> `mintAuthority` — хто може мінтити токени (твій publicKey)
> `freezeAuthority` — хто може заморожувати (можна null)

---

### Task 3 — Додавання метаданих через Metaplex
- [ ] Налаштувати UMI з wallet adapter
- [ ] Завантажити іконку на Arweave або використати URL
- [ ] Створити metadata JSON (name, symbol, image)
- [ ] Прикріпити метадані до Mint через `createV1`

> Підказка: UMI ініціалізація:
> ```ts
> import { createUmi } from "@metaplex-foundation/umi-bundle-defaults";
> import { mplTokenMetadata } from "@metaplex-foundation/mpl-token-metadata";
> const umi = createUmi(connection.rpcEndpoint).use(mplTokenMetadata());
> ```
> Для тесту можна використати будь-який публічний URL як image.
> Metadata URI — JSON файл захостений десь (можна використати
> jsonkeeper.com або власний GitHub Gist для тесту)

---

### Task 4 — Мінтинг токенів
- [ ] Створити Associated Token Account (ATA) для свого гаманця
- [ ] Функція `mintTokens(mint, destination, amount)`
- [ ] Показати баланс токенів після мінтингу

> Підказка:
> ```ts
> import { getOrCreateAssociatedTokenAccount, mintTo } from "@solana/spl-token";
> const ata = await getOrCreateAssociatedTokenAccount(connection, payer, mint, owner);
> await mintTo(connection, payer, mint, ata.address, mintAuthority, amount);
> ```
> `amount` враховує decimals: 1 токен з decimals=6 → передай 1_000_000

---

### Task 5 — TokenInfo компонент
- [x] Input для введення адреси Mint
- [x] Показати: назва, символ, decimals, total supply
- [x] Показати баланс підключеного гаманця для цього токена

> Підказка:
> ```ts
> import { getMint, getAccount } from "@solana/spl-token";
> const mintInfo = await getMint(connection, mintAddress);
> // mintInfo.supply, mintInfo.decimals
> ```

---

### Task 6 — Airdrop Tool
- [x] Textarea для списку адрес (одна адреса на рядок)
- [x] Input для кількості токенів на адресу
- [x] Валідація адрес перед відправкою
- [x] Batching: групи по 5 адрес в одній транзакції
- [x] Прогрес-бар або лічильник виконаних батчів
- [x] Показати підсумок: успішно / з помилкою

> Підказка: один батч = одна транзакція з кількома
> `createTransferInstruction` інструкціями:
> ```ts
> import { createTransferInstruction, createAssociatedTokenAccountInstruction } from "@solana/spl-token";
> const tx = new Transaction();
> for (const addr of batch) {
>   tx.add(createTransferInstruction(sourceAta, destAta, owner, amount));
> }
> await sendAndConfirmTransaction(connection, tx, [payer]);
> ```

---

## Definition of Done
- [ ] Токен створено з назвою, символом і decimals
- [ ] Метадані видно в Phantom після мінтингу
- [ ] Airdrop на 10+ адрес працює через batching
- [ ] Помилки валідації адрес відображаються
- [ ] Прогрес airdrop відображається в реальному часі
- [ ] Немає `any` типів у TypeScript

---

## Що закріплюємо
| Концепт | Де використовується |
|---------|-------------------|
| Mint Account | "фабрика" токена |
| Associated Token Account | стандартна адреса балансу |
| `createMint` | створення нового токена |
| `mintTo` | випуск токенів |
| Metaplex UMI | метадані токена |
| `Transaction` batching | кілька інструкцій в одній tx |
| Transaction size limit | чому потрібен batching |
| `getOrCreateAssociatedTokenAccount` | ATA для отримувача |