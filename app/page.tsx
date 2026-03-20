"use client"

import { useState } from "react";
import AirdropTool from "./components/AirdropTool";
import CreateToken from "./components/CreateToken";
import MintTokens from "./components/MintTakens";
import TokenInfo from "./components/TokenInfo";
import UpdateToken from "./components/UpdateToken";
import WalletPanel from "./components/WalletPanel";


export default function Home() {
  const [showUpdate, setShowUpdate] = useState(false);
  const toggleUpdate = () => setShowUpdate(!showUpdate);
  return (
    <div className="flex flex-col flex-1 items-center justify-center bg-zinc-50 font-sans dark:bg-black">
      <main className="flex flex-1 w-full max-w-3xl flex-col items-center justify-between py-32 px-16 bg-white dark:bg-black sm:items-start">
        <div>
          <WalletPanel />
        </div>
        <div>
          {showUpdate ? <UpdateToken /> : <CreateToken />}
          <button className="bg-blue-500 text-white px-4 py-2 rounded disabled:opacity-50" onClick={toggleUpdate}>Toggle Update/Create</button>
        </div>
        <div>
          <MintTokens />
        </div>
        <div>
          <TokenInfo />
        </div>
        <div>
          <AirdropTool />
        </div>

      </main>
    </div>
  );
}
