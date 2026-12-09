import { useEffect, useState } from "react";
import type { ReactNode } from "react";
import { Clock, Images, Landmark, MapPin, Phone, School } from "lucide-react";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Skeleton } from "@/components/ui/skeleton";
import { getAboutPage, listAllCourses, listIntroImages } from "@/lib/db";
import type { DbCourse, DbIntroImage } from "@/lib/types";
import { useAuth } from "@/lib/auth";
import { CENTER_INFO } from "@/lib/constants";
import PhotoViewer from "@/components/PhotoViewer";
import { cn } from "@/lib/utils";

// 沒有照片時的預設封面：溫暖大地色漸層 + 簡約地標圖示
function FallbackCover({ className }: { className?: string }) {
  return (
    <div
      className={cn(
        "relative flex h-full w-full items-center justify-center overflow-hidden bg-gradient-to-br from-[#f6e7d0] via-[#ecc9a0] to-[#d79d6c]",
        className,
      )}
    >
      <div className="absolute -right-10 -top-10 h-40 w-40 rounded-full bg-white/25" />
      <div className="absolute -bottom-12 -left-8 h-44 w-44 rounded-full bg-[#b5683a]/15" />
      <Landmark className="relative h-20 w-20 text-[#7a4524]/70" strokeWidth={1.5} aria-hidden />
    </div>
  );
}

function InfoRow({ icon, label, children }: { icon: ReactNode; label: string; children: ReactNode }) {
  return (
    <li className="flex items-start gap-3 text-lg leading-8">
      <span className="mt-1.5 text-primary">{icon}</span>
      <span>
        <span className="font-black">{label}：</span>
        {children}
      </span>
    </li>
  );
}

type Site = { id: string; name: string; images: DbIntroImage[]; description: string; venues: string[] };

function SiteCard({ site, onOpen }: { site: Site; onOpen: () => void }) {
  const cover = site.images[0];
  const interactive = site.images.length > 0 || site.venues.length > 0 || Boolean(site.description);

  const body = (
    <>
      <div className="relative aspect-[4/3] w-full overflow-hidden">
        {cover ? (
          <img
            src={cover.image_url}
            alt={cover.caption ?? `${site.name}介紹`}
            loading="lazy"
            className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
          />
        ) : (
          <FallbackCover />
        )}
        {site.images.length > 0 && (
          <div className="absolute right-3 top-3 inline-flex items-center gap-1.5 rounded-full bg-background/95 px-3 py-1.5 text-base font-black shadow">
            <Images className="h-5 w-5 text-primary" />
            共 {site.images.length} 張照片
          </div>
        )}
      </div>
      <div className="space-y-3 p-5">
        <div className="text-2xl font-black leading-snug">{site.name}</div>
        {site.description && <div className="line-clamp-3 text-lg leading-8 text-muted-foreground">{site.description}</div>}
        {site.venues.length > 0 && (
          <div className="flex items-start gap-2 text-lg leading-8">
            <MapPin className="mt-1.5 h-5 w-5 shrink-0 text-primary" />
            <span>上課地點：{site.venues.join("、")}</span>
          </div>
        )}
      </div>
    </>
  );

  const cls =
    "group flex w-full flex-col overflow-hidden rounded-4xl border border-border bg-card text-left shadow-sm";
  return interactive ? (
    <button
      type="button"
      onClick={onOpen}
      aria-label={`查看${site.name}`}
      className={cn(cls, "outline-none ring-ring/50 transition hover:shadow-md focus-visible:ring-2")}
    >
      {body}
    </button>
  ) : (
    <div className={cls}>{body}</div>
  );
}

