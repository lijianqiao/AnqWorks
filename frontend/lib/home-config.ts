/**
 * 首页展示策展配置工具（作品 / Live Inspection / 长文 / 随笔）
 *
 * 规则说明：
 * 1. 当 `featuredIds` 为空数组（默认自动模式）时，按接口既有排序直接截取前 `limit` 条；
 * 2. 当 `featuredIds` 非空（手动精选与排序模式）时，严格按 `featuredIds` 的先后顺序提取仍处于公开状态的条目，
 *    自动忽略已删除或转草稿的旧 ID，并按 `limit` 上限截断；
 * 3. 本模块为纯函数，供前台首页与后台策展编辑页共用。
 */
import type { HomeDisplayConfig } from "./types"

export const DEFAULT_HOME_CONFIG: HomeDisplayConfig = {
  products_limit: 5,
  featured_product_ids: [],
  articles_limit: 5,
  featured_article_ids: [],
  notes_limit: 4,
  featured_note_ids: [],
}

function clampLimit(value: unknown, fallback: number): number {
  if (typeof value !== "number" || !Number.isFinite(value)) return fallback
  return Math.max(0, Math.min(50, Math.trunc(value)))
}

function normalizeIdList(value: unknown): string[] {
  if (!Array.isArray(value)) return []
  const seen = new Set<string>()
  const out: string[] = []
  for (const item of value) {
    if (typeof item === "string" && item.trim() && !seen.has(item)) {
      seen.add(item)
      out.push(item)
    }
  }
  return out
}

export function normalizeHomeConfig(
  cfg: HomeDisplayConfig | undefined | null
): HomeDisplayConfig {
  if (!cfg) {
    return {
      ...DEFAULT_HOME_CONFIG,
      featured_product_ids: [],
      featured_article_ids: [],
      featured_note_ids: [],
    }
  }
  return {
    products_limit: clampLimit(
      cfg.products_limit,
      DEFAULT_HOME_CONFIG.products_limit
    ),
    featured_product_ids: normalizeIdList(cfg.featured_product_ids),
    articles_limit: clampLimit(
      cfg.articles_limit,
      DEFAULT_HOME_CONFIG.articles_limit
    ),
    featured_article_ids: normalizeIdList(cfg.featured_article_ids),
    notes_limit: clampLimit(cfg.notes_limit, DEFAULT_HOME_CONFIG.notes_limit),
    featured_note_ids: normalizeIdList(cfg.featured_note_ids),
  }
}

export function selectHomeItems<T extends { id: string }>(
  allItems: T[],
  featuredIds: string[],
  limit: number
): T[] {
  const safeLimit = Math.max(0, Math.trunc(limit))
  if (safeLimit === 0 || allItems.length === 0) return []

  if (!featuredIds || featuredIds.length === 0) {
    return allItems.slice(0, safeLimit)
  }

  const byId = new Map<string, T>()
  for (const item of allItems) {
    byId.set(item.id, item)
  }

  const picked: T[] = []
  const seen = new Set<string>()
  for (const id of featuredIds) {
    if (seen.has(id)) continue
    const found = byId.get(id)
    if (found) {
      seen.add(id)
      picked.push(found)
      if (picked.length >= safeLimit) break
    }
  }

  // 若精选 ID 全部已失效/下架，平滑回退到自动前 N 项，避免首页空白
  if (picked.length === 0) {
    return allItems.slice(0, safeLimit)
  }

  return picked
}
