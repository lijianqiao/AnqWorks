"use client"

/**
 * 单人极简三栏管理后台（Apple Notes × Linear 风格）
 *
 * 数据流说明：
 * 1. 挂载时通过 `fetchAuthMe()` 验证 HttpOnly Cookie 登录态，未登录则跳转 `/admin/login`；
 * 2. 并行拉取产品列表、文章/随笔列表与站点资料；
 * 3. 所有保存/删除/同步/上传操作直连 Rust Axum `/api/v1/admin/*`，后端写后自动清空只读缓存，
 *    返回前台即可看到实时更新。
 */

import Link from "next/link"
import { useRouter } from "next/navigation"
import { useCallback, useEffect, useState } from "react"

import { MarkdownView } from "@/components/content/markdown-view"
import { BrandLogo } from "@/components/layout/brand-logo"
import {
  ProductPricingEditor,
  fromPricingPlanDrafts,
  toPricingPlanDrafts,
  type PricingPlanDraft,
} from "@/components/admin/product-pricing-editor"
import { HomeDisplayEditor } from "@/components/admin/home-display-editor"
import {
  ProductSiteEditor,
  type SiteImageUploadField,
} from "@/components/admin/product-site-editor"
import { ProductDocsEditor } from "@/components/admin/product-docs-editor"
import {
  ApiError,
  createAdminPost,
  createAdminProduct,
  createAdminRelease,
  deleteAdminPost,
  deleteAdminProduct,
  deleteAdminRelease,
  fetchAdminPosts,
  fetchAdminProductDocs,
  fetchAdminProductPricing,
  fetchAdminProducts,
  fetchAdminReleases,
  fetchAuthMe,
  fetchPublicProfile,
  postLogout,
  syncProductGithubReleases,
  updateAdminPost,
  updateAdminProduct,
  updateAdminProductPricing,
  updateAdminProfile,
  uploadAdminAsset,
} from "@/lib/api"
import {
  DEFAULT_PAYMENT_METHODS,
  mergePlansWithTemplates,
  normalizePaymentMethods,
} from "@/lib/pricing"
import { DEFAULT_HOME_CONFIG, normalizeHomeConfig } from "@/lib/home-config"
import {
  DEFAULT_PRODUCT_SITE_CONFIG,
  normalizeProductSiteConfig,
} from "@/lib/product-site"
import type {
  AdminProductItem,
  AuthMe,
  HomeDisplayConfig,
  PaymentMethodConfig,
  Post,
  PostKind,
  ProductDoc,
  ProductSiteConfig,
  ProductStatus,
  Release,
  SocialLink,
} from "@/lib/types"

type AdminTab = "products" | "posts" | "home" | "profile"
type ProductSubTab =
  | "details"
  | "site"
  | "docs"
  | "pricing"
  | "privacy"
  | "releases"

const EMPTY_PRODUCT_FORM = {
  slug: "",
  name: "",
  summary: "",
  description_md: "",
  status: "wip" as ProductStatus,
  platformsText: "Windows 11, macOS 14+",
  github_repo: "",
  download_url: "",
  cover_url: "",
  model_url: "",
  latest_version: "",
  pricing_enabled: false,
  pricing_note: "",
  privacy_policy_md: "",
  ms_store_url: "",
  site_enabled: false,
  site_config: { ...DEFAULT_PRODUCT_SITE_CONFIG } as ProductSiteConfig,
  sort_order: 100,
  is_published: false,
}

function buildPrivacyPolicyTemplate(productName: string): string {
  const name = productName.trim() || "本产品"
  return `## 1. 总则

感谢你使用 **${name}**。我们高度重视你的个人隐私与数据安全，本隐私策略说明本应用在运行过程中如何处理数据与系统权限。

## 2. 数据收集与本地存储

- **本地优先**：${name} 的核心配置与个人数据默认保存在你的本机设备中，不会在未经你明确同意的情况下上传至第三方服务器。
- **零追踪承诺**：本应用不植入广告追踪 SDK，不出售、不出租你的任何个人信息。

## 3. 联网与增值功能（如适用）

- 若你通过 Microsoft Store 获取应用或订阅 Pro 功能，订单支付与授权核验由对应应用商店或支付平台依照其隐私条款处理，本应用不直接存储你的银行卡或支付密码。
- 当你主动检查更新或使用在线功能时，仅会传输完成该请求所必需的最少网络信息。

## 4. 系统权限说明

- 本应用仅在对应功能触发时申请必要的系统权限，你可以随时在操作系统设置中关闭相关权限。

## 5. 隐私策略更新与联系方式

- 随着版本迭代，我们可能会适时修订本隐私策略并在本页同步更新日期。
- 如有任何隐私相关疑问或数据删除请求，欢迎通过 AnqWorks 主页公布的联系方式与开发者联系。`
}

const EMPTY_POST_FORM = {
  slug: "",
  title: "",
  kind: "article" as PostKind,
  summary: "",
  content_md: "",
  tagsText: "",
  is_published: false,
  is_pinned: false,
}

