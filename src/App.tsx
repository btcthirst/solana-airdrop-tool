import { WalletButton } from "./components/WalletButton";
import { MintForm } from "./components/MintForm";

export default function App() {

  return (
    <div className="relative min-h-screen overflow-x-clip bg-bg1 text-foreground">
      <main className="relative z-10 mx-auto flex min-h-screen max-w-4xl flex-col gap-10 border-x border-border-low px-6 py-16">
        <header className="space-y-3">
          <h1>test how to mint token</h1>
          <WalletButton />
        </header>
        <section>
          <MintForm />
        </section>
      </main>
    </div>
  );
}
