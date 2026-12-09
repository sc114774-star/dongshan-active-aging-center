import { useEffect, useMemo, useState } from "react";
import type { ChangeEvent, DragEvent } from "react";
import { Eye, EyeOff, ImagePlus, Loader2, Search, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useAuth } from "@/lib/auth";
import { listAllCourses, listPhotos } from "@/lib/db";
import { buildAlbums, formatYmdZh, type Album } from "@/lib/albums";
import { createPhoto, deletePhotos, setPhotosApproved, setPhotosEvent, uploadImage } from "@/lib/adminDb";
import { errMsg } from "@/lib/errors";
import type { DbCourse, DbPhoto } from "@/lib/types";

const NO_COURSE = "none"; // Select 不接受空字串，用此值代表「不指定課程 / 未分類」
const ALL = "all";
const PAGE_SIZE = 20;

type BatchApi = {
  busy: boolean;
  setApproved: (ids: string[], approved: boolean) => void;
  moveTo: (ids: string[], courseId: string) => void;
  remove: (photos: DbPhoto[]) => void;
};

function AlbumGroup({
  album,
  communityLabel,
  courseChoices,
  expanded,
  onToggleExpand,
  selected,
  onToggleOne,
  onToggleMany,
  api,
}: {
  album: Album;
  communityLabel: string;
  courseChoices: DbCourse[];
  expanded: boolean;
  onToggleExpand: () => void;
  selected: Set<string>;
  onToggleOne: (id: string, checked: boolean) => void;
  onToggleMany: (ids: string[], checked: boolean) => void;
  api: BatchApi;
}) {
  const [target, setTarget] = useState("");
  const ids = album.photos.map((p) => p.id);
  const selectedHere = album.photos.filter((p) => selected.has(p.id));
  const selectedIds = selectedHere.map((p) => p.id);
  const pending = album.photos.filter((p) => p.is_approved === false).length;
  const allChecked = selectedHere.length === album.photos.length;
  const someChecked = selectedHere.length > 0 && !allChecked;
  const noneSelected = selectedHere.length === 0 || api.busy;

  return (
    <Card className="overflow-hidden rounded-4xl">
      <div className="flex flex-wrap items-start justify-between gap-3 p-4">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant="secondary" className="rounded-full">{formatYmdZh(album.date)}</Badge>
            {communityLabel && <Badge variant="outline" className="rounded-full">{communityLabel}</Badge>}
            {pending > 0 && <Badge variant="destructive" className="rounded-full">{pending} 張待審核</Badge>}
          </div>
          <div className="mt-2 text-lg font-black leading-snug">{album.title}</div>
          <div className="mt-1 text-sm text-muted-foreground">共 {album.photos.length} 張照片</div>
        </div>
        <Button variant={expanded ? "secondary" : "outline"} className="rounded-full font-bold" onClick={onToggleExpand}>
          {expanded ? "收合" : "展開管理"}
        </Button>
      </div>

      {!expanded && (
        <div className="grid grid-cols-3 gap-2 px-4 pb-4">
          {album.photos.slice(0, 3).map((p, i) => (
            <div key={p.id} className="relative aspect-[4/3] overflow-hidden rounded-2xl bg-muted">
              <img src={p.image_url} alt={p.caption ?? album.title} loading="lazy" className="h-full w-full object-cover" />
              {i === 2 && album.photos.length > 3 && (
                <div className="absolute inset-0 flex items-center justify-center bg-black/50 text-xl font-black text-white">
                  +{album.photos.length - 3}
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      {expanded && (
        <div className="space-y-3 border-t border-border bg-secondary/15 p-4">
          <div className="flex flex-wrap items-center gap-2">
            <label className="flex cursor-pointer items-center gap-2 text-sm font-bold">
              <Checkbox
                checked={allChecked ? true : someChecked ? "indeterminate" : false}
                onCheckedChange={(v) => onToggleMany(ids, v === true)}
              />
              全選
            </label>
            <span className="text-sm text-muted-foreground">已選 {selectedHere.length} 張</span>
            <div className="ml-auto flex flex-wrap gap-2">
              <Button size="sm" variant="outline" className="rounded-full" disabled={noneSelected} onClick={() => api.setApproved(selectedIds, true)}>
                <Eye className="mr-1.5 h-4 w-4" />批次公開
              </Button>
              <Button size="sm" variant="outline" className="rounded-full" disabled={noneSelected} onClick={() => api.setApproved(selectedIds, false)}>
                <EyeOff className="mr-1.5 h-4 w-4" />批次取消公開
              </Button>
              <Button size="sm" variant="destructive" className="rounded-full" disabled={noneSelected} onClick={() => api.remove(selectedHere)}>
                <Trash2 className="mr-1.5 h-4 w-4" />批次刪除
              </Button>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Select value={target} onValueChange={setTarget}>
              <SelectTrigger className="w-full sm:w-80">
                <SelectValue placeholder="批次更改歸屬活動…" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value={NO_COURSE}>未分類（不指定活動）</SelectItem>
                {courseChoices.map((c) => (
                  <SelectItem key={c.id} value={c.id}>
                    {c.date}　{c.title}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Button
              size="sm"
              className="rounded-full font-bold"
              disabled={noneSelected || !target}
              onClick={() => {
                api.moveTo(selectedIds, target);
                setTarget("");
              }}
            >
              移到所選活動
            </Button>
          </div>

          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {album.photos.map((p) => {
              const checked = selected.has(p.id);
              return (
                <div
                  key={p.id}
                  className={`overflow-hidden rounded-3xl border bg-card ${checked ? "border-primary ring-2 ring-primary/40" : "border-border"}`}
                >
                  <div className="relative">
                    <img src={p.image_url} alt={p.caption ?? album.title} loading="lazy" className="aspect-[4/3] w-full object-cover" />
                    <label className="absolute left-2 top-2 flex h-9 w-9 cursor-pointer items-center justify-center rounded-full bg-background/95 shadow">
                      <Checkbox checked={checked} onCheckedChange={(v) => onToggleOne(p.id, v === true)} aria-label="選取照片" />
                    </label>
                  </div>
                  <div className="flex items-center justify-between gap-2 p-2">
                    <Badge variant={p.is_approved === false ? "destructive" : "secondary"} className="rounded-full">
                      {p.is_approved === false ? "待審核" : "已公開"}
                    </Badge>
                    <div className="flex gap-1">
                      <Button size="icon" variant="outline" className="h-8 w-8 rounded-full" disabled={api.busy}
                        aria-label={p.is_approved === false ? "核准公開" : "取消公開"}
                        onClick={() => api.setApproved([p.id], p.is_approved === false)}>
                        {p.is_approved === false ? <Eye className="h-4 w-4" /> : <EyeOff className="h-4 w-4" />}
                      </Button>
                      <Button size="icon" variant="destructive" className="h-8 w-8 rounded-full" disabled={api.busy}
                        aria-label="刪除照片" onClick={() => api.remove([p])}>
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </Card>
  );
}

export default function PhotosAdmin() {
  const { isAdmin, myCommunityId, communities, communityName } = useAuth();

  // 上傳
  const [communityId, setCommunityId] = useState(myCommunityId ?? "");
  const [eventId, setEventId] = useState(NO_COURSE);
  const [caption, setCaption] = useState("");
  const [uploading, setUploading] = useState(false);
  const [dragging, setDragging] = useState(false);

  // 資料
  const [items, setItems] = useState<DbPhoto[]>([]);
  const [courses, setCourses] = useState<DbCourse[]>([]);

  // 篩選列
  const [fCommunity, setFCommunity] = useState(ALL);
  const [fCourse, setFCourse] = useState(ALL);
  const [q, setQ] = useState("");

  // 相簿展開 / 多選 / 分頁
  const [expanded, setExpanded] = useState<Set<string>>(new Set());
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [limit, setLimit] = useState(PAGE_SIZE);
  const [busy, setBusy] = useState(false);

  async function refresh() {
    setItems(await listPhotos());
  }

  useEffect(() => {
    refresh().catch(() => toast.error("照片資料讀取失敗"));
    listAllCourses().then(setCourses).catch(() => undefined);
  }, []);

  const coursesOf = (cid: string | null | undefined) => courses.filter((c) => c.community_id === cid);

  // 權限：社區帳號只看得到自己據點的照片
  const visible = useMemo(
    () => (isAdmin ? items : items.filter((p) => p.community_id === myCommunityId)),
    [isAdmin, items, myCommunityId],
  );
  const albums = useMemo(() => buildAlbums(visible, courses), [visible, courses]);

  // 活動下拉選單：只列出（目前據點篩選下）有照片的活動
  const albumsInCommunity = useMemo(
    () => (fCommunity === ALL ? albums : albums.filter((a) => a.communityId === fCommunity)),
    [albums, fCommunity],
  );
  const hasUncategorized = albumsInCommunity.some((a) => a.eventId === null);

  const filtered = useMemo(() => {
    const kw = q.trim().toLowerCase();
    return albumsInCommunity.filter((a) => {
      if (fCourse === NO_COURSE ? a.eventId !== null : fCourse !== ALL && a.eventId !== fCourse) return false;
      if (!kw) return true;
      const hay = [a.title, a.date, communityName(a.communityId), ...a.photos.map((p) => p.caption ?? "")]
        .join(" ")
        .toLowerCase();
      return hay.includes(kw);
    });
  }, [albumsInCommunity, fCourse, q, communityName]);

  const totalPhotos = filtered.reduce((n, a) => n + a.photos.length, 0);
  const totalPending = filtered.reduce((n, a) => n + a.photos.filter((p) => p.is_approved === false).length, 0);

  // ── 上傳 ──
  async function handleFiles(files: FileList | File[]) {
    const list = Array.from(files).filter((f) => f.type.startsWith("image/"));
    if (list.length === 0) {
      toast.error("請拖拉或選擇圖片檔");
      return;
    }
    if (!communityId) {
      toast.error("請先選擇社區");
      return;
    }
    setUploading(true);
    try {
      const course = courses.find((c) => c.id === eventId);
      for (const file of list) {
        const url = await uploadImage(file, "photos");
        await createPhoto({
          image_url: url,
          caption: caption.trim() || course?.title || null,
          community_id: communityId,
          event_id: course ? course.id : null,
        });
      }
      setCaption("");
      toast.success(`已上傳 ${list.length} 張照片`);
      await refresh();
    } catch (err) {
      toast.error(errMsg(err, "上傳失敗"));
    } finally {
      setUploading(false);
      setDragging(false);
    }
  }

  function onDrop(e: DragEvent<HTMLDivElement>) {
    e.preventDefault();
    handleFiles(e.dataTransfer.files);
  }

  // ── 多選 ──
  function toggleOne(id: string, checked: boolean) {
    setSelected((prev) => {
      const next = new Set(prev);
      if (checked) next.add(id);
      else next.delete(id);
      return next;
    });
  }
  function toggleMany(ids: string[], checked: boolean) {
    setSelected((prev) => {
      const next = new Set(prev);
      ids.forEach((id) => (checked ? next.add(id) : next.delete(id)));
      return next;
    });
  }
  function toggleExpand(key: string) {
    setExpanded((prev) => {
      const next = new Set(prev);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });
  }

  // ── 批次操作 ──
  async function run(task: () => Promise<void>, okMsg: string, clearIds: string[]) {
    setBusy(true);
    try {
      await task();
      toast.success(okMsg);
      toggleMany(clearIds, false);
      await refresh();
    } catch (err) {
      toast.error(errMsg(err, "操作失敗"));
    } finally {
      setBusy(false);
    }
  }

  const api: BatchApi = {
    busy,
    setApproved: (ids, approved) =>
      run(() => setPhotosApproved(ids, approved), approved ? `已公開 ${ids.length} 張` : `已取消公開 ${ids.length} 張`, ids),
    moveTo: (ids, courseId) => {
      const c = courses.find((x) => x.id === courseId);
      run(() => setPhotosEvent(ids, c ? c.id : null, c ? c.title : undefined), `已更改 ${ids.length} 張的歸屬活動`, ids);
    },
    remove: (photos) => {
      if (!confirm(`確定刪除這 ${photos.length} 張照片？照片檔案也會一併刪除，無法復原。`)) return;
      run(() => deletePhotos(photos), `已刪除 ${photos.length} 張照片`, photos.map((p) => p.id));
    },
  };

  return (
    <div className="space-y-4">
      <Card className="rounded-4xl p-5">
        <div className="text-lg font-black">拖拉上傳圖片</div>
        {isAdmin ? (
          <div className="mt-4">
            <Select value={communityId} onValueChange={(v) => { setCommunityId(v); setEventId(NO_COURSE); }}>
              <SelectTrigger className="w-full">
                <SelectValue placeholder="選擇照片所屬社區" />
              </SelectTrigger>
              <SelectContent>
                {communities.map((c) => (
                  <SelectItem key={c.id} value={c.id}>
                    {c.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        ) : (
          <div className="mt-2 text-sm text-muted-foreground">照片將發佈到「{communityName(myCommunityId)}」。</div>
        )}
        <div className="mt-4">
          <Select value={eventId} onValueChange={setEventId} disabled={!communityId}>
            <SelectTrigger className="w-full">
              <SelectValue placeholder="選擇課程（可不選）" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={NO_COURSE}>不指定課程</SelectItem>
              {coursesOf(communityId).map((c) => (
                <SelectItem key={c.id} value={c.id}>
                  {c.date}　{c.title}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          {communityId && coursesOf(communityId).length === 0 && (
            <div className="mt-2 text-xs text-muted-foreground">這個社區還沒有課程，請先到「課程行事曆」新增。</div>
          )}
        </div>
        <Input className="mt-4" placeholder="照片說明（可留空，預設使用課程名稱；多張上傳會共用）" value={caption} onChange={(e) => setCaption(e.target.value)} />
        <div
          onDragOver={(e) => { e.preventDefault(); setDragging(true); }}
          onDragLeave={() => setDragging(false)}
          onDrop={onDrop}
          className={`mt-4 rounded-4xl border-2 border-dashed p-8 text-center transition ${dragging ? "border-primary bg-primary/10" : "border-border bg-secondary/25"}`}
        >
          <ImagePlus className="mx-auto h-10 w-10 text-primary" />
          <div className="mt-2 font-black">把圖片拖到這裡</div>
          <div className="mt-1 text-sm text-muted-foreground">或點下方按鈕選擇檔案，可一次上傳多張。</div>
          <label className="mt-4 inline-flex cursor-pointer items-center rounded-full bg-primary px-5 py-2 text-sm font-bold text-primary-foreground shadow-sm">
            {uploading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <ImagePlus className="mr-2 h-4 w-4" />}
            選擇照片
            <input className="hidden" type="file" accept="image/*" multiple onChange={(e: ChangeEvent<HTMLInputElement>) => e.target.files && handleFiles(e.target.files)} />
          </label>
        </div>
      </Card>

      {/* 篩選列 */}
      <Card className="rounded-4xl p-4">
        <div className="grid gap-3 md:grid-cols-3">
          {isAdmin ? (
            <Select value={fCommunity} onValueChange={(v) => { setFCommunity(v); setFCourse(ALL); setLimit(PAGE_SIZE); }}>
              <SelectTrigger className="w-full">
                <SelectValue placeholder="據點" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value={ALL}>全部據點</SelectItem>
                {communities.map((c) => (
                  <SelectItem key={c.id} value={c.id}>
                    {c.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          ) : (
            <div className="flex h-9 items-center rounded-md border border-border bg-muted px-3 text-sm font-bold">
              {communityName(myCommunityId)}
            </div>
          )}

          <Select value={fCourse} onValueChange={(v) => { setFCourse(v); setLimit(PAGE_SIZE); }}>
            <SelectTrigger className="w-full">
              <SelectValue placeholder="活動 / 課程" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={ALL}>全部活動</SelectItem>
              {hasUncategorized && <SelectItem value={NO_COURSE}>未分類照片</SelectItem>}
              {albumsInCommunity
                .filter((a) => a.eventId)
                .map((a) => (
                  <SelectItem key={a.key} value={a.eventId as string}>
                    {a.date}　{a.title}
                  </SelectItem>
                ))}
            </SelectContent>
          </Select>

          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input className="pl-9" placeholder="搜尋活動名稱、日期、照片說明…" value={q} onChange={(e) => { setQ(e.target.value); setLimit(PAGE_SIZE); }} />
          </div>
        </div>
        <div className="mt-3 text-sm text-muted-foreground">
          共 {filtered.length} 場活動、{totalPhotos} 張照片
          {totalPending > 0 && <span className="ml-2 font-bold text-destructive">（{totalPending} 張待審核）</span>}
        </div>
      </Card>

      {/* 活動相簿 */}
      {filtered.length === 0 ? (
        <div className="rounded-3xl bg-muted p-6 text-sm text-muted-foreground">沒有符合條件的照片。</div>
      ) : (
        <div className="space-y-3">
          {filtered.slice(0, limit).map((album) => (
            <AlbumGroup
              key={album.key}
              album={album}
              communityLabel={communityName(album.communityId)}
              courseChoices={coursesOf(album.communityId)}
              expanded={expanded.has(album.key)}
              onToggleExpand={() => toggleExpand(album.key)}
              selected={selected}
              onToggleOne={toggleOne}
              onToggleMany={toggleMany}
              api={api}
            />
          ))}
          {filtered.length > limit && (
            <div className="text-center">
              <Button variant="outline" className="rounded-full font-bold" onClick={() => setLimit((n) => n + PAGE_SIZE)}>
                顯示更多活動（還有 {filtered.length - limit} 場）
              </Button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