export function AdminWorkspace() {
  const router = useRouter()
  const [auth, setAuth] = useState<AuthMe | null>(null)
  const [loading, setLoading] = useState(true)
  const [tab, setTab] = useState<AdminTab>("products")
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false)
  const [toast, setToast] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  // 数据状态
  const [products, setProducts] = useState<AdminProductItem[]>([])
  const [selectedProductId, setSelectedProductId] = useState<string | null>(null)
  const [productSubTab, setProductSubTab] = useState<ProductSubTab>("details")
  const [productForm, setProductForm] = useState(EMPTY_PRODUCT_FORM)
  const [pricingDrafts, setPricingDrafts] = useState<PricingPlanDraft[]>(() =>
    toPricingPlanDrafts(mergePlansWithTemplates([]))
  )
  const [releases, setReleases] = useState<Release[]>([])
  const [productDocs, setProductDocs] = useState<ProductDoc[]>([])
  const [newRelVersion, setNewRelVersion] = useState("")
  const [newRelUrl, setNewRelUrl] = useState("")
  const [newRelLog, setNewRelLog] = useState("")
  const [previewProductMd, setPreviewProductMd] = useState(false)
  const [previewPrivacyMd, setPreviewPrivacyMd] = useState(false)

  const [posts, setPosts] = useState<Post[]>([])
  const [postFilter, setPostFilter] = useState<"all" | PostKind>("all")
  const [selectedPostId, setSelectedPostId] = useState<string | null>(null)
  const [postForm, setPostForm] = useState(EMPTY_POST_FORM)
  const [previewPostMd, setPreviewPostMd] = useState(false)

  // 苹果备忘录式快捷随笔
  const [quickNote, setQuickNote] = useState("")
  const [quickTag, setQuickTag] = useState("devlog")

  // 个人资料、全局收款渠道与首页展示配置
  const [profileForm, setProfileForm] = useState({
    display_name: "lijianqiao",
    headline: "",
    status_text: "",
    avatar_url: "",
    bio_md: "",
    social_links: [] as SocialLink[],
    payment_methods: DEFAULT_PAYMENT_METHODS.map((m) => ({
      ...m,
    })) as PaymentMethodConfig[],
    home_config: {
      ...DEFAULT_HOME_CONFIG,
      featured_product_ids: [],
      featured_article_ids: [],
      featured_note_ids: [],
    } as HomeDisplayConfig,
  })

  const notify = useCallback((msg: string) => {
    setToast(msg)
    window.setTimeout(() => {
      setToast((prev) => (prev === msg ? null : prev))
    }, 3000)
  }, [])

  const loadAll = useCallback(async () => {
    const [prodList, postList, prof] = await Promise.all([
      fetchAdminProducts(),
      fetchAdminPosts(),
      fetchPublicProfile(),
    ])
    setProducts(prodList)
    setPosts(postList)
    setProfileForm({
      display_name: prof.display_name,
      headline: prof.headline,
      status_text: prof.status_text,
      avatar_url: prof.avatar_url,
      bio_md: prof.bio_md,
      social_links: prof.social_links ?? [],
      payment_methods: normalizePaymentMethods(prof.payment_methods),
      home_config: normalizeHomeConfig(prof.home_config),
    })
    return { prodList, postList }
  }, [])

  const selectProduct = useCallback(async (item: AdminProductItem) => {
    setSelectedProductId(item.id)
    setProductForm({
      slug: item.slug,
      name: item.name,
      summary: item.summary,
      description_md: item.description_md,
      status: item.status,
      platformsText: item.platforms.join(", "),
      github_repo: item.github_repo,
      download_url: item.download_url,
      cover_url: item.cover_url,
      model_url: item.model_url,
      latest_version: item.latest_version,
      pricing_enabled: item.pricing_enabled,
      pricing_note: item.pricing_note ?? "",
      privacy_policy_md: item.privacy_policy_md ?? "",
      ms_store_url: item.ms_store_url ?? "",
      site_enabled: Boolean(item.site_enabled),
      site_config: normalizeProductSiteConfig(item.site_config),
      sort_order: item.sort_order,
      is_published: item.is_published,
    })
    setPreviewPrivacyMd(false)
    const [relsRes, pricingRes, docsRes] = await Promise.allSettled([
      fetchAdminReleases(item.id),
      fetchAdminProductPricing(item.id),
      fetchAdminProductDocs(item.id),
    ])
    setReleases(relsRes.status === "fulfilled" ? relsRes.value : [])
    setProductDocs(docsRes.status === "fulfilled" ? docsRes.value : [])
    if (pricingRes.status === "fulfilled") {
      setProductForm((prev) => ({
        ...prev,
        pricing_enabled: pricingRes.value.pricing_enabled,
        pricing_note: pricingRes.value.pricing_note,
      }))
      setPricingDrafts(
        toPricingPlanDrafts(mergePlansWithTemplates(pricingRes.value.plans))
      )
    } else {
      setPricingDrafts(toPricingPlanDrafts(mergePlansWithTemplates([])))
    }
  }, [])

  const selectPost = useCallback((post: Post) => {
    setSelectedPostId(post.id)
    setPostForm({
      slug: post.slug,
      title: post.title,
      kind: post.kind,
      summary: post.summary,
      content_md: post.content_md,
      tagsText: post.tags.join(", "),
      is_published: post.is_published,
      is_pinned: post.is_pinned,
    })
  }, [])

  useEffect(() => {
    let active = true
    async function boot() {
      try {
        const me = await fetchAuthMe()
        if (!active) return
        setAuth(me)
        const { prodList, postList } = await loadAll()
        if (!active) return
        if (prodList[0]) await selectProduct(prodList[0])
        if (postList[0]) selectPost(postList[0])
      } catch (err) {
        if (err instanceof ApiError && (err.status === 401 || err.status === 403)) {
          router.replace("/admin/login")
          return
        }
        notify(err instanceof Error ? err.message : "加载后台数据失败")
      } finally {
        if (active) setLoading(false)
      }
    }
    boot()
    return () => {
      active = false
    }
  }, [loadAll, notify, router, selectPost, selectProduct])

  async function handleSaveProduct() {
    setBusy(true)
    try {
      const payload = {
        slug: productForm.slug.trim(),
        name: productForm.name.trim(),
        summary: productForm.summary,
        description_md: productForm.description_md,
        status: productForm.status,
        platforms: productForm.platformsText
          .split(",")
          .map((s) => s.trim())
          .filter(Boolean),
        github_repo: productForm.github_repo.trim(),
        download_url: productForm.download_url.trim(),
        cover_url: productForm.cover_url.trim(),
        model_url: productForm.model_url.trim(),
        latest_version: productForm.latest_version.trim(),
        pricing_enabled: productForm.pricing_enabled,
        pricing_note: productForm.pricing_note,
        privacy_policy_md: productForm.privacy_policy_md,
        ms_store_url: productForm.ms_store_url.trim(),
        site_enabled: productForm.site_enabled,
        site_config: productForm.site_config,
        sort_order: Number(productForm.sort_order) || 100,
        is_published: productForm.is_published,
      }
      const saved = selectedProductId
        ? await updateAdminProduct(selectedProductId, payload)
        : await createAdminProduct(payload)

      const { prodList } = await loadAll()
      const found = prodList.find((p) => p.id === saved.id)
      if (found) await selectProduct(found)
      notify("作品已保存，前台缓存已实时刷新")
    } catch (err) {
      notify(err instanceof Error ? err.message : "保存作品失败")
    } finally {
      setBusy(false)
    }
  }

  async function handleUploadSiteImage(
    file: File,
    field: SiteImageUploadField
  ) {
    setBusy(true)
    try {
      const res = await uploadAdminAsset(file, "sites")
      setProductForm((prev) => {
        if (field.startsWith("features.")) {
          const idx = Number(field.split(".")[1])
          const nextFeatures = prev.site_config.features.map((feat, i) =>
            i === idx ? { ...feat, image_url: res.url } : feat
          )
          return {
            ...prev,
            site_config: {
              ...prev.site_config,
              features: nextFeatures,
            },
          }
        }
        if (field.startsWith("media_items.")) {
          const [, rawIdx, subKey] = field.split(".")
          const idx = Number(rawIdx)
          const nextMedia = prev.site_config.media_items.map((item, i) =>
            i === idx && (subKey === "url" || subKey === "poster_url")
              ? { ...item, [subKey]: res.url }
              : item
          )
          return {
            ...prev,
            site_config: {
              ...prev.site_config,
              media_items: nextMedia,
            },
          }
        }
        return {
          ...prev,
          site_config: {
            ...prev.site_config,
            [field]: res.url,
          },
        }
      })
      const isVideo = res.content_type.startsWith("video/")
      notify(
        isVideo
          ? `演示视频上传成功 (${(res.size_bytes / (1024 * 1024)).toFixed(2)} MB)，记得点击保存独立官网配置`
          : "图片上传成功，记得点击保存独立官网配置"
      )
    } catch (err) {
      notify(err instanceof Error ? err.message : "上传媒体文件失败")
    } finally {
      setBusy(false)
    }
  }

  async function handleSaveProductPricing() {
    if (!selectedProductId) {
      notify("请先保存新作品基础信息，再配置定价方案")
      return
    }
    const converted = fromPricingPlanDrafts(pricingDrafts)
    if ("error" in converted) {
      notify(converted.error)
      return
    }
    setBusy(true)
    try {
      const saved = await updateAdminProductPricing(selectedProductId, {
        pricing_enabled: productForm.pricing_enabled,
        pricing_note: productForm.pricing_note,
        plans: converted.plans,
      })
      setPricingDrafts(
        toPricingPlanDrafts(mergePlansWithTemplates(saved.plans))
      )
      await loadAll()
      notify("产品定价方案已保存，前台定价页已同步")
    } catch (err) {
      notify(err instanceof Error ? err.message : "保存定价方案失败")
    } finally {
      setBusy(false)
    }
  }

  async function handleDeleteProduct() {
    if (!selectedProductId) return
    if (!window.confirm("确认删除该作品及其全部版本日志？此操作不可撤销。")) return
    setBusy(true)
    try {
      await deleteAdminProduct(selectedProductId)
      const { prodList } = await loadAll()
      if (prodList[0]) {
        await selectProduct(prodList[0])
      } else {
        setSelectedProductId(null)
        setProductForm(EMPTY_PRODUCT_FORM)
        setReleases([])
        setProductDocs([])
      }
      notify("已删除作品")
    } catch (err) {
      notify(err instanceof Error ? err.message : "删除失败")
    } finally {
      setBusy(false)
    }
  }

  async function handleSyncGithub() {
    if (!selectedProductId) return
    setBusy(true)
    try {
      const res = await syncProductGithubReleases(selectedProductId)
      const { prodList } = await loadAll()
      const found = prodList.find((p) => p.id === selectedProductId)
      if (found) await selectProduct(found)
      notify(`已同步 ${res.synced_count} 条 GitHub Releases`)
    } catch (err) {
      notify(err instanceof Error ? err.message : "同步 GitHub Releases 失败")
    } finally {
      setBusy(false)
    }
  }

  async function handleAddRelease() {
    if (!selectedProductId || !newRelVersion.trim()) return
    setBusy(true)
    try {
      await createAdminRelease(selectedProductId, {
        version: newRelVersion.trim(),
        release_url: newRelUrl.trim(),
        changelog_md: newRelLog,
      })
      setNewRelVersion("")
      setNewRelUrl("")
      setNewRelLog("")
      const rels = await fetchAdminReleases(selectedProductId)
      setReleases(rels)
      await loadAll()
      notify("已新增版本日志")
    } catch (err) {
      notify(err instanceof Error ? err.message : "新增版本失败")
    } finally {
      setBusy(false)
    }
  }

  async function handleDeleteRelease(releaseId: string) {
    if (!selectedProductId) return
    setBusy(true)
    try {
      await deleteAdminRelease(selectedProductId, releaseId)
      setReleases((prev) => prev.filter((r) => r.id !== releaseId))
      notify("已删除版本记录")
    } catch (err) {
      notify(err instanceof Error ? err.message : "删除版本失败")
    } finally {
      setBusy(false)
    }
  }

  async function handleSavePost() {
    setBusy(true)
    try {
      const payload = {
        slug: postForm.slug.trim(),
        title: postForm.title.trim(),
        kind: postForm.kind,
        summary: postForm.summary,
        content_md: postForm.content_md,
        tags: postForm.tagsText
          .split(",")
          .map((s) => s.trim())
          .filter(Boolean),
        is_published: postForm.is_published,
        is_pinned: postForm.is_pinned,
      }
      const saved = selectedPostId
        ? await updateAdminPost(selectedPostId, payload)
        : await createAdminPost(payload)

      const { postList } = await loadAll()
      const found = postList.find((p) => p.id === saved.id)
      if (found) selectPost(found)
      notify("内容已保存，前台实时同步")
    } catch (err) {
      notify(err instanceof Error ? err.message : "保存内容失败")
    } finally {
      setBusy(false)
    }
  }

  async function handleDeletePost() {
    if (!selectedPostId) return
    if (!window.confirm("确认删除该篇文章/随笔？")) return
    setBusy(true)
    try {
      await deleteAdminPost(selectedPostId)
      const { postList } = await loadAll()
      if (postList[0]) {
        selectPost(postList[0])
      } else {
        setSelectedPostId(null)
        setPostForm(EMPTY_POST_FORM)
      }
      notify("已删除内容")
    } catch (err) {
      notify(err instanceof Error ? err.message : "删除失败")
    } finally {
      setBusy(false)
    }
  }

  async function handleQuickNotePublish() {
    if (!quickNote.trim()) return
    setBusy(true)
    try {
      await createAdminPost({
        slug: "",
        title: "",
        kind: "note",
        summary: "",
        content_md: quickNote.trim(),
        tags: quickTag
          .split(",")
          .map((s) => s.trim())
          .filter(Boolean),
        is_published: true,
        is_pinned: false,
      })
      setQuickNote("")
      await loadAll()
      notify("随笔已发布到前台")
    } catch (err) {
      notify(err instanceof Error ? err.message : "发布随笔失败")
    } finally {
      setBusy(false)
    }
  }

  async function handleSaveProfile() {
    setBusy(true)
    try {
      await updateAdminProfile(profileForm)
      notify(
        tab === "home"
          ? "首页展示配置已保存，前台缓存已实时刷新"
          : "个人资料与收款配置已更新"
      )
    } catch (err) {
      notify(err instanceof Error ? err.message : "保存资料失败")
    } finally {
      setBusy(false)
    }
  }

  async function handleUpload(
    file: File | undefined,
    folder: "covers" | "posts" | "models" | "payments",
    onUrl: (url: string) => void
  ) {
    if (!file) return
    setBusy(true)
    try {
      const res = await uploadAdminAsset(file, folder)
      onUrl(res.url)
      notify(`上传成功 (${(res.size_bytes / 1024).toFixed(1)} KB)`)
    } catch (err) {
      notify(err instanceof Error ? err.message : "上传失败")
    } finally {
      setBusy(false)
    }
  }

  async function handleLogout() {
    await postLogout()
    router.replace("/admin/login")
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-[#faf9f5] flex items-center justify-center tabular-mono text-xs text-[#6c6a64]">
        VERIFYING ADMIN SESSION...
      </div>
    )
  }

  if (!auth) return null

  const filteredPosts =
    postFilter === "all" ? posts : posts.filter((p) => p.kind === postFilter)

  return (
    <div className="min-h-screen lg:h-screen lg:overflow-hidden flex flex-col lg:flex-row bg-[#faf9f5] text-[#141413]">
      {/* 左栏：暖炭黑固定高度极简侧栏（支持桌面端展开 / 收缩，永不跟随编辑区滚动拉伸） */}
      <aside
        className={`bg-[#181715] text-[#faf9f5] flex flex-col justify-between gap-6 border-b lg:border-b-0 lg:border-r border-[#2e2c28] lg:h-full lg:shrink-0 transition-[width] duration-200 ${
          sidebarCollapsed ? "p-3.5 lg:w-[68px]" : "p-5 lg:w-[228px]"
        }`}
      >
        <div className="space-y-6">
          <div
            className={`flex items-center ${
              sidebarCollapsed ? "flex-col gap-3" : "justify-between gap-2"
            }`}
          >
            <Link
              href="/"
              title="AnqWorks 首页"
              className="inline-flex items-center gap-2.5 font-medium text-sm tracking-tight"
            >
              <BrandLogo size={24} variant="light" />
              {!sidebarCollapsed && <span>AnqWorks</span>}
            </Link>

            <button
              type="button"
              onClick={() => setSidebarCollapsed((v) => !v)}
              aria-label={sidebarCollapsed ? "展开侧边栏" : "收起侧边栏"}
              title={sidebarCollapsed ? "展开侧边栏" : "收起侧边栏"}
              className="hidden lg:grid h-7 w-7 place-items-center rounded-[6px] border border-[#2e2c28] bg-[#252320] text-[#a09d96] hover:text-[#faf9f5] hover:border-[#cc785c] transition-colors shrink-0"
            >
              <svg
                width="14"
                height="14"
                viewBox="0 0 16 16"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.6"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                {sidebarCollapsed ? (
                  <path d="M6 3.5L10.5 8L6 12.5" />
                ) : (
                  <path d="M10 3.5L5.5 8L10 12.5" />
                )}
              </svg>
            </button>
          </div>

          <nav className="space-y-1.5 text-sm">
            {(
              [
                ["products", "作品与版本", products.length],
                ["posts", "文章与随笔", posts.length],
                ["home", "首页展示", profileForm.home_config.products_limit],
                ["profile", "个人资料", 1],
              ] as const
            ).map(([key, label, count]) => (
              <button
                key={key}
                type="button"
                onClick={() => setTab(key)}
                title={sidebarCollapsed ? `${label} (${count})` : undefined}
                className={`w-full rounded-[8px] text-left flex items-center text-sm transition-colors ${
                  sidebarCollapsed
                    ? "justify-center p-2.5"
                    : "justify-between px-3 py-2"
                } ${
                  tab === key
                    ? "bg-[#252320] text-[#faf9f5] font-medium border border-[#2e2c28]"
                    : "text-[#a09d96] hover:bg-[#252320]/60 hover:text-[#faf9f5] border border-transparent"
                }`}
              >
                <span className="inline-flex items-center gap-2.5 min-w-0">
                  <span
                    className={`shrink-0 ${
                      tab === key ? "text-[#cc785c]" : "text-[#8e8b82]"
                    }`}
                  >
                    {key === "products" && (
                      <svg
                        width="16"
                        height="16"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="1.8"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      >
                        <path d="M21 8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16Z" />
                        <path d="m3.3 7 8.7 5 8.7-5" />
                        <path d="M12 22V12" />
                      </svg>
                    )}
                    {key === "posts" && (
                      <svg
                        width="16"
                        height="16"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="1.8"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      >
                        <path d="M14.5 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7.5L14.5 2z" />
                        <polyline points="14 2 14 8 20 8" />
                        <line x1="8" y1="13" x2="16" y2="13" />
                        <line x1="8" y1="17" x2="13" y2="17" />
                      </svg>
                    )}
                    {key === "home" && (
                      <svg
                        width="16"
                        height="16"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="1.8"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      >
                        <rect x="3" y="3" width="7" height="7" rx="1" />
                        <rect x="14" y="3" width="7" height="7" rx="1" />
                        <rect x="3" y="14" width="7" height="7" rx="1" />
                        <rect x="14" y="14" width="7" height="7" rx="1" />
                      </svg>
                    )}
                    {key === "profile" && (
                      <svg
                        width="16"
                        height="16"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="1.8"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      >
                        <circle cx="12" cy="8" r="4" />
                        <path d="M20 21a8 8 0 0 0-16 0" />
                      </svg>
                    )}
                  </span>
                  {!sidebarCollapsed && <span className="truncate">{label}</span>}
                </span>
                {!sidebarCollapsed && (
                  <span className="tabular-mono text-xs opacity-75">{count}</span>
                )}
              </button>
            ))}
          </nav>
        </div>

        <div className="space-y-3 pt-4 border-t border-[#2e2c28] text-xs">
          {sidebarCollapsed ? (
            <div className="flex flex-col items-center gap-3">
              <span
                title={`已登录 @${auth.login}`}
                className="w-2 h-2 rounded-full bg-[#24b47e]"
              />
              <Link
                href="/"
                title="返回前台"
                className="text-[#a09d96] hover:text-[#faf9f5]"
              >
                ↗
              </Link>
              <button
                type="button"
                onClick={handleLogout}
                title="退出登录"
                className="text-[#a09d96] hover:text-[#cc785c] text-[11px]"
              >
                退
              </button>
            </div>
          ) : (
            <>
              <div className="flex items-center gap-2 tabular-mono text-[#faf9f5]">
                <span className="w-1.5 h-1.5 rounded-full bg-[#24b47e]" />
                <span className="truncate">@{auth.login}</span>
              </div>
              <div className="flex items-center justify-between text-[#a09d96]">
                <Link href="/" className="hover:text-[#faf9f5]">
                  前台 ↗
                </Link>
                <button
                  type="button"
                  onClick={handleLogout}
                  className="hover:text-[#cc785c]"
                >
                  退出
                </button>
              </div>
            </>
          )}
        </div>
      </aside>

      {/* 中栏：暖米色独立滚动目录 + 底部常驻快捷发随笔 */}
      <section className="lg:w-[320px] xl:w-[356px] lg:shrink-0 lg:h-full bg-[#f5f0e8] border-b lg:border-b-0 lg:border-r border-[#e6dfd8] flex flex-col lg:overflow-hidden">
        {/* 顶部标题栏（固定不滚） */}
        <div className="p-6 pb-4 shrink-0">
          {tab === "products" && (
            <div className="flex items-center justify-between">
              <div>
                <h1 className="font-serif text-2xl font-normal text-[#141413]">
                  作品与版本
                </h1>
                <p className="tabular-mono text-[11px] text-[#6c6a64]">
                  {products.length} ITEMS
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  setSelectedProductId(null)
                  setProductSubTab("details")
                  setProductForm(EMPTY_PRODUCT_FORM)
                  setPricingDrafts(
                    toPricingPlanDrafts(mergePlansWithTemplates([]))
                  )
                  setReleases([])
                  setProductDocs([])
                }}
                className="press-btn px-3 py-1.5 rounded-[8px] bg-[#181715] hover:bg-[#252320] text-[#faf9f5] text-xs font-medium"
              >
                + 新建作品
              </button>
            </div>
          )}

          {tab === "posts" && (
            <div className="flex items-center justify-between">
              <div>
                <h1 className="font-serif text-2xl font-normal text-[#141413]">
                  文章与随笔
                </h1>
                <div className="flex gap-2 pt-1.5 text-xs">
                  {(["all", "article", "note"] as const).map((f) => (
                    <button
                      key={f}
                      type="button"
                      onClick={() => setPostFilter(f)}
                      className={`px-2.5 py-0.5 rounded-full tabular-mono ${
                        postFilter === f
                          ? "bg-[#181715] text-[#faf9f5]"
                          : "text-[#6c6a64] hover:text-[#141413]"
                      }`}
                    >
                      {f === "all" ? "全部" : f === "article" ? "长文" : "随笔"}
                    </button>
                  ))}
                </div>
              </div>
              <button
                type="button"
                onClick={() => {
                  setSelectedPostId(null)
                  setPostForm(EMPTY_POST_FORM)
                }}
                className="press-btn px-3 py-1.5 rounded-[8px] bg-[#181715] hover:bg-[#252320] text-[#faf9f5] text-xs font-medium"
              >
                + 新建
              </button>
            </div>
          )}

          {tab === "home" && (
            <div className="space-y-2.5">
              <h1 className="font-serif text-2xl font-normal text-[#141413]">
                首页展示
              </h1>
              <p className="text-xs text-[#6c6a64] leading-relaxed">
                自由设定首页作品（含 Live Inspection）、长文与随笔的展示上限、挑选条目与排列顺序。
              </p>
              <div className="rounded-[8px] border border-[#e6dfd8] bg-[#faf9f5] p-3 space-y-1.5 tabular-mono text-[11px] text-[#3d3d3a]">
                <div className="flex justify-between">
                  <span className="text-[#6c6a64]">作品 / Live</span>
                  <span>
                    上限 {profileForm.home_config.products_limit} ·{" "}
                    {profileForm.home_config.featured_product_ids.length > 0
                      ? `手动 ${profileForm.home_config.featured_product_ids.length} 项`
                      : "自动"}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#6c6a64]">长文目录</span>
                  <span>
                    上限 {profileForm.home_config.articles_limit} ·{" "}
                    {profileForm.home_config.featured_article_ids.length > 0
                      ? `手动 ${profileForm.home_config.featured_article_ids.length} 项`
                      : "自动"}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#6c6a64]">随笔手记</span>
                  <span>
                    上限 {profileForm.home_config.notes_limit} ·{" "}
                    {profileForm.home_config.featured_note_ids.length > 0
                      ? `手动 ${profileForm.home_config.featured_note_ids.length} 项`
                      : "自动"}
                  </span>
                </div>
              </div>
            </div>
          )}

          {tab === "profile" && (
            <div className="space-y-2">
              <h1 className="font-serif text-2xl font-normal text-[#141413]">
                站点与个人资料
              </h1>
              <p className="text-xs text-[#6c6a64] leading-relaxed">
                修改右侧个人简介、状态标语和外链后点保存，前台首页与页脚立即同步更新。
              </p>
            </div>
          )}
        </div>

        {/* 目录列表区（独立垂直滚动，与左侧栏及右编辑区互不影响） */}
        <div className="flex-1 min-h-0 overflow-y-auto anq-scroll px-6">
          {tab === "products" && (
            <div className="divide-y divide-[#e6dfd8] border-y border-[#e6dfd8]">
              {products.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => selectProduct(p)}
                  className={`w-full text-left py-3.5 px-3 flex items-center justify-between gap-3 transition-colors ${
                    selectedProductId === p.id
                      ? "bg-[#e8e0d2] rounded-[8px]"
                      : "hover:bg-[#efe9de]"
                  }`}
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="font-medium text-sm truncate">
                        {p.name}
                      </span>
                      <span
                        className={`px-2 py-0.5 rounded-full tabular-mono text-[10px] font-medium shrink-0 ${
                          p.status === "published"
                            ? "bg-[#faf9f5] text-[#141413] border border-[#e6dfd8]"
                            : p.status === "beta"
                              ? "bg-[#cc785c] text-white"
                              : "bg-[#efe9de] text-[#6c6a64]"
                        }`}
                      >
                        {p.latest_version || p.status.toUpperCase()}
                      </span>
                    </div>
                    <div className="tabular-mono text-[11px] text-[#6c6a64] truncate">
                      /{p.slug} · {p.is_published ? "公开" : "草稿"} ·{" "}
                      {p.release_count} 版本
                      {p.site_enabled ? " · 官网" : ""}
                      {p.doc_count > 0 ? ` · ${p.doc_count}文档` : ""}
                      {p.ms_store_url ? " · 商店" : ""}
                      {p.pricing_enabled ? ` · 定价(${p.pricing_plan_count}档)` : ""}
                      {p.privacy_policy_md?.trim() ? " · 隐私" : ""}
                    </div>
                  </div>
                  <span className="tabular-mono text-xs text-[#6c6a64]">→</span>
                </button>
              ))}
            </div>
          )}

          {tab === "posts" && (
            <div className="divide-y divide-[#e6dfd8] border-y border-[#e6dfd8]">
              {filteredPosts.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => selectPost(p)}
                  className={`w-full text-left py-3.5 px-3 space-y-1 transition-colors ${
                    selectedPostId === p.id
                      ? "bg-[#e8e0d2] rounded-[8px]"
                      : "hover:bg-[#efe9de]"
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-medium text-sm truncate">
                      {p.title}
                    </span>
                    <span className="tabular-mono text-[10px] text-[#6c6a64] shrink-0">
                      {p.kind === "article" ? "长文" : "随笔"}
                    </span>
                  </div>
                  <div className="tabular-mono text-[11px] text-[#6c6a64] flex gap-2">
                    <span>{p.is_published ? "已发布" : "草稿"}</span>
                    {p.is_pinned && (
                      <span className="text-[#cc785c] font-medium">置顶</span>
                    )}
                  </div>
                </button>
              ))}
            </div>
          )}
        </div>

        {/* 底部常驻：随手发一条随笔（固定在目录栏底部，不随目录滚动） */}
        <div className="p-6 pt-4 border-t border-[#e6dfd8] space-y-2.5 shrink-0 bg-[#f5f0e8]">
          <div className="tabular-mono caption-upper text-[#6c6a64]">
            QUICK NOTE · 随手发一条随笔
          </div>
          <textarea
            rows={3}
            value={quickNote}
            onChange={(e) => setQuickNote(e.target.value)}
            placeholder="记一句此刻的开发想法，点发布立即上首页…"
            className="w-full rounded-[8px] bg-white border border-[#e6dfd8] p-3 text-sm text-[#141413] placeholder:text-[#8e8b82] focus:outline-none focus:border-[#cc785c]"
          />
          <div className="flex items-center justify-between gap-2">
            <input
              value={quickTag}
              onChange={(e) => setQuickTag(e.target.value)}
              placeholder="标签，逗号分隔"
              className="w-36 px-2.5 py-1.5 rounded-[8px] bg-white border border-[#e6dfd8] tabular-mono text-xs text-[#141413]"
            />
            <button
              type="button"
              disabled={busy || !quickNote.trim()}
              onClick={handleQuickNotePublish}
              className="press-btn px-4 py-1.5 rounded-[8px] bg-[#cc785c] hover:bg-[#a9583e] text-white text-xs font-medium disabled:opacity-50"
            >
              发布随笔
            </button>
          </div>
        </div>
      </section>

      {/* 右栏：独立垂直滚动的纯白无干扰编辑区 */}
      <section className="flex-1 min-w-0 lg:h-full lg:overflow-y-auto anq-scroll bg-white p-6 sm:p-10">
        {tab === "products" && (
          <div className="w-full space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-[#e6dfd8]">
              <div className="space-y-2.5">
                <h2 className="font-serif text-2xl font-normal text-[#141413]">
                  {selectedProductId ? `编辑作品：${productForm.name}` : "新建作品"}
                </h2>
                {selectedProductId && (
                  <div className="inline-flex flex-wrap items-center gap-1 rounded-[8px] border border-[#e6dfd8] bg-[#f5f0e8] p-1 text-xs">
                    {(
                      [
                        ["details", "基础与详情"],
                        [
                          "site",
                          productForm.site_enabled
                            ? "独立官网 · 已开启"
                            : "独立官网",
                        ],
                        ["docs", `文档中心 (${productDocs.length})`],
                        [
                          "pricing",
                          productForm.pricing_enabled
                            ? "定价方案 · 已开启"
                            : "定价方案",
                        ],
                        [
                          "privacy",
                          productForm.privacy_policy_md.trim()
                            ? "隐私策略 · 已配置"
                            : "隐私策略",
                        ],
                        ["releases", `版本日志 (${releases.length})`],
                      ] as const
                    ).map(([subKey, subLabel]) => (
                      <button
                        key={subKey}
                        type="button"
                        onClick={() => setProductSubTab(subKey)}
                        className={`px-3 py-1 rounded-[6px] transition-colors cursor-pointer ${
                          productSubTab === subKey
                            ? "bg-[#181715] text-[#faf9f5] font-medium"
                            : "text-[#6c6a64] hover:text-[#141413]"
                        }`}
                      >
                        {subLabel}
                      </button>
                    ))}
                  </div>
                )}
              </div>
              <div className="flex items-center gap-2">
                {selectedProductId &&
                  (productSubTab === "details" ||
                    productSubTab === "releases") && (
                    <button
                      disabled={busy}
                      onClick={handleSyncGithub}
                      className="press-btn px-3 py-1.5 rounded-[8px] bg-[#efe9de] hover:bg-[#e8e0d2] text-[#141413] text-xs font-medium disabled:opacity-50"
                    >
                      一键同步 GitHub Releases
                    </button>
                  )}
                {productSubTab === "details" && (
                  <button
                    onClick={() => setPreviewProductMd((v) => !v)}
                    className="px-2.5 py-1.5 rounded-[8px] border border-[#e6dfd8] bg-[#faf9f5] text-xs text-[#141413]"
                  >
                    {previewProductMd ? "返回编辑" : "预览 MD"}
                  </button>
                )}
              </div>
            </div>

            {productSubTab === "site" && selectedProductId ? (
              <ProductSiteEditor
                productSlug={productForm.slug}
                productName={productForm.name}
                productCoverUrl={productForm.cover_url}
                pricingEnabled={productForm.pricing_enabled}
                siteEnabled={productForm.site_enabled}
                siteConfig={productForm.site_config}
                busy={busy}
                onToggleEnabled={(enabled) =>
                  setProductForm((prev) => ({
                    ...prev,
                    site_enabled: enabled,
                  }))
                }
                onChangeConfig={(site_config) =>
                  setProductForm((prev) => ({ ...prev, site_config }))
                }
                onUploadImage={handleUploadSiteImage}
                onSave={handleSaveProduct}
                onNotify={notify}
              />
            ) : productSubTab === "docs" && selectedProductId ? (
              <ProductDocsEditor
                key={selectedProductId}
                productId={selectedProductId}
                productSlug={productForm.slug}
                siteEnabled={productForm.site_enabled}
                docs={productDocs}
                onRefresh={async () => {
                  const [docsList] = await Promise.all([
                    fetchAdminProductDocs(selectedProductId),
                    loadAll(),
                  ])
                  setProductDocs(docsList)
                }}
                onNotify={notify}
              />
            ) : productSubTab === "pricing" && selectedProductId ? (
              <ProductPricingEditor
                productSlug={productForm.slug}
                pricingEnabled={productForm.pricing_enabled}
                pricingNote={productForm.pricing_note}
                drafts={pricingDrafts}
                busy={busy}
                onToggleEnabled={(enabled) =>
                  setProductForm((prev) => ({
                    ...prev,
                    pricing_enabled: enabled,
                  }))
                }
                onChangeNote={(note) =>
                  setProductForm((prev) => ({ ...prev, pricing_note: note }))
                }
                onChangeDrafts={setPricingDrafts}
                onSave={handleSaveProductPricing}
              />
            ) : productSubTab === "privacy" && selectedProductId ? (
              <div className="space-y-5">
                <div className="rounded-[10px] border border-[#e6dfd8] bg-[#f5f0e8] p-4 flex flex-wrap items-center justify-between gap-3">
                  <div className="space-y-0.5">
                    <div className="text-sm font-medium text-[#141413]">
                      产品独立隐私策略（Markdown）
                    </div>
                    <p className="text-xs text-[#6c6a64]">
                      {productForm.privacy_policy_md.trim()
                        ? "已填写内容，作品详情页与定价页会自动露出「隐私策略」入口。"
                        : "留空时前台详情页不显示隐私策略入口；填写后可作为微软商店等平台的隐私链接。"}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    {productForm.slug && (
                      <>
                        <Link
                          href={`/products/${productForm.slug}/privacy`}
                          target="_blank"
                          className="tabular-mono text-xs text-[#cc785c] hover:underline px-1.5"
                        >
                          预览 /products/{productForm.slug}/privacy ↗
                        </Link>
                        <button
                          type="button"
                          onClick={async () => {
                            const url = `${window.location.origin}/products/${productForm.slug}/privacy`
                            try {
                              await navigator.clipboard.writeText(url)
                              notify("已复制隐私策略公开链接")
                            } catch {
                              notify("复制失败，请手动复制预览链接")
                            }
                          }}
                          className="px-2.5 py-1.5 rounded-[8px] border border-[#e6dfd8] bg-white hover:bg-[#efe9de] text-xs text-[#141413]"
                        >
                          复制公开链接
                        </button>
                      </>
                    )}
                    <button
                      type="button"
                      onClick={() => {
                        if (
                          productForm.privacy_policy_md.trim() &&
                          !window.confirm(
                            "当前已有隐私策略内容，确认用常用模板覆盖吗？"
                          )
                        ) {
                          return
                        }
                        setProductForm((prev) => ({
                          ...prev,
                          privacy_policy_md: buildPrivacyPolicyTemplate(
                            prev.name
                          ),
                        }))
                        setPreviewPrivacyMd(false)
                      }}
                      className="px-2.5 py-1.5 rounded-[8px] bg-[#efe9de] hover:bg-[#e8e0d2] text-xs text-[#141413]"
                    >
                      填入常用模板
                    </button>
                    <button
                      type="button"
                      onClick={() => setPreviewPrivacyMd((v) => !v)}
                      className="px-2.5 py-1.5 rounded-[8px] border border-[#e6dfd8] bg-white text-xs text-[#141413]"
                    >
                      {previewPrivacyMd ? "返回编辑" : "预览 MD"}
                    </button>
                  </div>
                </div>

                {previewPrivacyMd ? (
                  <div className="rounded-lg bg-[#faf9f5] p-6 border border-[#e6dfd8] min-h-[320px]">
                    {productForm.privacy_policy_md.trim() ? (
                      <MarkdownView content={productForm.privacy_policy_md} />
                    ) : (
                      <p className="text-sm text-[#6c6a64]">
                        暂无内容，可点击上方「填入常用模板」快速生成。
                      </p>
                    )}
                  </div>
                ) : (
                  <textarea
                    rows={16}
                    value={productForm.privacy_policy_md}
                    onChange={(e) =>
                      setProductForm({
                        ...productForm,
                        privacy_policy_md: e.target.value,
                      })
                    }
                    placeholder="使用 Markdown 编写该产品的隐私策略（留空表示不展示隐私策略入口）..."
                    className="w-full px-3.5 py-3 rounded-md bg-[#faf9f5] border border-[#e6dfd8] text-sm leading-relaxed tabular-mono"
                  />
                )}

                <div className="flex items-center justify-between gap-3 pt-1">
                  <span className="text-xs text-[#6c6a64]">
                    仅当正文内容发生变更时，系统才会刷新隐私策略页上的「更新日期」。
                  </span>
                  <button
                    type="button"
                    disabled={busy}
                    onClick={handleSaveProduct}
                    className="press-btn px-5 py-2.5 rounded-lg bg-[#cc785c] hover:bg-[#a9583e] text-white text-sm font-medium disabled:opacity-50"
                  >
                    保存隐私策略并更新前台
                  </button>
                </div>
              </div>
            ) : productSubTab === "releases" && selectedProductId ? (
              <div className="space-y-4">
                <div className="rounded-lg bg-[#f5f0e8] p-4 space-y-2.5">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    <input
                      value={newRelVersion}
                      onChange={(e) => setNewRelVersion(e.target.value)}
                      placeholder="版本号（如 v1.5.0）"
                      className="px-3 py-1.5 rounded bg-white border border-[#e6dfd8] text-xs tabular-mono"
                    />
                    <input
                      value={newRelUrl}
                      onChange={(e) => setNewRelUrl(e.target.value)}
                      placeholder="GitHub Release 链接"
                      className="px-3 py-1.5 rounded bg-white border border-[#e6dfd8] text-xs tabular-mono"
                    />
                  </div>
                  <textarea
                    rows={2}
                    value={newRelLog}
                    onChange={(e) => setNewRelLog(e.target.value)}
                    placeholder="更新日志 Markdown（如 - 新增：...）"
                    className="w-full px-3 py-1.5 rounded bg-white border border-[#e6dfd8] text-xs"
                  />
                  <button
                    disabled={busy || !newRelVersion.trim()}
                    onClick={handleAddRelease}
                    className="press-btn px-3.5 py-1.5 rounded bg-[#181715] hover:bg-[#252320] text-[#faf9f5] text-xs disabled:opacity-50"
                  >
                    + 手动添加版本
                  </button>
                </div>

                <div className="divide-y divide-[#e6dfd8] border-y border-[#e6dfd8]">
                  {releases.map((r) => (
                    <div
                      key={r.id}
                      className="py-3 flex items-start justify-between gap-4 text-xs"
                    >
                      <div className="space-y-1">
                        <div className="flex items-center gap-2 tabular-mono">
                          <span className="font-bold">{r.version}</span>
                          <span className="text-[#6c6a64]">
                            {r.release_date}
                          </span>
                        </div>
                        <p className="text-[#3d3d3a] whitespace-pre-line">
                          {r.changelog_md}
                        </p>
                      </div>
                      <button
                        onClick={() => handleDeleteRelease(r.id)}
                        className="text-[#6c6a64] hover:text-[#c64545] shrink-0"
                      >
                        删除
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            ) : (
              <>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <label className="block space-y-1">
                <span className="text-xs text-[#6c6a64]">名称</span>
                <input
                  value={productForm.name}
                  onChange={(e) =>
                    setProductForm({ ...productForm, name: e.target.value })
                  }
                  className="w-full px-3 py-2 rounded-md bg-[#faf9f5] border border-[#e6dfd8] text-sm"
                />
              </label>
              <label className="block space-y-1">
                <span className="text-xs text-[#6c6a64]">URL Slug</span>
                <input
                  value={productForm.slug}
                  onChange={(e) =>
                    setProductForm({ ...productForm, slug: e.target.value })
                  }
                  placeholder="zephbar"
                  className="w-full px-3 py-2 rounded-md bg-[#faf9f5] border border-[#e6dfd8] text-sm tabular-mono"
                />
              </label>
              <label className="block space-y-1">
                <span className="text-xs text-[#6c6a64]">状态</span>
                <select
                  value={productForm.status}
                  onChange={(e) =>
                    setProductForm({
                      ...productForm,
                      status: e.target.value as ProductStatus,
                    })
                  }
                  className="w-full px-3 py-2 rounded-md bg-[#faf9f5] border border-[#e6dfd8] text-sm"
                >
                  <option value="published">已发布 (published)</option>
                  <option value="beta">Beta 测试 (beta)</option>
                  <option value="wip">开发中 (wip)</option>
                </select>
              </label>
              <label className="block space-y-1">
                <span className="text-xs text-[#6c6a64]">
                  最新版本号 / 排序权重
                </span>
                <div className="flex gap-2">
                  <input
                    value={productForm.latest_version}
                    onChange={(e) =>
                      setProductForm({
                        ...productForm,
                        latest_version: e.target.value,
                      })
                    }
                    placeholder="v1.4.2"
                    className="flex-1 px-3 py-2 rounded-md bg-[#faf9f5] border border-[#e6dfd8] text-sm tabular-mono"
                  />
                  <input
                    type="number"
                    value={productForm.sort_order}
                    onChange={(e) =>
                      setProductForm({
                        ...productForm,
                        sort_order: Number(e.target.value),
                      })
                    }
                    className="w-20 px-2.5 py-2 rounded-md bg-[#faf9f5] border border-[#e6dfd8] text-sm tabular-mono"
                  />
                </div>
              </label>
            </div>

            <label className="block space-y-1">
              <span className="text-xs text-[#6c6a64]">一句话简介</span>
              <input
                value={productForm.summary}
                onChange={(e) =>
                  setProductForm({ ...productForm, summary: e.target.value })
                }
                className="w-full px-3 py-2 rounded-md bg-[#faf9f5] border border-[#e6dfd8] text-sm"
              />
            </label>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <label className="block space-y-1">
                <span className="text-xs text-[#6c6a64]">
                  GitHub 仓库 (owner/repo)
                </span>
                <input
                  value={productForm.github_repo}
                  onChange={(e) =>
                    setProductForm({
                      ...productForm,
                      github_repo: e.target.value,
                    })
                  }
                  placeholder="lijianqiao/ZephBar"
                  className="w-full px-3 py-2 rounded-md bg-[#faf9f5] border border-[#e6dfd8] text-xs tabular-mono"
                />
              </label>
              <label className="block space-y-1">
                <span className="text-xs text-[#6c6a64]">
                  支持平台（逗号分隔）
                </span>
                <input
                  value={productForm.platformsText}
                  onChange={(e) =>
                    setProductForm({
                      ...productForm,
                      platformsText: e.target.value,
                    })
                  }
                  className="w-full px-3 py-2 rounded-md bg-[#faf9f5] border border-[#e6dfd8] text-xs tabular-mono"
                />
              </label>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <label className="block space-y-1">
                <span className="text-xs text-[#6c6a64]">
                  GitHub Releases 下载直链（可选）
                </span>
                <input
                  value={productForm.download_url}
                  onChange={(e) =>
                    setProductForm({
                      ...productForm,
                      download_url: e.target.value,
                    })
                  }
                  placeholder="https://github.com/..."
                  className="w-full px-3 py-2 rounded-md bg-[#faf9f5] border border-[#e6dfd8] text-xs tabular-mono"
                />
              </label>
              <label className="block space-y-1">
                <span className="text-xs text-[#6c6a64]">
                  微软商店下载链接（Microsoft Store，可选）
                </span>
                <input
                  value={productForm.ms_store_url}
                  onChange={(e) =>
                    setProductForm({
                      ...productForm,
                      ms_store_url: e.target.value,
                    })
                  }
                  placeholder="https://apps.microsoft.com/detail/..."
                  className="w-full px-3 py-2 rounded-md bg-[#faf9f5] border border-[#e6dfd8] text-xs tabular-mono"
                />
              </label>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1">
                <span className="text-xs text-[#6c6a64]">封面图 URL</span>
                <div className="flex gap-2">
                  <input
                    value={productForm.cover_url}
                    onChange={(e) =>
                      setProductForm({
                        ...productForm,
                        cover_url: e.target.value,
                      })
                    }
                    className="flex-1 px-2.5 py-2 rounded-md bg-[#faf9f5] border border-[#e6dfd8] text-xs tabular-mono"
                  />
                  <label className="px-2.5 py-2 rounded-md bg-[#efe9de] hover:bg-[#e8e0d2] text-xs cursor-pointer shrink-0">
                    上传图
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={(e) =>
                        handleUpload(e.target.files?.[0], "covers", (url) =>
                          setProductForm((prev) => ({ ...prev, cover_url: url }))
                        )
                      }
                    />
                  </label>
                </div>
              </div>
              <div className="space-y-1">
                <span className="text-xs text-[#6c6a64]">
                  3D .glb 模型 URL（可选 ≤ 3MB）
                </span>
                <div className="flex gap-2">
                  <input
                    value={productForm.model_url}
                    onChange={(e) =>
                      setProductForm({
                        ...productForm,
                        model_url: e.target.value,
                      })
                    }
                    className="flex-1 px-2.5 py-2 rounded-md bg-[#faf9f5] border border-[#e6dfd8] text-xs tabular-mono"
                  />
                  <label className="px-2.5 py-2 rounded-md bg-[#efe9de] hover:bg-[#e8e0d2] text-xs cursor-pointer shrink-0">
                    传 GLB
                    <input
                      type="file"
                      accept=".glb"
                      className="hidden"
                      onChange={(e) =>
                        handleUpload(e.target.files?.[0], "models", (url) =>
                          setProductForm((prev) => ({ ...prev, model_url: url }))
                        )
                      }
                    />
                  </label>
                </div>
              </div>
            </div>

            <div className="space-y-1.5">
              <span className="text-xs text-[#6c6a64]">详细介绍（Markdown）</span>
              {previewProductMd ? (
                <div className="rounded-lg bg-[#faf9f5] p-5 border border-[#e6dfd8]">
                  <MarkdownView content={productForm.description_md} />
                </div>
              ) : (
                <textarea
                  rows={6}
                  value={productForm.description_md}
                  onChange={(e) =>
                    setProductForm({
                      ...productForm,
                      description_md: e.target.value,
                    })
                  }
                  className="w-full px-3 py-2.5 rounded-md bg-[#faf9f5] border border-[#e6dfd8] text-sm leading-relaxed"
                />
              )}
            </div>

            <div className="flex items-center justify-between pt-2">
              <label className="flex items-center gap-2 text-sm cursor-pointer">
                <input
                  type="checkbox"
                  checked={productForm.is_published}
                  onChange={(e) =>
                    setProductForm({
                      ...productForm,
                      is_published: e.target.checked,
                    })
                  }
                />
                <span>在前台公开展示</span>
              </label>

              <div className="flex items-center gap-3">
                {selectedProductId && (
                  <button
                    disabled={busy}
                    onClick={handleDeleteProduct}
                    className="text-xs text-[#6c6a64] hover:text-[#c64545]"
                  >
                    删除作品
                  </button>
                )}
                <button
                  disabled={busy}
                  onClick={handleSaveProduct}
                  className="press-btn px-5 py-2.5 rounded-lg bg-[#cc785c] hover:bg-[#a9583e] text-white text-sm font-medium disabled:opacity-50"
                >
                  保存并更新前台
                </button>
              </div>
            </div>
              </>
            )}
          </div>
        )}

        {tab === "posts" && (
          <div className="w-full space-y-5">
            <div className="flex items-center justify-between pb-4 border-b border-[#e6dfd8]">
              <h2 className="text-lg font-bold">
                {selectedPostId ? "编辑内容" : "新建文章 / 随笔"}
              </h2>
              <div className="flex items-center gap-2">
                <label className="px-2.5 py-1.5 rounded-md bg-[#efe9de] hover:bg-[#e8e0d2] text-xs cursor-pointer">
                  插入图片
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={(e) =>
                      handleUpload(e.target.files?.[0], "posts", (url) =>
                        setPostForm((prev) => ({
                          ...prev,
                          content_md: `${prev.content_md}\n\n![image](${url})\n`,
                        }))
                      )
                    }
                  />
                </label>
                <button
                  onClick={() => setPreviewPostMd((v) => !v)}
                  className="px-2.5 py-1.5 rounded-md bg-[#faf9f5] border border-[#e6dfd8] text-xs"
                >
                  {previewPostMd ? "返回编辑" : "预览 MD"}
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <label className="sm:col-span-2 block space-y-1">
                <span className="text-xs text-[#6c6a64]">标题</span>
                <input
                  value={postForm.title}
                  onChange={(e) =>
                    setPostForm({ ...postForm, title: e.target.value })
                  }
                  className="w-full px-3 py-2 rounded-md bg-[#faf9f5] border border-[#e6dfd8] text-sm"
                />
              </label>
              <label className="block space-y-1">
                <span className="text-xs text-[#6c6a64]">类型</span>
                <select
                  value={postForm.kind}
                  onChange={(e) =>
                    setPostForm({
                      ...postForm,
                      kind: e.target.value as PostKind,
                    })
                  }
                  className="w-full px-3 py-2 rounded-md bg-[#faf9f5] border border-[#e6dfd8] text-sm"
                >
                  <option value="article">长文 (article)</option>
                  <option value="note">随笔 (note)</option>
                </select>
              </label>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <label className="block space-y-1">
                <span className="text-xs text-[#6c6a64]">
                  URL Slug（随笔可留空自动生成）
                </span>
                <input
                  value={postForm.slug}
                  onChange={(e) =>
                    setPostForm({ ...postForm, slug: e.target.value })
                  }
                  className="w-full px-3 py-2 rounded-md bg-[#faf9f5] border border-[#e6dfd8] text-xs tabular-mono"
                />
              </label>
              <label className="block space-y-1">
                <span className="text-xs text-[#6c6a64]">标签（逗号分隔）</span>
                <input
                  value={postForm.tagsText}
                  onChange={(e) =>
                    setPostForm({ ...postForm, tagsText: e.target.value })
                  }
                  className="w-full px-3 py-2 rounded-md bg-[#faf9f5] border border-[#e6dfd8] text-xs tabular-mono"
                />
              </label>
            </div>

            {postForm.kind === "article" && (
              <label className="block space-y-1">
                <span className="text-xs text-[#6c6a64]">摘要</span>
                <input
                  value={postForm.summary}
                  onChange={(e) =>
                    setPostForm({ ...postForm, summary: e.target.value })
                  }
                  className="w-full px-3 py-2 rounded-md bg-[#faf9f5] border border-[#e6dfd8] text-sm"
                />
              </label>
            )}

            <div className="space-y-1.5">
              <span className="text-xs text-[#6c6a64]">正文（Markdown）</span>
              {previewPostMd ? (
                <div className="rounded-lg bg-[#faf9f5] p-5 border border-[#e6dfd8] min-h-[240px]">
                  <MarkdownView content={postForm.content_md} />
                </div>
              ) : (
                <textarea
                  rows={12}
                  value={postForm.content_md}
                  onChange={(e) =>
                    setPostForm({ ...postForm, content_md: e.target.value })
                  }
                  className="w-full px-3 py-2.5 rounded-md bg-[#faf9f5] border border-[#e6dfd8] text-sm leading-relaxed tabular-mono"
                />
              )}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-4 pt-2">
              <div className="flex items-center gap-5 text-sm">
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={postForm.is_published}
                    onChange={(e) =>
                      setPostForm({
                        ...postForm,
                        is_published: e.target.checked,
                      })
                    }
                  />
                  <span>已发布</span>
                </label>
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={postForm.is_pinned}
                    onChange={(e) =>
                      setPostForm({ ...postForm, is_pinned: e.target.checked })
                    }
                  />
                  <span>置顶</span>
                </label>
              </div>
              <div className="flex items-center gap-3">
                {selectedPostId && (
                  <button
                    disabled={busy}
                    onClick={handleDeletePost}
                    className="text-xs text-[#6c6a64] hover:text-[#c64545]"
                  >
                    删除
                  </button>
                )}
                <button
                  disabled={busy}
                  onClick={handleSavePost}
                  className="press-btn px-5 py-2.5 rounded-lg bg-[#cc785c] hover:bg-[#a9583e] text-white text-sm font-medium disabled:opacity-50"
                >
                  保存并同步前台
                </button>
              </div>
            </div>
          </div>
        )}

        {tab === "home" && (
          <HomeDisplayEditor
            config={profileForm.home_config}
            products={products}
            posts={posts}
            busy={busy}
            onChange={(home_config) =>
              setProfileForm((prev) => ({ ...prev, home_config }))
            }
            onSave={handleSaveProfile}
          />
        )}

        {tab === "profile" && (
          <div className="w-full space-y-5">
            <h2 className="text-lg font-bold pb-4 border-b border-[#e6dfd8]">
              编辑站点个人资料
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <label className="block space-y-1">
                <span className="text-xs text-[#6c6a64]">显示名称</span>
                <input
                  value={profileForm.display_name}
                  onChange={(e) =>
                    setProfileForm({
                      ...profileForm,
                      display_name: e.target.value,
                    })
                  }
                  className="w-full px-3 py-2 rounded-md bg-[#faf9f5] border border-[#e6dfd8] text-sm"
                />
              </label>
              <label className="block space-y-1">
                <span className="text-xs text-[#6c6a64]">状态角标</span>
                <input
                  value={profileForm.status_text}
                  onChange={(e) =>
                    setProfileForm({
                      ...profileForm,
                      status_text: e.target.value,
                    })
                  }
                  className="w-full px-3 py-2 rounded-md bg-[#faf9f5] border border-[#e6dfd8] text-xs tabular-mono"
                />
              </label>
            </div>
            <label className="block space-y-1">
              <span className="text-xs text-[#6c6a64]">首页副标题</span>
              <input
                value={profileForm.headline}
                onChange={(e) =>
                  setProfileForm({ ...profileForm, headline: e.target.value })
                }
                className="w-full px-3 py-2 rounded-md bg-[#faf9f5] border border-[#e6dfd8] text-sm"
              />
            </label>
            <label className="block space-y-1">
              <span className="text-xs text-[#6c6a64]">个人简介（Markdown）</span>
              <textarea
                rows={5}
                value={profileForm.bio_md}
                onChange={(e) =>
                  setProfileForm({ ...profileForm, bio_md: e.target.value })
                }
                className="w-full px-3 py-2.5 rounded-md bg-[#faf9f5] border border-[#e6dfd8] text-sm"
              />
            </label>

            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs text-[#6c6a64]">社交与外链</span>
                <button
                  onClick={() =>
                    setProfileForm((prev) => ({
                      ...prev,
                      social_links: [
                        ...prev.social_links,
                        { label: "", url: "" },
                      ],
                    }))
                  }
                  className="text-xs text-[#cc785c] font-medium"
                >
                  + 新增外链
                </button>
              </div>
              {profileForm.social_links.map((link, idx) => (
                <div key={idx} className="flex gap-2">
                  <input
                    value={link.label}
                    placeholder="名称"
                    onChange={(e) => {
                      const next = [...profileForm.social_links]
                      next[idx] = { ...next[idx], label: e.target.value }
                      setProfileForm({ ...profileForm, social_links: next })
                    }}
                    className="w-32 px-2.5 py-1.5 rounded bg-[#faf9f5] border border-[#e6dfd8] text-xs"
                  />
                  <input
                    value={link.url}
                    placeholder="https://..."
                    onChange={(e) => {
                      const next = [...profileForm.social_links]
                      next[idx] = { ...next[idx], url: e.target.value }
                      setProfileForm({ ...profileForm, social_links: next })
                    }}
                    className="flex-1 px-2.5 py-1.5 rounded bg-[#faf9f5] border border-[#e6dfd8] text-xs tabular-mono"
                  />
                  <button
                    onClick={() =>
                      setProfileForm({
                        ...profileForm,
                        social_links: profileForm.social_links.filter(
                          (_, i) => i !== idx
                        ),
                      })
                    }
                    className="px-2 text-xs text-[#6c6a64] hover:text-[#c64545]"
                  >
                    删
                  </button>
                </div>
              ))}
            </div>

            <div className="pt-4 border-t border-[#e6dfd8] space-y-3">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <span className="text-sm font-medium text-[#141413]">
                    全局收款方式（支付宝 / 微信支付）
                  </span>
                  <p className="text-xs text-[#6c6a64]">
                    所有开启定价的产品共用此处收款码与付款指引；后续可随时新增其他支付渠道。
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    setProfileForm((prev) => ({
                      ...prev,
                      payment_methods: [
                        ...prev.payment_methods,
                        {
                          id: `pay_${prev.payment_methods.length + 1}`,
                          name: "新支付方式",
                          enabled: true,
                          qr_url: "",
                          checkout_url: "",
                          instructions: "",
                        },
                      ],
                    }))
                  }
                  className="text-xs text-[#cc785c] font-medium shrink-0"
                >
                  + 新增支付方式
                </button>
              </div>

              <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
                {profileForm.payment_methods.map((method, idx) => (
                  <div
                    key={`${method.id}-${idx}`}
                    className="rounded-[10px] border border-[#e6dfd8] bg-[#faf9f5] p-4 space-y-3"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <label className="flex items-center gap-1.5 text-xs cursor-pointer">
                          <input
                            type="checkbox"
                            checked={method.enabled}
                            onChange={(e) => {
                              const next = [...profileForm.payment_methods]
                              next[idx] = {
                                ...next[idx],
                                enabled: e.target.checked,
                              }
                              setProfileForm({
                                ...profileForm,
                                payment_methods: next,
                              })
                            }}
                          />
                          <span>启用</span>
                        </label>
                        <input
                          value={method.name}
                          onChange={(e) => {
                            const next = [...profileForm.payment_methods]
                            next[idx] = { ...next[idx], name: e.target.value }
                            setProfileForm({
                              ...profileForm,
                              payment_methods: next,
                            })
                          }}
                          placeholder="渠道名称"
                          className="w-28 px-2 py-1 rounded bg-white border border-[#e6dfd8] text-xs font-medium"
                        />
                        <input
                          value={method.id}
                          onChange={(e) => {
                            const next = [...profileForm.payment_methods]
                            next[idx] = {
                              ...next[idx],
                              id: e.target.value.toLowerCase(),
                            }
                            setProfileForm({
                              ...profileForm,
                              payment_methods: next,
                            })
                          }}
                          placeholder="id (如 alipay)"
                          className="w-24 px-2 py-1 rounded bg-white border border-[#e6dfd8] text-[11px] tabular-mono text-[#6c6a64]"
                        />
                      </div>

                      {method.id !== "alipay" && method.id !== "wechat" && (
                        <button
                          type="button"
                          onClick={() =>
                            setProfileForm({
                              ...profileForm,
                              payment_methods:
                                profileForm.payment_methods.filter(
                                  (_, i) => i !== idx
                                ),
                            })
                          }
                          className="text-xs text-[#6c6a64] hover:text-[#c64545]"
                        >
                          删除
                        </button>
                      )}
                    </div>

                    <div className="space-y-1">
                      <span className="text-[11px] text-[#6c6a64]">
                        收款二维码 URL
                      </span>
                      <div className="flex gap-2 items-center">
                        <input
                          value={method.qr_url}
                          onChange={(e) => {
                            const next = [...profileForm.payment_methods]
                            next[idx] = { ...next[idx], qr_url: e.target.value }
                            setProfileForm({
                              ...profileForm,
                              payment_methods: next,
                            })
                          }}
                          placeholder="上传或粘贴收款码图片地址"
                          className="flex-1 px-2.5 py-1.5 rounded bg-white border border-[#e6dfd8] text-xs tabular-mono"
                        />
                        <label className="px-2.5 py-1.5 rounded bg-[#efe9de] hover:bg-[#e8e0d2] text-xs cursor-pointer shrink-0">
                          上传码
                          <input
                            type="file"
                            accept="image/*"
                            className="hidden"
                            onChange={(e) =>
                              handleUpload(
                                e.target.files?.[0],
                                "payments",
                                (url) => {
                                  setProfileForm((prev) => {
                                    const next = [...prev.payment_methods]
                                    if (next[idx]) {
                                      next[idx] = { ...next[idx], qr_url: url }
                                    }
                                    return { ...prev, payment_methods: next }
                                  })
                                }
                              )
                            }
                          />
                        </label>
                      </div>
                      {method.qr_url && (
                        <div className="pt-1.5">
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img
                            src={method.qr_url}
                            alt={`${method.name}收款码预览`}
                            className="h-20 w-20 object-contain rounded border border-[#e6dfd8] bg-white p-1"
                          />
                        </div>
                      )}
                    </div>

                    <label className="block space-y-1">
                      <span className="text-[11px] text-[#6c6a64]">
                        外部收银台 / 发卡链接（可选）
                      </span>
                      <input
                        value={method.checkout_url}
                        onChange={(e) => {
                          const next = [...profileForm.payment_methods]
                          next[idx] = {
                            ...next[idx],
                            checkout_url: e.target.value,
                          }
                          setProfileForm({
                            ...profileForm,
                            payment_methods: next,
                          })
                        }}
                        placeholder="https://..."
                        className="w-full px-2.5 py-1.5 rounded bg-white border border-[#e6dfd8] text-xs tabular-mono"
                      />
                    </label>

                    <label className="block space-y-1">
                      <span className="text-[11px] text-[#6c6a64]">
                        付款提示说明
                      </span>
                      <input
                        value={method.instructions}
                        onChange={(e) => {
                          const next = [...profileForm.payment_methods]
                          next[idx] = {
                            ...next[idx],
                            instructions: e.target.value,
                          }
                          setProfileForm({
                            ...profileForm,
                            payment_methods: next,
                          })
                        }}
                        className="w-full px-2.5 py-1.5 rounded bg-white border border-[#e6dfd8] text-xs"
                      />
                    </label>
                  </div>
                ))}
              </div>
            </div>

            <div className="pt-2 flex justify-end">
              <button
                disabled={busy}
                onClick={handleSaveProfile}
                className="press-btn px-5 py-2.5 rounded-lg bg-[#cc785c] hover:bg-[#a9583e] text-white text-sm font-medium disabled:opacity-50"
              >
                保存资料与收款配置
              </button>
            </div>
          </div>
        )}
      </section>

      {toast && (
        <div className="fixed bottom-6 right-6 z-50 px-4 py-2.5 rounded-[8px] bg-[#181715] text-[#faf9f5] tabular-mono text-xs shadow-xl border border-[#2e2c28]">
          {toast}
        </div>
      )}
    </div>
  )
}
