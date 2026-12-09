import { useEffect, useRef } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { cn } from "@/lib/utils";

export type ViewerImage = { src: string; alt: string };

// 相簿瀏覽器：大按鈕左右切換、鍵盤 ← → 、手機左右滑動；供燈箱與輪播共用
export default function PhotoViewer({
  images,
  index,
  onIndexChange,
  fit = "contain",
  enableKeys = false,
  className,
}: {
  images: ViewerImage[];
  index: number;
  onIndexChange: (i: number) => void;
  fit?: "contain" | "cover";
  enableKeys?: boolean;
  className?: string;
}) {
  const n = images.length;
  const touchX = useRef<number | null>(null);
  const go = (delta: number) => n > 1 && onIndexChange((index + delta + n) % n);

  useEffect(() => {
    if (!enableKeys) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "ArrowLeft") go(-1);
      if (e.key === "ArrowRight") go(1);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [enableKeys, index, n]);

  if (n === 0) return null;
  const current = images[Math.min(index, n - 1)];
  const arrow =
    "absolute top-1/2 z-10 flex h-14 w-14 -translate-y-1/2 items-center justify-center rounded-full bg-background/90 text-foreground shadow-lg outline-none ring-ring/60 transition hover:bg-background focus-visible:ring-2 active:scale-95";

  return (
    <div
      className={cn("relative overflow-hidden bg-secondary/40", className)}
      onTouchStart={(e) => (touchX.current = e.touches[0].clientX)}
      onTouchEnd={(e) => {
        if (touchX.current === null) return;
        const dx = e.changedTouches[0].clientX - touchX.current;
        touchX.current = null;
        if (Math.abs(dx) > 40) go(dx < 0 ? 1 : -1);
      }}
    >
      <img
        src={current.src}
        alt={current.alt}
        className={cn("h-full w-full", fit === "cover" ? "object-cover" : "object-contain")}
      />
      {n > 1 && (
        <>
          <button type="button" aria-label="上一張" className={cn(arrow, "left-3")} onClick={() => go(-1)}>
            <ChevronLeft className="h-8 w-8" />
          </button>
          <button type="button" aria-label="下一張" className={cn(arrow, "right-3")} onClick={() => go(1)}>
            <ChevronRight className="h-8 w-8" />
          </button>
          <div className="absolute bottom-3 left-1/2 -translate-x-1/2 rounded-full bg-background/90 px-4 py-1 text-base font-black shadow">
            {Math.min(index, n - 1) + 1} / {n}
          </div>
        </>
      )}
    </div>
  );
}