export default function Intro() {
  const { communities } = useAuth();
  const [about, setAbout] = useState<{ title: string; content: string } | null>(null);
  const [images, setImages] = useState<DbIntroImage[] | null>(null);
  const [courses, setCourses] = useState<DbCourse[]>([]);
  const [heroIndex, setHeroIndex] = useState(0);
  const [openSiteId, setOpenSiteId] = useState<string | null>(null);
  const [siteIndex, setSiteIndex] = useState(0);

  useEffect(() => {
    getAboutPage().then(setAbout).catch(() => undefined);
    listIntroImages().then(setImages).catch(() => setImages([]));
    listAllCourses().then(setCourses).catch(() => undefined);
  }, []);

  const centerImages = (images ?? []).filter((i) => !i.community_id);
  const hasImages = centerImages.length > 0;
  const hasText = Boolean(about?.content?.trim());

  const sites: Site[] = communities.map((c) => {
    const imgs = (images ?? []).filter((i) => i.community_id === c.id);
    const venues = [
      ...new Set(
        courses
          .filter((x) => x.community_id === c.id && x.location?.trim())
          .map((x) => (x.location as string).trim()),
      ),
    ].slice(0, 3);
    return {
      id: c.id,
      name: c.name,
      images: imgs,
      description: imgs.find((i) => i.caption?.trim())?.caption?.trim() ?? "",
      venues,
    };
  });
  const openSite = sites.find((s) => s.id === openSiteId) ?? null;
  const heroCaption = centerImages[Math.min(heroIndex, centerImages.length - 1)]?.caption;

  return (
    <div className="space-y-8">
      {/* 上半部：認識中心 */}
      <section className="rounded-4xl border border-border bg-card p-5 shadow-sm sm:p-8">
        <div className={cn("grid items-center gap-8", (hasImages || images === null) && "md:grid-cols-2")}>
          <div className={cn("space-y-5", !hasImages && images !== null && "mx-auto max-w-3xl text-center")}>
            <h1 className="text-3xl font-black leading-tight sm:text-4xl">{about?.title || "認識樂齡學習中心"}</h1>
            {hasText && <p className="whitespace-pre-line text-xl leading-9">{about?.content}</p>}
            <ul className={cn("space-y-2", !hasImages && images !== null && "mx-auto w-fit text-left")}>
              <InfoRow icon={<School className="h-5 w-5" />} label="承辦單位">
                {CENTER_INFO.host}
              </InfoRow>
              <InfoRow icon={<Phone className="h-5 w-5" />} label="聯絡電話">
                <a href={`tel:${CENTER_INFO.phone.replace(/\D/g, "")}`} className="underline underline-offset-4">
                  {CENTER_INFO.phone}
                </a>
              </InfoRow>
              <InfoRow icon={<MapPin className="h-5 w-5" />} label="中心地址">
                {CENTER_INFO.address}
              </InfoRow>
              {CENTER_INFO.serviceHours && (
                <InfoRow icon={<Clock className="h-5 w-5" />} label="服務時間">
                  {CENTER_INFO.serviceHours}
                </InfoRow>
              )}
            </ul>
          </div>

          {images === null ? (
            <Skeleton className="aspect-[4/3] w-full rounded-3xl" />
          ) : hasImages ? (
            <div>
              <PhotoViewer
                images={centerImages.map((i) => ({ src: i.image_url, alt: i.caption ?? "中心介紹" }))}
                index={heroIndex}
                onIndexChange={setHeroIndex}
                fit="cover"
                className="aspect-[4/3] rounded-3xl border border-border"
              />
              {heroCaption && <div className="mt-3 text-lg leading-8 text-muted-foreground">{heroCaption}</div>}
            </div>
          ) : null}
        </div>
      </section>

      {/* 下半部：各服務據點一覽 */}
      <section className="space-y-5">
        <div>
          <h2 className="text-3xl font-black sm:text-4xl">東山區各服務據點一覽</h2>
          <p className="mt-2 text-lg leading-8 text-muted-foreground">點選卡片，可以放大瀏覽各據點的介紹照片與說明。</p>
        </div>
        {images === null ? (
          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {Array.from({ length: 3 }).map((_, i) => (
              <Skeleton key={i} className="h-80 w-full rounded-4xl" />
            ))}
          </div>
        ) : (
          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {sites.map((site) => (
              <SiteCard
                key={site.id}
                site={site}
                onOpen={() => {
                  setSiteIndex(0);
                  setOpenSiteId(site.id);
                }}
              />
            ))}
          </div>
        )}
      </section>

      <Dialog open={Boolean(openSite)} onOpenChange={(o) => !o && setOpenSiteId(null)}>
        <DialogContent className="max-h-[94vh] max-w-4xl overflow-y-auto rounded-4xl p-4 sm:p-6">
          {openSite && (
            <>
              <DialogHeader className="pr-8 text-left">
                <DialogTitle className="text-2xl font-black sm:text-3xl">{openSite.name}</DialogTitle>
                <DialogDescription className="text-lg">
                  {openSite.images.length > 0 ? `共 ${openSite.images.length} 張介紹照片` : "據點資訊"}
                </DialogDescription>
              </DialogHeader>
              {openSite.images.length > 0 ? (
                <>
                  <PhotoViewer
                    images={openSite.images.map((i) => ({ src: i.image_url, alt: i.caption ?? `${openSite.name}介紹` }))}
                    index={siteIndex}
                    onIndexChange={setSiteIndex}
                    enableKeys
                    className="h-[55vh] rounded-3xl border border-border"
                  />
                  {openSite.images[Math.min(siteIndex, openSite.images.length - 1)]?.caption && (
                    <p className="whitespace-pre-line text-xl leading-9">
                      {openSite.images[Math.min(siteIndex, openSite.images.length - 1)].caption}
                    </p>
                  )}
                </>
              ) : (
                <div className="aspect-[16/9] overflow-hidden rounded-3xl">
                  <FallbackCover />
                </div>
              )}
              {openSite.venues.length > 0 && (
                <div className="flex items-start gap-2 text-lg leading-8">
                  <MapPin className="mt-1.5 h-5 w-5 shrink-0 text-primary" />
                  <span>上課地點：{openSite.venues.join("、")}</span>
                </div>
              )}
            </>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
