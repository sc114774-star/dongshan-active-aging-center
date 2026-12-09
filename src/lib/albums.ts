import { format } from "date-fns";
import type { DbCourse, DbPhoto } from "@/lib/types";

// 活動相簿：同一場活動（events）的照片歸成一組；沒有指定活動的照片，依據點各歸一個「未分類」相簿
export type Album = {
  key: string;
  eventId: string | null;
  communityId: string | null;
  title: string;
  /** YYYY-MM-DD */
  date: string;
  photos: DbPhoto[];
};

export function buildAlbums(photos: DbPhoto[], courses: DbCourse[]): Album[] {
  const courseMap = new Map(courses.map((c) => [c.id, c]));
  const map = new Map<string, Album>();

  for (const p of photos) {
    const course = p.event_id ? courseMap.get(p.event_id) : undefined;
    const key = p.event_id ? `e:${p.event_id}` : `n:${p.community_id ?? "none"}`;
    let album = map.get(key);
    if (!album) {
      album = {
        key,
        eventId: p.event_id ?? null,
        communityId: course?.community_id ?? p.community_id ?? null,
        title: course?.title ?? (p.event_id ? p.caption || "活動花絮" : "未分類照片"),
        date: course?.date ?? "",
        photos: [],
      };
      map.set(key, album);
    }
    album.photos.push(p);
  }

  for (const album of map.values()) {
    // 相簿內：先上傳的在前，第 1 張就是封面
    album.photos.sort((a, b) => a.created_at.localeCompare(b.created_at));
    if (!album.date) {
      const latest = album.photos[album.photos.length - 1];
      album.date = format(new Date(latest.created_at), "yyyy-MM-dd");
    }
  }

  return [...map.values()].sort((a, b) => b.date.localeCompare(a.date));
}

// 2026-07-30 → 2026年7月30日
export function formatYmdZh(ymd: string) {
  const [y, m, d] = ymd.split("-");
  if (!y || !m || !d) return ymd;
  return `${y}年${Number(m)}月${Number(d)}日`;
}
