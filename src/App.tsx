import { useEffect, useMemo, useRef, useState } from "react";
import type { Content, NameTag, Photo, Photos, TextStyle } from "./types";
import { designs } from "./designs";
import PosterCanvas from "./components/PosterCanvas";
import Cropper from "./components/Cropper";
import SlotCard from "./components/SlotCard";
import { download, renderPng, renderVideo, videoMode } from "./lib/export";
import { FONTS, ensureFonts } from "./lib/fonts";

async function loadPhoto(file: File): Promise<Photo> {
  const url = URL.createObjectURL(file);
  const img = new Image();
  img.src = url;
  await img.decode();
  return { img, url, name: file.name, zoom: 1, ox: 0, oy: 0 };
}

export default function App() {
  const [designId, setDesignId] = useState(designs[0].id);
  const design = designs.find((d) => d.id === designId)!;
  const [photos, setPhotos] = useState<Photos>([]);
  const [names, setNames] = useState<(NameTag | undefined)[]>([]);
  const [text, setText] = useState<TextStyle>({
    family: "Bebas Neue",
    size: 64,
  });
  const [fontVersion, setFontVersion] = useState(0);
  const [editing, setEditing] = useState<number | null>(null);
  const [playKey, setPlayKey] = useState(0);
  const [holdSec, setHoldSec] = useState(1.5);
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const content: Content = useMemo(
    () => ({ photos, names, text }),
    [photos, names, text],
  );

  // Web fonts must be loaded before canvas can draw them; bump fontVersion so the preview redraws.
  useEffect(() => {
    let live = true;
    ensureFonts([text.family], names.map((n) => n?.text ?? "").join("")).then(
      () => live && setFontVersion((v) => v + 1),
    );
    return () => {
      live = false;
    };
  }, [text.family, names]);

  const setName = (i: number, patch: Partial<NameTag>) =>
    setNames((prev) => {
      const next = [...prev];
      next[i] = { text: "", dx: 0, dy: 0, ...prev[i], ...patch };
      return next;
    });

  const single = useRef<HTMLInputElement>(null);
  const multi = useRef<HTMLInputElement>(null);
  const target = useRef(0);

  const setPhoto = (i: number, p: Photo | undefined) =>
    setPhotos((prev) => {
      const next = [...prev];
      if (prev[i]) URL.revokeObjectURL(prev[i]!.url);
      next[i] = p;
      return next;
    });

  const pick = (i: number) => {
    target.current = i;
    single.current!.click();
  };

  const onSingle = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    setPhoto(target.current, await loadPhoto(file));
    setEditing(target.current); // straight into framing
  };

  // Pick several images at once: they fill empty slots in order.
  const onMulti = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = [...(e.target.files ?? [])];
    e.target.value = "";
    const empty = design.slots.map((_, i) => i).filter((i) => !photos[i]);
    const slots = empty.length ? empty : design.slots.map((_, i) => i);
    const loaded = await Promise.all(
      files.slice(0, slots.length).map(loadPhoto),
    );
    setPhotos((prev) => {
      const next = [...prev];
      loaded.forEach((p, k) => {
        next[slots[k]] = p;
      });
      return next;
    });
  };

  const run = async (label: string, job: () => Promise<void>) => {
    setError(null);
    setBusy(label);
    try {
      await job();
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    }
    setBusy(null);
  };

  const exportPng = () =>
    run("Rendering PNG…", async () =>
      download(await renderPng(design, content), "versus-poster.png"),
    );
  const exportVideo = () =>
    run("Rendering video… 0%", async () => {
      const { blob, ext } = await renderVideo(
        design,
        content,
        holdSec * 1000,
        (f) => setBusy(`Rendering video… ${Math.round(f * 100)}%`),
      );
      download(blob, `versus-animation.${ext}`);
    });

  const editingSlot = editing !== null ? design.slots[editing] : null;
  const editingPhoto = editing !== null ? photos[editing] : undefined;

  return (
    <div className="mx-auto grid min-h-dvh max-w-7xl gap-6 p-4 lg:grid-cols-[1fr_380px] lg:p-8">
      <main className="flex flex-col gap-4">
        <h1 className="text-2xl font-semibold tracking-tight">Versus Cut</h1>
        <PosterCanvas
          design={design}
          content={content}
          playKey={playKey}
          fontVersion={fontVersion}
          onSlotClick={(i) => (photos[i] ? setEditing(i) : pick(i))}
          onNameMove={(i, dx, dy) => setName(i, { dx, dy })}
        />
        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={() => setPlayKey((k) => k + 1)}
            className="rounded-lg bg-white/10 px-3 py-2 text-sm hover:bg-white/20"
          >
            ↻ Replay animation
          </button>
          <div className="flex-1" />
          <label className="flex items-center gap-2 text-xs text-white/60">
            Hold end frame
            <select
              value={holdSec}
              onChange={(e) => setHoldSec(+e.target.value)}
              className="rounded-md bg-white/10 px-2 py-1.5 text-sm text-white"
            >
              {[0.5, 1, 1.5, 2, 3, 5].map((s) => (
                <option key={s} value={s} className="text-black">
                  {s}s
                </option>
              ))}
            </select>
          </label>
          <button
            onClick={exportPng}
            disabled={!!busy}
            className="rounded-lg bg-white/10 px-3 py-2 text-sm hover:bg-white/20 disabled:opacity-50"
          >
            Save PNG
          </button>
          <button
            onClick={exportVideo}
            disabled={!!busy || !videoMode}
            className="rounded-lg bg-[#528bf5] px-4 py-2 text-sm font-medium hover:bg-[#6a9cf7] disabled:opacity-50"
          >
            Save animation
          </button>
        </div>
        {busy && (
          <p className="text-sm text-white/60" role="status">
            {busy}
            {videoMode === "realtime" &&
              " This browser records live, so keep the tab visible until it finishes."}
          </p>
        )}
        {error && (
          <p className="text-sm text-red-300" role="alert">
            {error}
          </p>
        )}
      </main>

      <aside className="flex flex-col gap-6">
        <section className="flex flex-col gap-2">
          <h2 className="text-xs font-semibold uppercase tracking-wider text-white/50">
            Design
          </h2>
          {designs.map((d) => (
            <button
              key={d.id}
              onClick={() => setDesignId(d.id)}
              aria-pressed={d.id === designId}
              className={`rounded-xl p-3 text-left ring-1 ${d.id === designId ? "bg-[#528bf5]/15 ring-[#528bf5]" : "bg-white/5 ring-white/10 hover:bg-white/10"}`}
            >
              <div className="text-sm font-medium">{d.name}</div>
              <div className="text-xs text-white/50">{d.description}</div>
            </button>
          ))}
        </section>

        <section className="flex flex-col gap-2">
          <div className="flex items-center justify-between">
            <h2 className="text-xs font-semibold uppercase tracking-wider text-white/50">
              Players
            </h2>
            <button
              onClick={() => multi.current!.click()}
              className="text-xs text-[#8fb1fa] hover:underline"
            >
              Add several photos at once
            </button>
          </div>
          {design.slots.map((slot, i) => (
            <SlotCard
              key={slot.id}
              slot={slot}
              photo={photos[i]}
              name={names[i]}
              onUpload={() => pick(i)}
              onAdjust={() => setEditing(i)}
              onRemove={() => setPhoto(i, undefined)}
              onName={(t) => setName(i, { text: t })}
              onResetName={() => setName(i, { dx: 0, dy: 0 })}
            />
          ))}
          <p className="text-xs text-white/40">
            Drag a name on the poster to move it. Names too wide for their slot
            shrink to fit.
          </p>
        </section>

        <section className="flex flex-col gap-3">
          <h2 className="text-xs font-semibold uppercase tracking-wider text-white/50">
            Name text
          </h2>
          <label className="flex items-center gap-3 text-xs text-white/60">
            <span className="w-10">Font</span>
            <select
              value={text.family}
              onChange={(e) =>
                setText((t) => ({ ...t, family: e.target.value }))
              }
              className="flex-1 rounded-md bg-white/10 px-2 py-1.5 text-sm text-white"
            >
              {FONTS.map((f) => (
                <option
                  key={f}
                  value={f}
                  className="text-black"
                  style={{ fontFamily: `"${f}"` }}
                >
                  {f}
                </option>
              ))}
            </select>
          </label>
          <label className="flex items-center gap-3 text-xs text-white/60">
            <span className="w-10">Size</span>
            <input
              type="range"
              min={24}
              max={140}
              step={1}
              value={text.size}
              onChange={(e) =>
                setText((t) => ({ ...t, size: +e.target.value }))
              }
              className="flex-1 accent-[#528bf5]"
            />
            <span className="w-8 text-right tabular-nums text-white/80">
              {text.size}
            </span>
          </label>
        </section>
      </aside>

      <input
        ref={single}
        type="file"
        accept="image/*"
        hidden
        onChange={onSingle}
      />
      <input
        ref={multi}
        type="file"
        accept="image/*"
        multiple
        hidden
        onChange={onMulti}
      />

      {editingSlot && editingPhoto && (
        <Cropper
          key={editing}
          photo={editingPhoto}
          slot={editingSlot}
          onCancel={() => setEditing(null)}
          onApply={(v) => {
            setPhotos((p) =>
              p.map((x, i) => (i === editing && x ? { ...x, ...v } : x)),
            );
            setEditing(null);
          }}
        />
      )}
    </div>
  );
}
