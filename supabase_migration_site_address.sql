-- 據點地址欄位：前台「據點詳情」會依此顯示「開啟 Google 地圖導航」按鈕
-- 可重複執行；既有的 communities RLS（僅管理員可修改）不需調整
alter table public.communities add column if not exists address text;
