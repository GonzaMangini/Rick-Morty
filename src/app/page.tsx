import React from "react";
import CharacterSelector from "./components/CharacterSelector";

type Character = {
  id: number;
  name: string;
  status: "Alive" | "Dead" | "unknown" | string;
  origin: { name: string };
  image: string; // e.g., https://rickandmortyapi.com/api/character/avatar/1.jpeg
  episode: string[]; // episode URLs
  species: string;
};

type CharactersResponse = {
  info: {
    count: number;
    pages: number;
    next: string | null;
    prev: string | null;
  };
  results: Character[];
};

function shuffle<T>(arr: T[]): T[] {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

async function getCharacters(): Promise<Character[]> {
  const res = await fetch("https://rickandmortyapi.com/api/character", {
    // Revalidate cada 1 hora para no golpear demasiado a la API
    next: { revalidate: 3600 },
  });
  if (!res.ok) {
    throw new Error("No se pudo obtener la lista de personajes");
  }
  const data: CharactersResponse = await res.json();
  return data.results ?? [];
};

export default async function Page() {
  const characters = await getCharacters();

  // Tomamos exactamente 20 personajes y los dividimos en 10 y 10
  const top20 = shuffle(characters.slice(0, 20));
  const col1 = top20.slice(0, 10);
  const col2 = top20.slice(10, 20);

  return (
    <div className="space-y-8">
      <header className="space-y-1">
        <h1 className="text-2xl font-bold text-center">Personajes de Rick & Morty</h1>
        <p className="text-sm text-zinc-500 text-center">Combina dos personajes para saber en que espisodios aparecen estos juntos.</p>
      </header>

      <CharacterSelector col1={col1} col2={col2} />
    </div>
  );
}

