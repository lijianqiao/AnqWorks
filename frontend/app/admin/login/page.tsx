import Link from "next/link"

export const metadata = {
  title: "管理员登录",
}

export default function AdminLoginPage() {
  return (
    <main className="min-h-screen bg-[#F5F5F2] dot-matrix-light flex items-center justify-center px-6">
      <div className="w-full max-w-md rounded-2xl bg-white border border-[#0A5D3A]/15 p-8 sm:p-10 space-y-8 shadow-[0_24px_60px_-28px_rgba(10,93,58,0.22)]">
        <div className="flex items-center justify-between">
          <Link
            href="/"
            className="flex items-center gap-2.5 text-[#0A5D3A] font-semibold tracking-[-0.02em]"
          >
            <span className="w-6 h-6 rounded-[5px] bg-[#0A5D3A] flex items-center justify-center">
              <span className="w-2 h-2 rounded-full bg-[#FF5A1E]" />
            </span>
            <span>AnqWorks</span>
          </Link>
          <span className="px-2 py-0.5 rounded bg-[#E1F45B] text-[#0A5D3A] tabular-mono text-[11px] font-bold">
            ADMIN
          </span>
        </div>

        <div className="space-y-2">
          <h1 className="text-2xl font-bold tracking-[-0.025em] text-[#0A5D3A]">
            单人站点管理后台
          </h1>
          <p className="text-sm text-[#5C7469] leading-relaxed">
            仅限预设 GitHub ID 白名单账号登录，校验通过后签发 HttpOnly 会话。
          </p>
        </div>

        <a
          href="/api/v1/auth/github"
          className="press-btn w-full py-3 px-5 rounded-lg bg-[#0A5D3A] text-[#F5F5F2] hover:bg-[#063E26] text-sm font-medium flex items-center justify-center gap-2.5"
        >
          <svg
            width="18"
            height="18"
            viewBox="0 0 24 24"
            fill="currentColor"
            aria-hidden="true"
          >
            <path d="M12 2C6.477 2 2 6.484 2 12.017c0 4.425 2.865 8.18 6.839 9.504.5.092.682-.217.682-.483 0-.237-.008-.868-.013-1.703-2.782.605-3.369-1.343-3.369-1.343-.454-1.158-1.11-1.466-1.11-1.466-.908-.62.069-.608.069-.608 1.003.07 1.53 1.032 1.53 1.032.892 1.53 2.341 1.088 2.91.832.092-.647.35-1.088.636-1.338-2.22-.253-4.555-1.113-4.555-4.951 0-1.093.39-1.988 1.029-2.688-.103-.253-.446-1.272.098-2.65 0 0 .84-.27 2.75 1.026A9.564 9.564 0 0112 6.844c.85.004 1.705.115 2.504.337 1.909-1.296 2.747-1.027 2.747-1.027.546 1.379.202 2.398.1 2.651.64.7 1.028 1.595 1.028 2.688 0 3.848-2.339 4.695-4.566 4.943.359.309.678.92.678 1.855 0 1.338-.012 2.419-.012 2.747 0 .268.18.58.688.482A10.019 10.019 0 0022 12.017C22 6.484 17.522 2 12 2z" />
          </svg>
          <span>使用 GitHub 账号登录</span>
        </a>

        <div className="pt-4 border-t border-[#0A5D3A]/12 flex items-center justify-between text-xs text-[#5C7469]">
          <Link href="/" className="u-link text-[#0A5D3A]">
            ← 返回前台首页
          </Link>
          <span className="tabular-mono">OAUTH 2.0</span>
        </div>
      </div>
    </main>
  )
}
