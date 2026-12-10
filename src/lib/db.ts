import { supabase } from "@/lib/supabase";
import type { DbCourse, DbEvent, DbIntroImage, DbPhoto, DbQna, DbReflection, DbSite } from "@/lib/types";
import { fallbackEvents, fallbackPhotos, fallbackReflections } from "@/lib/fallback";

function hasSupabaseConfig() {
  return Boolean(import.meta.env.VITE_SUPABASE_URL && import.meta.env.VITE_SUPABASE_ANON_KEY);
}

export async function listPhotos(): Promise<DbPhoto[]> {
  if (!hasSupabaseConfig()) return fallbackPhotos;
  const { data, error } = await supabase
    .from("photos")
    .select("id,image_url,caption,is_approved,community_id,event_id,created_at")
    .order("created_at", { ascending: false });
  if (error) throw error;
  return (data ?? []) as DbPhoto[];
}

export async function listReflections(): Promise<DbReflection[]> {
  if (!hasSupabaseConfig()) return fallbackReflections;
  const { data, error } = await supabase
    .from("reflections")
    .select("*")
    .order("created_at", { ascending: false });
  if (error) throw error;
  return (data ?? []) as DbReflection[];
}

export async function listEventsBetween(startYmd: string, endYmd: string): Promise<DbEvent[]> {
  if (!hasSupabaseConfig()) {
    return fallbackEvents.filter((e) => e.date >= startYmd && e.date <= endYmd);
  }

  const { data, error } = await supabase
    .from("events")
    .select("id,title,date,location,content,teacher,community_id,created_at,updated_at")
    .gte("date", startYmd)
    .lte("date", endYmd)
    .order("date", { ascending: true });

  if (error) throw error;
  return (data ?? []) as DbEvent[];
}

export async function listAllCourses(): Promise<DbCourse[]> {
  if (!hasSupabaseConfig()) return [];
  const { data, error } = await supabase
    .from("events")
    .select("id,title,date,community_id,location")
    .order("date", { ascending: false });
  if (error) throw error;
  return (data ?? []) as DbCourse[];
}

export async function listIntroImages(): Promise<DbIntroImage[]> {
  if (!hasSupabaseConfig()) return [];
  const { data, error } = await supabase
    .from("site_intro_images")
    .select("id,community_id,image_url,caption,created_at")
    .order("created_at", { ascending: true });
  if (error) throw error;
  return (data ?? []) as DbIntroImage[];
}

export async function getAboutPage(): Promise<{ title: string; content: string } | null> {
  if (!hasSupabaseConfig()) return null;
  const { data } = await supabase.from("about_page").select("title,content").eq("id", 1).maybeSingle();
  return data ?? null;
}

// 前台 Q&A：讀取後台「Q&A頁面」儲存在 qna 資料表的內容，依排序欄位由小到大
export async function listQna(): Promise<DbQna[]> {
  if (!hasSupabaseConfig()) return [];
  const { data, error } = await supabase
    .from("qna")
    .select("id,question,answer,display_order")
    .order("display_order", { ascending: true })
    .order("created_at", { ascending: true });
  if (error) throw error;
  return (data ?? []) as DbQna[];
}

// 前台據點清單：每次進頁面都直接向 Supabase 讀取最新資料（名稱、地址、排序），
// 後台新增／修改／停用據點後，前台不需要任何程式變更就會同步。
export async function listSites(): Promise<DbSite[]> {
  if (!hasSupabaseConfig()) return [];
  const { data, error } = await supabase
    .from("communities")
    .select("id,name,slug,address,display_order,is_active")
    .order("display_order", { ascending: true });
  if (error) throw error;
  return ((data ?? []) as DbSite[]).filter((c) => c.is_active !== false);
}
