export type DbEvent = {
  id: string;
  title: string;
  date: string; // YYYY-MM-DD
  location: string | null;
  content: string | null;
  teacher?: string | null;
  community_id?: string | null;
  created_at: string;
  updated_at: string;
};

export type DbPhoto = {
  id: string;
  image_url: string;
  caption: string | null;
  is_approved?: boolean;
  community_id?: string | null;
  event_id?: string | null;
  created_at: string;
};

export type DbReflection = {
  id: string;
  title: string;
  content: string;
  quote: string | null;
  author: string | null;
  image_url: string | null;
  tags: string[] | null;
  community_id: string | null;
  course_id: string | null;
  fb_post_id?: string | null;
  fb_posted_at?: string | null;
  created_at: string;
  updated_at: string;
};

export type DbIntroImage = {
  id: string;
  community_id: string | null;
  image_url: string;
  caption: string | null;
  created_at: string;
};

export type DbCourse = {
  id: string;
  title: string;
  date: string;
  community_id: string | null;
  location?: string | null;
};

export type DbQna = {
  id: string;
  question: string;
  answer: string;
  display_order: number;
};

// 據點（communities 資料表）：前台介紹頁直接讀取，不做任何寫死對照
export type DbSite = {
  id: string;
  name: string;
  slug: string;
  address: string | null;
  display_order?: number | null;
  is_active?: boolean | null;
};
