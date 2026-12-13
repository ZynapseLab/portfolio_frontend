import { useRef, useState, type PointerEvent } from "react";
import { useTranslations, type Lang } from "../../i18n/utils";
import { BRUSH_WIDTH, prepareDigit } from "./prepareDigit";

type Status = "idle" | "empty" | "multiple" | "loading" | "running" | "error" | number;
type Predict = Awaited<ReturnType<typeof import("./model").loadModel>>;

export default function DigitRecognizer({ lang }: { lang: Lang }) {
  const t = useTranslations(lang);
  const canvas = useRef<HTMLCanvasElement>(null);
  const predict = useRef<Predict | null>(null);
  const [status, setStatus] = useState<Status>("idle");
  const busy = status === "loading" || status === "running";

  function draw(event: PointerEvent<HTMLCanvasElement>) {
    const surface = event.currentTarget;
    const start = event.type === "pointerdown";
    if (busy || !event.isPrimary) return;
    if (start) {
      if (event.button !== 0) return;
      surface.setPointerCapture(event.pointerId);
      setStatus("idle");
    } else if (!surface.hasPointerCapture(event.pointerId)) return;

    const rect = surface.getBoundingClientRect();
    const x = (event.clientX - rect.left) * surface.width / rect.width;
    const y = (event.clientY - rect.top) * surface.height / rect.height;
    const ctx = surface.getContext("2d")!;
    ctx.beginPath();
    if (start) ctx.moveTo(x, y);
    else ctx.moveTo(last.current.x, last.current.y);
    ctx.lineTo(x, y);
    ctx.lineWidth = BRUSH_WIDTH;
    ctx.lineCap = "round";
    ctx.strokeStyle = "white";
    ctx.stroke();
    last.current = { x, y };
  }

  const last = useRef({ x: 0, y: 0 });

  function clear() {
    const surface = canvas.current!;
    surface.getContext("2d")!.clearRect(0, 0, surface.width, surface.height);
    setStatus("idle");
  }

  async function recognize() {
    try {
      const pixels = prepareDigit(canvas.current!);
      if (!pixels) return setStatus("empty");
      if (pixels === "multiple") return setStatus("multiple");
      if (!predict.current) {
        setStatus("loading");
        const { loadModel } = await import("./model");
        predict.current = await loadModel();
      }
      setStatus("running");
      setStatus(await predict.current(pixels));
    } catch {
      setStatus("error");
    }
  }

  return (
    <article className="grid items-center gap-6 rounded-2xl border border-th-border bg-th-bg-card p-5 sm:p-9 md:grid-cols-[1fr_280px] md:gap-10">
      <div>
        <span className="text-sm font-semibold uppercase tracking-widest text-th-accent">CNN · ONNX</span>
        <h3 className="mt-2 text-2xl font-bold text-th-text">{t("digit.title")}</h3>
        <p className="mt-3 text-th-text-sub">{t("digit.draw")}</p>
        <p className="mt-2 text-sm text-th-text-muted">{t("digit.privacy")}</p>
      </div>
      <canvas
        ref={canvas} width={280} height={280}
        aria-label={t("digit.draw")}
        className="aspect-square w-full max-w-[280px] justify-self-center cursor-crosshair touch-none rounded-xl bg-surface-950 ring-1 ring-th-border-strong md:row-span-2"
        onPointerDown={draw} onPointerMove={draw}
      />
      <div className="space-y-4">
        <div className="flex gap-3">
          <button type="button" disabled={busy} onClick={recognize}
            className="cursor-pointer rounded-xl bg-primary-400 px-5 py-3 font-semibold text-surface-950 hover:bg-primary-300 disabled:opacity-60">
            {t("digit.run")}
          </button>
          <button type="button" disabled={busy} onClick={clear}
            className="cursor-pointer rounded-xl border border-th-border-strong px-4 py-3 font-medium text-th-text hover:bg-th-hover disabled:opacity-60">
            {t("digit.clear")}
          </button>
        </div>
        <div role="status" className="flex min-h-10 items-center gap-3 text-th-text-sub">
          {typeof status === "number" || status === "idle" ? (
            <>{t("digit.result")} <strong className="text-3xl text-th-primary">{status === "idle" ? "—" : status}</strong></>
          ) : (
            <span className={status === "error" ? "text-th-error" : ""}>{t(`digit.${status}`)}</span>
          )}
        </div>
      </div>
    </article>
  );
}
