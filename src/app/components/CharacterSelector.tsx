"use client";

import Image from "next/image";
import React, { useEffect, useMemo, useState } from "react";

// Tipo mínimo necesario para el cliente
export type CharacterClient = {
  id: number;
  name: string;
  status: "Alive" | "Dead" | "unknown" | string;
  origin: { name: string };
  image: string;
  episode: string[];
  species: string;
};

type Episode = {
  id: number;
  name: string;
  episode: string; // e.g., "S01E01"
  air_date: string;
};

function StatusBadge({ status }: { status: CharacterClient["status"] }) {
  const isAlive = status === "Alive";
  const color = isAlive ? "bg-green-600" : status === "Dead" ? "bg-red-600" : "bg-zinc-600";
  const label = isAlive ? "Vivo" : status === "Dead" ? "No vivo" : "Desconocido";
  return (
    <span className={`inline-block rounded-full px-2 py-0.5 text-xs text-white ${color}`}>
      {label}
    </span>
  );
}

function SelectableCard({
  c,
  selected,
  onToggle,
  group,
  disabled = false,
}: {
  c: CharacterClient;
  selected: boolean;
  onToggle: (id: number, group: "g1" | "g2") => void;
  group: "g1" | "g2";
  disabled?: boolean;
}) {
  return (
    <button
      type="button"
      onClick={() => !disabled && onToggle(c.id, group)}
      disabled={disabled}
      title={disabled ? "Este personaje ya está seleccionado en el otro grupo" : undefined}
      className={`flex items-start gap-3 rounded-lg border p-3 text-left shadow-sm ring-1 transition
      ${selected ? "border-blue-500 ring-blue-500/40" : "border-zinc-200/30 ring-black/5 dark:border-zinc-700/50"}
      ${disabled ? "opacity-50 cursor-not-allowed" : "hover:shadow-md hover:ring-blue-500/20 cursor-pointer"}`}
      style={selected ? ({ animation: "selectPop .18s ease-out, selectGlow .8s ease-out" } as React.CSSProperties) : undefined}
    >
      <div className="shrink-0 overflow-hidden rounded-md ring-1 ring-black/10">
        <Image
          src={c.image}
          alt={c.name}
          width={64}
          height={64}
          className="h-16 w-16 object-cover"
        />
      </div>
      <div className="flex min-w-0 flex-col">
        <h3 className="truncate text-sm font-semibold">{c.name}</h3>
        <p className="truncate text-xs text-zinc-500">Especie: {c.species || "Desconocida"}</p>
        <div className="mt-2">
          <StatusBadge status={c.status} />
        </div>
      </div>
    </button>
  );
}

