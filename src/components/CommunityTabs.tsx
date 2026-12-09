import { cn } from "@/lib/utils";

export type TabItem = { id: string; name: string; count?: number };

// 據點分類列：自然換行排列（不出現橫向捲軸），字大、點擊範圍大（長輩友善）
export default function CommunityTabs({
  tabs,
  active,
  onChange,
}: {
  tabs: TabItem[];
  active: string;
  onChange: (id: string) => void;
}) {
  return (
    <div role="tablist" className="flex flex-wrap gap-2">
      {tabs.map((t) => {
        const on = t.id === active;
        return (
          <button
            key={t.id}
            role="tab"
            aria-selected={on}
            type="button"
            onClick={() => onChange(t.id)}
            className={cn(
              "min-h-12 rounded-full border px-5 text-base font-black transition outline-none focus-visible:ring-2 focus-visible:ring-ring/60",
              on ? "border-primary bg-primary text-primary-foreground shadow-sm" : "border-border bg-card hover:bg-secondary/60"
            )}
          >
            {t.name}
            {t.count !== undefined && <span className={cn("ml-2 text-sm font-bold", on ? "opacity-90" : "text-muted-foreground")}>{t.count}</span>}
          </button>
        );
      })}
    </div>
  );
}
