//! 后台文件上传处理器 (`POST /api/v1/admin/upload`)
//!
//! 实现流程：
//! 1. 仅允许已登录的管理员调用，接收 `multipart/form-data`（字段 `file` 与可选 `folder`）；
//! 2. 调用 `validation::validate_upload` 校验白名单扩展名（图片 ≤ 5MB、`.glb` ≤ 3MB）；
//! 3. 生成 `{folder}/{yyyy}/{mm}/{uuid}.{ext}` 唯一对象路径，经 Supabase Storage 上传后返回公网 URL。

use axum::{
    Json,
    extract::{Multipart, State},
};
use chrono::Utc;
use uuid::Uuid;

use crate::{
    auth::guard::AdminUser,
    clients::storage,
    error::{AppError, AppResult},
    models::UploadResult,
    state::AppState,
    validation::validate_upload,
};

pub async fn upload_asset(
    _admin: AdminUser,
    State(state): State<AppState>,
    mut multipart: Multipart,
) -> AppResult<Json<UploadResult>> {
    let mut folder_opt: Option<String> = None;
    let mut file_name_opt: Option<String> = None;
    let mut file_bytes_opt: Option<Vec<u8>> = None;

    while let Some(field) = multipart
        .next_field()
        .await
        .map_err(|e| AppError::BadRequest(format!("解析上传表单失败: {e}")))?
    {
        match field.name() {
            Some("folder") => {
                let text = field
                    .text()
                    .await
                    .map_err(|e| AppError::BadRequest(format!("读取 folder 字段失败: {e}")))?;
                folder_opt = Some(text);
            }
            Some("file") => {
                let name = field.file_name().unwrap_or("upload.bin").to_string();
                let data = field
                    .bytes()
                    .await
                    .map_err(|e| AppError::BadRequest(format!("读取文件内容失败: {e}")))?;
                file_name_opt = Some(name);
                file_bytes_opt = Some(data.to_vec());
            }
            _ => {}
        }
    }

    let filename =
        file_name_opt.ok_or_else(|| AppError::BadRequest("缺少 file 字段".to_string()))?;
    let bytes = file_bytes_opt.ok_or_else(|| AppError::BadRequest("缺少文件内容".to_string()))?;
    let size_bytes = bytes.len();

    let validated = validate_upload(&filename, size_bytes, folder_opt.as_deref())?;

    let now = Utc::now();
    let object_path = format!(
        "{}/{}/{}/{}.{}",
        validated.folder,
        now.format("%Y"),
        now.format("%m"),
        Uuid::new_v4().simple(),
        validated.extension
    );

    let public_url = storage::upload_public_object(
        &state.http,
        &state.config.supabase_url,
        &state.config.supabase_service_role_key,
        &state.config.supabase_storage_bucket,
        &object_path,
        validated.content_type,
        bytes,
    )
    .await?;

    Ok(Json(UploadResult {
        url: public_url,
        path: object_path,
        content_type: validated.content_type.to_string(),
        size_bytes,
    }))
}
