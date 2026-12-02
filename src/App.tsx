import { useEffect, useState } from "react";
import type { FormEvent } from "react";
import { CardImage } from "./Card";

function App() {
  return (
    <div>
      <CardImage card={{ rank: "A", suit: "S" }} width={120} />
      <CardImage card={{ rank: "A", suit: "S" }} width={120} />
      <CardImage card={{ rank: "2", suit: "C" }} width={120} />
      <CardImage card={{ rank: "5", suit: "D" }} width={120} />
      <CardImage
        card={{ rank: "7", suit: "H" }}
        isFaceDown={true}
        width={120}
      />
    </div>
  );
}

export default App;
