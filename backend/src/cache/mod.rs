//! 进程内轻量只读缓存模块
//!
//! 实现流程：
//! 1. 使用 `tokio::sync::RwLock<HashMap<String, CacheEntry>>` 缓存公开只读接口的
//!    序列化 JSON 响应，避免每次前台访问跨洋查 Supabase（降低延迟至 < 5ms）；
//! 2. 每条缓存附带 `expires_at`（默认 TTL 300 秒）做最终一致兜底；
//! 3. 任何后台写接口成功后调用 `invalidate_all()` 立即清空缓存，确保改动实时可见。

use std::{
    collections::HashMap,
    sync::Arc,
    time::{Duration, Instant},
};

use serde_json::Value;
use tokio::sync::RwLock;

/// 默认只读缓存过期时间（300 秒）
pub const DEFAULT_CACHE_TTL: Duration = Duration::from_secs(300);

#[derive(Debug, Clone)]
struct CacheEntry {
    value: Value,
    expires_at: Instant,
}

/// 进程内公开只读缓存
#[derive(Debug, Clone)]
pub struct PublicCache {
    ttl: Duration,
    inner: Arc<RwLock<HashMap<String, CacheEntry>>>,
}

impl PublicCache {
    /// 使用指定 TTL 创建缓存实例
    pub fn new(ttl: Duration) -> Self {
        Self {
            ttl,
            inner: Arc::new(RwLock::new(HashMap::new())),
        }
    }

    /// 按 key 读取未过期缓存
    pub async fn get(&self, key: &str) -> Option<Value> {
        let guard = self.inner.read().await;
        let entry = guard.get(key)?;
        if Instant::now() < entry.expires_at {
            Some(entry.value.clone())
        } else {
            None
        }
    }

    /// 写入缓存条目并设置过期时间
    pub async fn set(&self, key: impl Into<String>, value: Value) {
        let mut guard = self.inner.write().await;
        guard.insert(
            key.into(),
            CacheEntry {
                value,
                expires_at: Instant::now() + self.ttl,
            },
        );
    }

    /// 主动清空全部公开只读缓存（后台写操作成功后调用）
    pub async fn invalidate_all(&self) {
        let mut guard = self.inner.write().await;
        guard.clear();
    }
}

#[cfg(test)]
mod tests {
    use serde_json::json;

    use super::*;

    #[tokio::test]
    async fn cache_hit_before_ttl_and_miss_after_ttl() {
        let cache = PublicCache::new(Duration::from_millis(40));
        cache.set("profile", json!({ "name": "Anq" })).await;

        let hit = cache.get("profile").await;
        assert_eq!(hit, Some(json!({ "name": "Anq" })));

        tokio::time::sleep(Duration::from_millis(60)).await;
        assert_eq!(cache.get("profile").await, None);
    }

    #[tokio::test]
    async fn cache_invalidate_all_clears_entries_immediately() {
        let cache = PublicCache::new(Duration::from_secs(300));
        cache.set("profile", json!({ "name": "Anq" })).await;
        cache.set("products", json!([1, 2, 3])).await;

        cache.invalidate_all().await;
        assert_eq!(cache.get("profile").await, None);
        assert_eq!(cache.get("products").await, None);
    }
}
