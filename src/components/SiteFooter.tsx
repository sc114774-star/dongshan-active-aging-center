import { MapPin, Phone, School } from "lucide-react";

const FACEBOOK_URL = "https://www.facebook.com/profile.php?id=61592317214316";

// lucide-react 新版已移除品牌圖示，這裡用同風格（線條、currentColor）的 SVG
function FacebookIcon({ className }: { className?: string }) {
  return (
    <svg
      className={className}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M18 2h-3a5 5 0 0 0-5 5v3H7v4h3v8h4v-8h3l1-4h-4V7a1 1 0 0 1 1-1h3z" />
    </svg>
  );
}

export default function SiteFooter() {
  return (
    <footer className="border-t border-border/70 bg-background/70">
      <div className="mx-auto grid max-w-6xl gap-6 px-4 py-10 md:grid-cols-2 md:px-6">
        <div>
          <div className="text-lg font-black">臺南市東山區樂齡學習中心</div>
          <div className="mt-2 text-sm text-muted-foreground">
            由臺南市東山區青山國民小學負責。
          </div>
          <div className="mt-4 flex flex-col gap-2 text-sm">
            <div className="flex items-start gap-2">
              <MapPin className="mt-0.5 h-4 w-4 text-primary" />
              <span>733 臺南市東山區青山里16號</span>
            </div>
            <div className="flex items-start gap-2">
              <Phone className="mt-0.5 h-4 w-4 text-primary" />
              <span>
                電話：(06)6861041 傳真：(06)6860045
              </span>
            </div>
            <div className="flex items-start gap-2">
              <School className="mt-0.5 h-4 w-4 text-primary" />
              <span>承辦單位：青山國民小學</span>
            </div>
            <div className="flex items-start gap-2">
              <FacebookIcon className="mt-0.5 h-4 w-4 text-primary" />
              <a
                href={FACEBOOK_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="underline underline-offset-4 transition-colors hover:text-primary focus-visible:text-primary"
              >
                Facebook 粉絲專頁
              </a>
            </div>
          </div>
        </div>

        <div className="rounded-3xl border border-border bg-card p-5 shadow-sm">
          <div className="text-sm font-bold">小提醒</div>
          <div className="mt-2 text-sm text-muted-foreground">
            本站資料由管理後台維護。若你是學員或家屬，歡迎常來看看最新課程與花絮！
          </div>
          <div className="mt-4 text-xs text-muted-foreground">
            © {new Date().getFullYear()} 臺南市東山區樂齡學習中心
          </div>
        </div>
      </div>
    </footer>
  );
}
