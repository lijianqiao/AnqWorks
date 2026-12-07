//! 外部 HTTP 客户端统一封装入口
//!
//! 实现流程：
//! 1. 全服务仅初始化并复用单一 `reqwest::Client`（共享底层 TLS 与连接池，避免业务代码到处 `new`）；
//! 2. 统一配置合规 `User-Agent: AnqWorks-API`（GitHub API 强制要求）与请求超时时间。

pub mod github;
pub mod storage;

use std::time::Duration;

/// 创建全服务复用的外部 HTTP 客户端
pub fn build_http_client() -> Result<reqwest::Client, String> {
    reqwest::Client::builder()
        .user_agent("AnqWorks-API/0.1")
        .timeout(Duration::from_secs(15))
        .build()
        .map_err(|e| format!("初始化 HTTP 客户端失败: {e}"))
}
