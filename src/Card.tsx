import type { ComponentPropsWithoutRef } from "react";

/** A standard playing card identified by rank and suit. */
export type Card = {
  rank:
    | "2"
    | "3"
    | "4"
    | "5"
    | "6"
    | "7"
    | "8"
    | "9"
    | "T"
    | "J"
    | "Q"
    | "K"
    | "A";
  suit: "C" | "D" | "H" | "S";
};

const BASE_URL = "https://raw.githubusercontent.com/block52/cards/main";

const rankNames: Record<Card["rank"], string> = {
  "2": "Two",
  "3": "Three",
  "4": "Four",
  "5": "Five",
  "6": "Six",
  "7": "Seven",
  "8": "Eight",
  "9": "Nine",
  T: "Ten",
  J: "Jack",
  Q: "Queen",
  K: "King",
  A: "Ace",
};

const suitNames: Record<Card["suit"], string> = {
  C: "Clubs",
  D: "Diamonds",
  H: "Hearts",
  S: "Spades",
};

export type CardImageProps = Omit<
  ComponentPropsWithoutRef<"img">,
  "src" | "alt"
> & {
  card: Card;
  isFaceDown?: boolean;
};

export function CardImage({
  card,
  isFaceDown = false,
  ...props
}: CardImageProps) {
  const src = isFaceDown
    ? `${BASE_URL}/Back.svg`
    : `${BASE_URL}/${card.rank}${card.suit}.svg`;

  const alt = isFaceDown
    ? "Face-down playing card"
    : `${rankNames[card.rank]} of ${suitNames[card.suit]}`;

  return <img {...props} src={src} alt={alt} title={alt} />;
}
