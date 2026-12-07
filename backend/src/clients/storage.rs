//! Supabase Storage 文件上传客户端
//!
//! 实现流程：
//! 1. 仅由管理员上传接口调用，使用后端私有的 `SUPABASE_SERVICE_ROLE_KEY` 通过
//!    Supabase Storage REST API 将文件写入公开只读桶（`anqworks-assets`）；
//! 2. 上传成功后拼装稳定可缓存的公网只读 URL 返回给后台前端直接回填。

use crate::error::{AppError, AppResult};

/// 上传字节内容到 Supabase Storage 并返回公网只读 URL
pub async fn upload_public_object(
    http: &reqwest::Client,
    supabase_url: &str,
    service_role_key: &str,
    bucket: &str,
    object_path: &str,
    content_type: &str,
    bytes: Vec<u8>,
) -> AppResult<String> {
    let upload_url = format!("{supabase_url}/storage/v1/object/{bucket}/{object_path}");

    let resp = http
        .post(&upload_url)
        .bearer_auth(service_role_key)
        .header("apikey", service_role_key)
        .header("Content-Type", content_type)
        .header("x-upsert", "false")
        .body(bytes)
        .send()
        .await
        .map_err(|e| AppError::Upstream(format!("上传至 Supabase Storage 失败: {e}")))?;

    if !resp.status().is_success() {
        let status = resp.status();
        let text = resp.text().await.unwrap_or_default();
        return Err(AppError::Upstream(format!(
            "Supabase Storage 上传失败 ({status}): {text}"
        )));
    }

    Ok(format!(
        "{supabase_url}/storage/v1/object/public/{bucket}/{object_path}"
    ))
}
