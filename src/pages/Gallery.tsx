import { useEffect, useMemo, useState } from "react";
import { CalendarDays, Images, MapPin } from "lucide-react";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Badge } from "@/components/ui/badge";
import { listAllCourses, listPhotos } from "@/lib/db";
import type { DbCourse, DbPhoto } from "@/lib/types";
import { useAuth } from "@/lib/auth";
import { buildAlbums, formatYmdZh, type Album } from "@/lib/albums";
import CommunityTabs from "@/components/CommunityTabs";
import PhotoViewer from "@/components/PhotoViewer";
import MascotSticker from "@/components/MascotSticker";

const ALL = "all";
const NONE = "none";

function AlbumCard({ album, communityName, onOpen }: { album: Album; communityName: string; onOpen: () => void }) {
  const cover = album.photos[0];
  return (
    <button
      type="button"
      onClick={onOpen}
      aria-label={`開啟相簿：${album.title}，共 ${album.photos.length} 張照片`}
      className="group flex w-full flex-col overflow-hidden rounded-4xl border border-border bg-card text-left shadow-sm outline-none ring-ring/50 transition hover:shadow-md focus-visible:ring-2"
    >
      <div className="relative aspect-[4/3] w-full overflow-hidden bg-secondary/40">
        <img
          src={cover.image_url}
          alt={album.title}
          loading="lazy"
          className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
        />
        <div className="absolute right-3 top-3 inline-flex items-center gap-1.5 rounded-full bg-background/95 px-3 py-1.5 text-base font-black shadow">
          <Images className="h-5 w-5 text-primary" />
          共 {album.photos.length} 張
        </div>
      </div>
      <div className="space-y-3 p-5">
        <div className="line-clamp-2 text-2xl font-black leading-snug">{album.title}</div>
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-lg text-muted-foreground">
          <span className="inline-flex items-center gap-1.5">
            <CalendarDays className="h-5 w-5" />
            {formatYmdZh(album.date)}
          </span>
          {communityName && (
            <Badge variant="secondary" className="rounded-full px-3 py-1 text-base">
              <MapPin className="mr-1 h-4 w-4" />
              {communityName}
            </Badge>
          )}
        </div>
      </div>
    </button>
  );
}

export default function Gallery() {
  const { communities, communityName } = useAuth();
  const [photos, setPhotos] = useState<DbPhoto[] | null>(null);
  const [courses, setCourses] = useState<DbCourse[]>([]);
  const [tab, setTab] = useState<string>(ALL);
  const [openKey, setOpenKey] = useState<string | null>(null);
  const [index, setIndex] = useState(0);

  const hasSupabase = useMemo(
    () => Boolean(import.meta.env.VITE_SUPABASE_URL && import.meta.env.VITE_SUPABASE_ANON_KEY),
    [],
  );

  useEffect(() => {
    let mounted = true;
    listPhotos()
      .then((rows) => mounted && setPhotos(rows))
      .catch(() => mounted && setPhotos([]));
    listAllCourses()
      .then((rows) => mounted && setCourses(rows))
      .catch(() => undefined);
    return () => {
      mounted = false;
    };
  }, []);

  // 只顯示已核准的照片（待審核照片不公開）
  const albums = useMemo(
    () =>
      buildAlbums(
        (photos ?? []).filter((p) => p.is_approved !== false),
        courses,
      ),
    [photos, courses],
  );

  const knownCommunity = (id: string | null) => Boolean(id && communities.some((c) => c.id === id));

  // 據點分類：自動隱藏照片數為 0 的據點
  const tabs = useMemo(() => {
    const photoCount = (pred: (a: Album) => boolean) =>
      albums.filter(pred).reduce((sum, a) => sum + a.photos.length, 0);
    const list = [{ id: ALL, name: "全部據點", count: photoCount(() => true) }];
    for (const c of communities) {
      list.push({ id: c.id, name: c.name, count: photoCount((a) => a.communityId === c.id) });
    }
    list.push({ id: NONE, name: "其他", count: photoCount((a) => !knownCommunity(a.communityId)) });
    return list.filter((t) => t.count > 0);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [albums, communities]);

  const activeTab = tabs.some((t) => t.id === tab) ? tab : ALL;
  const shown = albums.filter((a) =>
    activeTab === ALL ? true : activeTab === NONE ? !knownCommunity(a.communityId) : a.communityId === activeTab,
  );

  const openAlbum = albums.find((a) => a.key === openKey) ?? null;

  function open(album: Album) {
    setIndex(0);
    setOpenKey(album.key);
  }

  return (
    <div className="space-y-5">
      <div className="grid gap-4 rounded-4xl border border-border bg-card p-5 shadow-sm sm:grid-cols-[1fr_auto] sm:items-center sm:p-6">
        <div className="min-w-0">
          <div className="text-3xl font-black sm:text-4xl">活動花絮</div>
          <div className="mt-2 max-w-2xl text-lg leading-8 text-muted-foreground">
            每一張卡片是一場活動的相簿，點一下就能左右翻看所有照片。
          </div>
          {!hasSupabase && (
            <div className="mt-2 text-base text-muted-foreground">目前顯示示範資料（尚未設定 Supabase）。</div>
          )}
        </div>
        <div className="justify-self-center rounded-[2rem] bg-secondary/45 p-3 sm:justify-self-end">
          <MascotSticker variant="camera" className="h-28 w-28 sm:h-36 sm:w-36 md:h-44 md:w-44" />
        </div>
      </div>

      <Card className="rounded-4xl border-border bg-card p-4 shadow-sm sm:p-5">
        {photos === null ? (
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {Array.from({ length: 6 }).map((_, i) => (
              <Skeleton key={i} className="h-72 w-full rounded-4xl" />
            ))}
          </div>
        ) : albums.length === 0 ? (
          <div className="rounded-3xl bg-muted p-6 text-lg text-muted-foreground">目前還沒有照片，請稍後再來看看。</div>
        ) : (
          <div className="space-y-5">
            <CommunityTabs tabs={tabs} active={activeTab} onChange={setTab} />
            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {shown.map((album) => (
                <AlbumCard
                  key={album.key}
                  album={album}
                  communityName={communityName(album.communityId)}
                  onOpen={() => open(album)}
                />
              ))}
            </div>
          </div>
        )}
      </Card>

      <Dialog open={Boolean(openAlbum)} onOpenChange={(o) => !o && setOpenKey(null)}>
        <DialogContent className="max-h-[94vh] w-full overflow-y-auto rounded-4xl p-4 sm:max-w-5xl sm:p-6">
          {openAlbum && (
            <>
              <DialogHeader className="pr-8 text-left">
                <DialogTitle className="text-2xl font-black leading-snug sm:text-3xl">{openAlbum.title}</DialogTitle>
                <DialogDescription className="text-lg">
                  {formatYmdZh(openAlbum.date)}
                  {communityName(openAlbum.communityId) && `・${communityName(openAlbum.communityId)}`}・共{" "}
                  {openAlbum.photos.length} 張
                </DialogDescription>
              </DialogHeader>
              <PhotoViewer
                images={openAlbum.photos.map((p) => ({ src: p.image_url, alt: p.caption || openAlbum.title }))}
                index={index}
                onIndexChange={setIndex}
                enableKeys
                className="h-[62vh] rounded-3xl border border-border"
              />
            </>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
