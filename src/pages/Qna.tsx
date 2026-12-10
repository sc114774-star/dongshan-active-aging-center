import { useEffect, useState } from "react";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { listQna } from "@/lib/db";
import type { DbQna } from "@/lib/types";

export default function Qna() {
  const [items, setItems] = useState<DbQna[] | null>(null);
  const [failed, setFailed] = useState(false);
  const [open, setOpen] = useState<string[]>([]);

  useEffect(() => {
    listQna()
      .then((rows) => {
        setItems(rows);
        setOpen(rows.map((r) => r.id)); // 預設全部展開，方便長輩直接閱讀
      })
      .catch(() => {
        setFailed(true);
        setItems([]);
      });
  }, []);

  const allOpen = items !== null && items.length > 0 && open.length === items.length;

  return (
    <div className="space-y-5">
      <section className="rounded-4xl border border-border bg-card px-5 py-7 shadow-sm sm:px-8 sm:py-9">
        <div className="text-center">
          <h1 className="text-3xl font-black leading-tight sm:text-4xl">常見問題 Q&A</h1>
          <div className="mx-auto mt-3 h-1.5 w-16 rounded-full bg-primary/70" aria-hidden />
          <p className="mt-4 text-lg leading-8 text-muted-foreground">點一下問題，可以展開或收合答案。</p>
        </div>
      </section>

      {items === null ? (
        <div className="space-y-3">
          {Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} className="h-20 w-full rounded-3xl" />
          ))}
        </div>
      ) : items.length === 0 ? (
        <div className="rounded-3xl bg-muted p-6 text-lg leading-8 text-muted-foreground">
          {failed ? "常見問題讀取失敗，請稍後再試。" : "目前還沒有常見問題，之後會陸續補上。"}
        </div>
      ) : (
        <div className="mx-auto max-w-3xl space-y-4">
          <div className="flex justify-end">
            <Button
              variant="outline"
              className="h-11 rounded-full px-5 text-base font-bold"
              onClick={() => setOpen(allOpen ? [] : items.map((r) => r.id))}
            >
              {allOpen ? "全部收合" : "全部展開"}
            </Button>
          </div>

          <Accordion type="multiple" value={open} onValueChange={setOpen} className="space-y-3">
            {items.map((item) => (
              <AccordionItem
                key={item.id}
                value={item.id}
                className="overflow-hidden rounded-3xl border border-border bg-card px-5 shadow-sm last:border-b"
              >
                <AccordionTrigger className="items-center gap-3 py-5 text-xl font-black leading-snug hover:no-underline">
                  <span className="flex min-w-0 items-start gap-3">
                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-primary text-lg font-black text-primary-foreground">
                      Q
                    </span>
                    <span className="min-w-0 pt-0.5">{item.question}</span>
                  </span>
                </AccordionTrigger>
                <AccordionContent className="pb-6 pl-12 text-xl leading-loose">
                  <div className="space-y-3">
                    {item.answer
                      .split(/\n+/)
                      .map((t) => t.trim())
                      .filter(Boolean)
                      .map((t, i) => (
                        <p key={i}>{t}</p>
                      ))}
                  </div>
                </AccordionContent>
              </AccordionItem>
            ))}
          </Accordion>
        </div>
      )}
    </div>
  );
}