export default function CharacterSelector({
  col1,
  col2,
}: {
  col1: CharacterClient[];
  col2: CharacterClient[];
}) {
  // Paginación independiente por grupo
  const [page1, setPage1] = useState(1);
  const [page2, setPage2] = useState(1);
  type CharactersPage = { info: { count: number; pages: number; next: string | null; prev: string | null }; results: CharacterClient[] };
  const [list1, setList1] = useState<CharacterClient[]>(col1);
  const [list2, setList2] = useState<CharacterClient[]>(col2);
  const [info1, setInfo1] = useState<CharactersPage["info"] | null>(null);
  const [info2, setInfo2] = useState<CharactersPage["info"] | null>(null);
  const [loadingList1, setLoadingList1] = useState(false);
  const [loadingList2, setLoadingList2] = useState(false);
  const [errorList1, setErrorList1] = useState<string | null>(null);
  const [errorList2, setErrorList2] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    async function load() {
      try {
        setLoadingList1(true);
        setErrorList1(null);
        const res = await fetch(`https://rickandmortyapi.com/api/character?page=${page1}`);
        if (!res.ok) throw new Error("No se pudo cargar Character #1");
        const data: CharactersPage = await res.json();
        if (!cancelled) {
          setList1(data.results);
          setInfo1(data.info);
        }
      } catch (e: unknown) {
        if (!cancelled) setErrorList1(e instanceof Error ? e.message : "Error desconocido");
      } finally {
        if (!cancelled) setLoadingList1(false);
      }
    }
    load();
    return () => { cancelled = true; };
  }, [page1]);

  useEffect(() => {
    let cancelled = false;
    async function load() {
      try {
        setLoadingList2(true);
        setErrorList2(null);
        const res = await fetch(`https://rickandmortyapi.com/api/character?page=${page2}`);
        if (!res.ok) throw new Error("No se pudo cargar Character #2");
        const data: CharactersPage = await res.json();
        if (!cancelled) {
          setList2(data.results);
          setInfo2(data.info);
        }
      } catch (e: unknown) {
        if (!cancelled) setErrorList2(e instanceof Error ? e.message : "Error desconocido");
      } finally {
        if (!cancelled) setLoadingList2(false);
      }
    }
    load();
    return () => { cancelled = true; };
  }, [page2]);

  // Selección restringida: 1 por grupo (persistente al paginar)
  const [selected1, setSelected1] = useState<number | null>(null);
  const [selected2, setSelected2] = useState<number | null>(null);
  const [selectedChar1, setSelectedChar1] = useState<CharacterClient | null>(null);
  const [selectedChar2, setSelectedChar2] = useState<CharacterClient | null>(null);

  const toggle = (id: number, group: "g1" | "g2") => {
    if (group === "g1") {
      setSelected1((prev) => (prev === id ? null : id));
      setSelectedChar1((prev) => (prev && prev.id === id ? null : (list1.find((c) => c.id === id) ?? prev)));
    } else {
      setSelected2((prev) => (prev === id ? null : id));
      setSelectedChar2((prev) => (prev && prev.id === id ? null : (list2.find((c) => c.id === id) ?? prev)));
    }
  };

  // Nota: mantenemos objetos seleccionados aunque cambie la página

  // Calcular episodios compartidos entre ambos seleccionados
  const [sharedEpisodes, setSharedEpisodes] = useState<
    { id: number; name: string; episode: string; air_date: string }[]
  >([]);
  const [loadingEpisodes, setLoadingEpisodes] = useState(false);
  const [episodesError, setEpisodesError] = useState<string | null>(null);

  // Episodios individuales por personaje seleccionado
  const [episodes1, setEpisodes1] = useState<Episode[]>([]);
  const [episodes2, setEpisodes2] = useState<Episode[]>([]);
  const [loading1, setLoading1] = useState(false);
  const [loading2, setLoading2] = useState(false);
  const [error1, setError1] = useState<string | null>(null);
  const [error2, setError2] = useState<string | null>(null);
  const duplicateErrorMsg = "No puedes seleccionar el mismo personaje en ambos grupos.";
  const isDuplicateSelection = useMemo(() => {
    if (!selectedChar1 || !selectedChar2) return false;
    return selectedChar1.id === selectedChar2.id;
  }, [selectedChar1, selectedChar2]);

  const [clearing, setClearing] = useState(false);
  const [clearedTick, setClearedTick] = useState(0);
  const clearSelection = () => {
    if (!selectedChar1 && !selectedChar2) return; // nada que limpiar
    setClearing(true);
    // Espera la animación y luego limpia
    setTimeout(() => {
      setSelected1(null);
      setSelected2(null);
      setSelectedChar1(null);
      setSelectedChar2(null);
      setClearing(false);
      setClearedTick((x) => x + 1);
    }, 350);
  };

  useEffect(() => {
    const c1 = selectedChar1;
    const c2 = selectedChar2;
    setSharedEpisodes([]);
    setEpisodesError(null);

    if (!c1 || !c2) return;
    if (c1.id === c2.id) {
      // Selección duplicada: limpiar episodios compartidos y setear error
      setSharedEpisodes([]);
      setEpisodesError(duplicateErrorMsg);
      return;
    }

    const set1 = new Set(c1.episode);
    const inter = c2.episode.filter((e) => set1.has(e));
    if (inter.length === 0) {
      setSharedEpisodes([]);
      return;
    }

    const ids = inter
      .map((url) => url.split("/").pop())
      .filter(Boolean)
      .map((x) => Number(x))
      .filter((n) => !Number.isNaN(n));

    async function fetchEpisodes(ids: number[]) {
      try {
        setLoadingEpisodes(true);
        // API permite batch: /api/episode/[1,2,3]
        const path = ids.length === 1 ? `${ids[0]}` : `[${ids.join(",")}]`;
        const res = await fetch(`https://rickandmortyapi.com/api/episode/${path}`);
        if (!res.ok) throw new Error("No se pudieron obtener los episodios");
        const data = await res.json();
        const arr: Episode[] = Array.isArray(data) ? (data as Episode[]) : [data as Episode];
        setSharedEpisodes(
          arr.map((e: Episode) => ({ id: e.id, name: e.name, episode: e.episode, air_date: e.air_date }))
        );
      } catch (err: unknown) {
        const msg = err instanceof Error ? err.message : "Error desconocido al cargar episodios";
        setEpisodesError(msg);
      } finally {
        setLoadingEpisodes(false);
      }
    }

    fetchEpisodes(ids);
  }, [selected1, selected2, selectedChar1, selectedChar2]);

  // Fetch episodios individuales grupo 1
  useEffect(() => {
    const c1 = selectedChar1;
    setEpisodes1([]);
    setError1(null);
    if (!c1) return;
    const ids = c1.episode
      .map((url) => url.split("/").pop() as string)
      .filter(Boolean)
      .map((x) => Number(x))
      .filter((n) => !Number.isNaN(n));
    if (ids.length === 0) return;
    async function load() {
      try {
        setLoading1(true);
        const path = ids.length === 1 ? `${ids[0]}` : `[${ids.join(",")}]`;
        const res = await fetch(`https://rickandmortyapi.com/api/episode/${path}`);
        if (!res.ok) throw new Error("No se pudieron obtener episodios del Grupo 1");
        const data = await res.json();
        const arr: Episode[] = Array.isArray(data) ? (data as Episode[]) : [data as Episode];
        setEpisodes1(arr.sort((a, b) => a.id - b.id));
      } catch (err: unknown) {
        setError1(err instanceof Error ? err.message : "Error desconocido en Grupo 1");
      } finally {
        setLoading1(false);
      }
    }
    load();
  }, [selectedChar1]);

  // Fetch episodios individuales grupo 2
  useEffect(() => {
    const c2 = selectedChar2;
    setEpisodes2([]);
    setError2(null);
    if (!c2) return;
    const ids = c2.episode
      .map((url) => url.split("/").pop() as string)
      .filter(Boolean)
      .map((x) => Number(x))
      .filter((n) => !Number.isNaN(n));
    if (ids.length === 0) return;
    async function load() {
      try {
        setLoading2(true);
        const path = ids.length === 1 ? `${ids[0]}` : `[${ids.join(",")}]`;
        const res = await fetch(`https://rickandmortyapi.com/api/episode/${path}`);
        if (!res.ok) throw new Error("No se pudieron obtener episodios del Grupo 2");
        const data = await res.json();
        const arr: Episode[] = Array.isArray(data) ? (data as Episode[]) : [data as Episode];
        setEpisodes2(arr.sort((a, b) => a.id - b.id));
      } catch (err: unknown) {
        setError2(err instanceof Error ? err.message : "Error desconocido en Grupo 2");
      } finally {
        setLoading2(false);
      }
    }
    load();
  }, [selectedChar2]);

  return (
    <>
      <section className="grid gap-8 md:grid-cols-2">
        <div className="rounded-xl border border-zinc-200/30 p-4 dark:border-zinc-700/50">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="text-lg font-semibold">Character #1</h2>
            <div className="flex items-center gap-2">
              <button
                type="button"
                className="rounded-md border border-zinc-300 px-2 py-1 text-xs disabled:opacity-50 dark:border-zinc-600"
                onClick={() => setPage1((p) => Math.max(1, p - 1))}
                disabled={loadingList1 || !info1?.prev}
              >Prev</button>
              <span className="text-xs text-zinc-500">Pág. {page1}{info1?.pages ? ` / ${info1.pages}` : ''}</span>
              <button
                type="button"
                className="rounded-md border border-zinc-300 px-2 py-1 text-xs disabled:opacity-50 dark:border-zinc-600"
                onClick={() => setPage1((p) => p + 1)}
                disabled={loadingList1 || !info1?.next}
              >Next</button>
            </div>
          </div>
          <div className="max-h-96 overflow-auto pr-1 custom-scroll">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              {loadingList1 && (
                Array.from({ length: 6 }).map((_, i) => (
                  <div key={i} className="flex gap-3 rounded-lg border border-zinc-200/30 p-3 ring-1 ring-black/5 dark:border-zinc-700/50">
                    <div className="h-16 w-16 rounded-md skeleton" />
                    <div className="flex-1 space-y-2">
                      <div className="skeleton skeleton-line w-40" />
                      <div className="skeleton skeleton-line w-24" />
                    </div>
                  </div>
                ))
              )}
              {!loadingList1 && errorList1 && (
                <p className="col-span-2 text-sm text-red-500">{errorList1}</p>
              )}
              {!loadingList1 && !errorList1 && list1.map((c) => (
                <SelectableCard
                  key={c.id}
                  c={c}
                  selected={selected1 === c.id}
                  onToggle={toggle}
                  group="g1"
                  disabled={selectedChar2 !== null && selectedChar2.id === c.id}
                />
              ))}
            </div>
          </div>
        </div>

        <div className="rounded-xl border border-zinc-200/30 p-4 dark:border-zinc-700/50">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="text-lg font-semibold">Character #2</h2>
            <div className="flex items-center gap-2">
              <button
                type="button"
                className="rounded-md border border-zinc-300 px-2 py-1 text-xs disabled:opacity-50 dark:border-zinc-600"
                onClick={() => setPage2((p) => Math.max(1, p - 1))}
                disabled={loadingList2 || !info2?.prev}
              >Prev</button>
              <span className="text-xs text-zinc-500">Pág. {page2}{info2?.pages ? ` / ${info2.pages}` : ''}</span>
              <button
                type="button"
                className="rounded-md border border-zinc-300 px-2 py-1 text-xs disabled:opacity-50 dark:border-zinc-600"
                onClick={() => setPage2((p) => p + 1)}
                disabled={loadingList2 || !info2?.next}
              >Next</button>
            </div>
          </div>
          <div className="max-h-96 overflow-auto pr-1 custom-scroll">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              {loadingList2 && (
                Array.from({ length: 6 }).map((_, i) => (
                  <div key={i} className="flex gap-3 rounded-lg border border-zinc-200/30 p-3 ring-1 ring-black/5 dark:border-zinc-700/50">
                    <div className="h-16 w-16 rounded-md skeleton" />
                    <div className="flex-1 space-y-2">
                      <div className="skeleton skeleton-line w-40" />
                      <div className="skeleton skeleton-line w-24" />
                    </div>
                  </div>
                ))
              )}
              {!loadingList2 && errorList2 && (
                <p className="col-span-2 text-sm text-red-500">{errorList2}</p>
              )}
              {!loadingList2 && !errorList2 && list2.map((c) => (
                <SelectableCard
                  key={c.id}
                  c={c}
                  selected={selected2 === c.id}
                  onToggle={toggle}
                  group="g2"
                  disabled={selectedChar1 !== null && selectedChar1.id === c.id}
                />
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Combined bottom section: selected characters + shared episodes in the middle */}
      {(() => {
        const allCleared = !selectedChar1 && !selectedChar2;
        const animClass = clearing
          ? 'animate-[fadeOutSoft_0.35s_ease_forwards]'
          : allCleared
          ? 'animate-[fadeInUp_0.3s_ease]'
          : '';
        return (
          <section key={`combined-${clearedTick}`} className={`mt-8 rounded-xl border border-zinc-200/30 p-4 dark:border-zinc-700/50 ${animClass}`}>
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-lg font-semibold">Personajes Seleccionados</h2>
              <button
                type="button"
                onClick={clearSelection}
                className="rounded-md border border-zinc-300 px-3 py-1 text-sm hover:bg-zinc-100 dark:border-zinc-600 dark:hover:bg-zinc-800"
              >
                Limpiar selección
              </button>
            </div>
            <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
              {/* Left: Selected from Group 1 */}
              <div className="rounded-lg border border-zinc-200/30 p-3 dark:border-zinc-700/50">
                <h3 className="mb-2 text-sm font-semibold">Grupo 1</h3>
                {selectedChar1 ? (
                  <>
                    <SelectableCard c={selectedChar1} selected={true} onToggle={(id, group) => toggle(id, group)} group="g1" />
                    <div className="mt-3">
                      <h4 className="mb-1 text-xs font-semibold uppercase tracking-wide text-zinc-500">Episodios</h4>
                      {loading1 ? (
                        <ul className="space-y-1">
                          {Array.from({ length: 6 }).map((_, i) => (
                            <li key={i} className="flex items-center justify-between rounded border border-zinc-200/30 p-2 text-xs dark:border-zinc-700/50">
                              <span className="skeleton skeleton-line w-36" />
                              <span className="skeleton skeleton-line w-16" />
                            </li>
                          ))}
                        </ul>
                      ) : error1 ? (
                        <p className="text-sm text-red-500">{error1}</p>
                      ) : episodes1.length === 0 ? (
                        <p className="text-sm text-zinc-500">Sin episodios.</p>
                      ) : (
                        <ul className="space-y-1">
                          {episodes1.map((e, idx) => (
                            <li
                              key={e.id}
                              className="flex items-center justify-between rounded border border-zinc-200/30 p-2 text-xs dark:border-zinc-700/50"
                              style={{ animation: "fadeInUp .35s ease both", animationDelay: `${idx * 60}ms` }}
                            >
                              <span className="font-medium">{e.name}</span>
                              <span className="text-zinc-500">{e.episode}</span>
                            </li>
                          ))}
                        </ul>
                      )}
                    </div>
                  </>
                ) : (
                  <p className="text-sm text-zinc-500">Elige un personaje del Grupo 1.</p>
                )}
              </div>

              {/* Center: Shared episodes */}
              <div className="rounded-lg border border-zinc-200/30 p-3 dark:border-zinc-700/50">
                <h3 className="mb-2 text-sm font-semibold">Episodios en común</h3>
                {isDuplicateSelection ? (
                  <p className="text-sm text-red-600">{duplicateErrorMsg}</p>
                ) : selected1 === null || selected2 === null ? (
                  <p className="text-sm text-zinc-500">Selecciona 1 personaje de cada grupo.</p>
                ) : loadingEpisodes ? (
                  <ul className="space-y-2">
                    {Array.from({ length: 4 }).map((_, i) => (
                      <li key={i} className="flex items-center justify-between rounded-md border border-zinc-200/30 p-2 text-sm dark:border-zinc-700/50">
                        <span className="skeleton skeleton-line w-48" />
                        <span className="skeleton skeleton-line w-24" />
                      </li>
                    ))}
                  </ul>
                ) : episodesError ? (
                  <p className="text-sm text-red-500">{episodesError}</p>
                ) : sharedEpisodes.length === 0 ? (
                  <p className="text-sm text-zinc-500">No comparten episodios.</p>
                ) : (
                  <ul className="space-y-2">
                    {sharedEpisodes
                      .sort((a, b) => a.id - b.id)
                      .map((e, idx) => (
                        <li
                          key={e.id}
                          className="flex items-center justify-between rounded-md border border-zinc-200/30 p-2 text-sm dark:border-zinc-700/50"
                          style={{ animation: "fadeInUp .35s ease both", animationDelay: `${idx * 70}ms` }}
                        >
                          <span className="font-medium">{e.name}</span>
                          <span className="text-zinc-500">{e.episode} · {e.air_date}</span>
                        </li>
                      ))}
                  </ul>
                )}
              </div>

              {/* Right: Selected from Group 2 */}
              <div className="rounded-lg border border-zinc-200/30 p-3 dark:border-zinc-700/50">
                <h3 className="mb-2 text-sm font-semibold">Grupo 2</h3>
                {selectedChar2 ? (
                  <>
                    <SelectableCard c={selectedChar2} selected={true} onToggle={(id, group) => toggle(id, group)} group="g2" />
                    <div className="mt-3">
                      <h4 className="mb-1 text-xs font-semibold uppercase tracking-wide text-zinc-500">Episodios</h4>
                      {loading2 ? (
                        <ul className="space-y-1">
                          {Array.from({ length: 6 }).map((_, i) => (
                            <li key={i} className="flex items-center justify-between rounded border border-zinc-200/30 p-2 text-xs dark:border-zinc-700/50">
                              <span className="skeleton skeleton-line w-36" />
                              <span className="skeleton skeleton-line w-16" />
                            </li>
                          ))}
                        </ul>
                      ) : error2 ? (
                        <p className="text-sm text-red-500">{error2}</p>
                      ) : episodes2.length === 0 ? (
                        <p className="text-sm text-zinc-500">Sin episodios.</p>
                      ) : (
                        <ul className="space-y-1">
                          {episodes2.map((e, idx) => (
                            <li
                              key={e.id}
                              className="flex items-center justify-between rounded border border-zinc-200/30 p-2 text-xs dark:border-zinc-700/50"
                              style={{ animation: "fadeInUp .35s ease both", animationDelay: `${idx * 60}ms` }}
                            >
                              <span className="font-medium">{e.name}</span>
                              <span className="text-zinc-500">{e.episode}</span>
                            </li>
                          ))}
                        </ul>
                      )}
                    </div>
                  </>
                ) : (
                  <p className="text-sm text-zinc-500">Elige un personaje del Grupo 2.</p>
                )}
              </div>
            </div>
          </section>
        );
      })()}
    </>
  );
}
