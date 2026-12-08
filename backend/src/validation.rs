//! 通用输入与文件上传安全校验模块
//!
//! 实现流程：
//! 1. `validate_slug`：约束产品和文章 URL slug 仅允许小写字母、数字和单连字符，
//!    防止路径穿越或奇怪 URL；
//! 2. `validate_github_repo`：校验 `owner/repo` 格式，供一键同步 GitHub Releases 使用；
//! 3. `validate_upload`：强制白名单扩展名（图片与 `.glb`）及体积上限（图片 ≤ 5MB，
//!    `.glb` ≤ 3MB），避免恶意脚本上传或撑爆 Supabase 免费 1GB 桶。

use crate::error::{AppError, AppResult};

/// 图片最大 5 MB
pub const MAX_IMAGE_BYTES: usize = 5 * 1024 * 1024;
/// 3D .glb 模型最大 3 MB（对齐前端 Draco 压缩规范）
pub const MAX_GLB_BYTES: usize = 3 * 1024 * 1024;

/// 通过校验的上传文件元数据
#[derive(Debug, Clone, PartialEq, Eq)]
pub struct ValidatedUpload {
    pub extension: &'static str,
    pub content_type: &'static str,
    pub folder: &'static str,
}

/// 校验 URL slug 合法性（1~80 字符，仅允许小写字母、数字及非首尾连字符）
pub fn validate_slug(slug: &str) -> AppResult<()> {
    if slug.is_empty() || slug.len() > 80 {
        return Err(AppError::BadRequest(
            "slug 长度必须在 1 到 80 个字符之间".to_string(),
        ));
    }
    let bytes = slug.as_bytes();
    if bytes[0] == b'-' || bytes[bytes.len() - 1] == b'-' {
        return Err(AppError::BadRequest(
            "slug 不能以连字符开头或结尾".to_string(),
        ));
    }
    let mut prev_hyphen = false;
    for &b in bytes {
        let valid = b.is_ascii_lowercase() || b.is_ascii_digit() || b == b'-';
        if !valid {
            return Err(AppError::BadRequest(
                "slug 仅允许小写英文字母、数字和连字符 (-)".to_string(),
            ));
        }
        if b == b'-' && prev_hyphen {
            return Err(AppError::BadRequest("slug 不能包含连续连字符".to_string()));
        }
        prev_hyphen = b == b'-';
    }
    Ok(())
}

/// 校验 GitHub 仓库标识（`owner/repo`）
pub fn validate_github_repo(repo: &str) -> AppResult<(&str, &str)> {
    let trimmed = repo.trim();
    let mut parts = trimmed.split('/');
    let owner = parts.next().unwrap_or("");
    let name = parts.next().unwrap_or("");
    if owner.is_empty() || name.is_empty() || parts.next().is_some() {
        return Err(AppError::BadRequest(
            "github_repo 格式必须为 owner/repo".to_string(),
        ));
    }
    let valid_seg = |s: &str| {
        s.bytes()
            .all(|b| b.is_ascii_alphanumeric() || matches!(b, b'-' | b'_' | b'.'))
            && !s.contains("..")
    };
    if !valid_seg(owner) || !valid_seg(name) {
        return Err(AppError::BadRequest("github_repo 包含非法字符".to_string()));
    }
    Ok((owner, name))
}

/// 校验上传文件名、目标目录与字节大小
pub fn validate_upload(
    filename: &str,
    size_bytes: usize,
    requested_folder: Option<&str>,
) -> AppResult<ValidatedUpload> {
    if filename.contains('/') || filename.contains('\\') || filename.contains("..") {
        return Err(AppError::BadRequest("文件名包含非法路径字符".to_string()));
    }
    if size_bytes == 0 {
        return Err(AppError::BadRequest("不能上传空文件".to_string()));
    }

    let raw_ext = filename
        .rsplit('.')
        .next()
        .filter(|_| filename.contains('.'))
        .map(|s| s.to_ascii_lowercase())
        .unwrap_or_default();

    let (extension, content_type, max_bytes, default_folder) = match raw_ext.as_str() {
        "png" => ("png", "image/png", MAX_IMAGE_BYTES, "posts"),
        "jpg" | "jpeg" => ("jpg", "image/jpeg", MAX_IMAGE_BYTES, "posts"),
        "webp" => ("webp", "image/webp", MAX_IMAGE_BYTES, "posts"),
        "avif" => ("avif", "image/avif", MAX_IMAGE_BYTES, "posts"),
        "gif" => ("gif", "image/gif", MAX_IMAGE_BYTES, "posts"),
        "glb" => ("glb", "model/gltf-binary", MAX_GLB_BYTES, "models"),
        _ => {
            return Err(AppError::BadRequest(
                "仅支持 png/jpg/webp/avif/gif 图片或 glb 3D 模型".to_string(),
            ));
        }
    };

    if size_bytes > max_bytes {
        let mb = max_bytes / (1024 * 1024);
        return Err(AppError::BadRequest(format!(
            "文件体积超限（.{extension} 上限 {mb} MB）"
        )));
    }

    let folder = match requested_folder.map(str::trim) {
        Some("covers") => "covers",
        Some("posts") => "posts",
        Some("models") => "models",
        Some("payments") => "payments",
        None | Some("") => default_folder,
        Some(_) => {
            return Err(AppError::BadRequest(
                "folder 仅允许 covers、posts、models 或 payments".to_string(),
            ));
        }
    };

    Ok(ValidatedUpload {
        extension,
        content_type,
        folder,
    })
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn slug_validation_accepts_clean_and_rejects_invalid() {
        assert!(validate_slug("zephbar").is_ok());
        assert!(validate_slug("rust-axum-2026").is_ok());
        assert!(validate_slug("").is_err());
        assert!(validate_slug("UpperCase").is_err());
        assert!(validate_slug("-leading").is_err());
        assert!(validate_slug("trailing-").is_err());
        assert!(validate_slug("double--hyphen").is_err());
        assert!(validate_slug("../etc/passwd").is_err());
    }

    #[test]
    fn github_repo_validation_works() {
        assert_eq!(
            validate_github_repo("anq/zephbar").unwrap(),
            ("anq", "zephbar")
        );
        assert!(validate_github_repo("only-owner").is_err());
        assert!(validate_github_repo("a/b/c").is_err());
        assert!(validate_github_repo("../evil/repo").is_err());
    }

    #[test]
    fn upload_validation_enforces_image_and_glb_limits() {
        let img = validate_upload("cover.WEBP", 1024 * 500, Some("covers")).expect("应通过");
        assert_eq!(img.extension, "webp");
        assert_eq!(img.content_type, "image/webp");
        assert_eq!(img.folder, "covers");

        let glb = validate_upload("sculpture.glb", MAX_GLB_BYTES, None).expect("3MB 边界应通过");
        assert_eq!(glb.extension, "glb");
        assert_eq!(glb.folder, "models");

        assert!(validate_upload("huge.png", MAX_IMAGE_BYTES + 1, None).is_err());
        assert!(validate_upload("huge.glb", MAX_GLB_BYTES + 1, None).is_err());
        assert!(validate_upload("empty.png", 0, None).is_err());
    }

    #[test]
    fn upload_validation_rejects_disallowed_extensions_and_traversal() {
        assert!(validate_upload("evil.svg", 100, None).is_err());
        assert!(validate_upload("payload.html", 100, None).is_err());
        assert!(validate_upload("../escape.png", 100, None).is_err());
        assert!(validate_upload("ok.png", 100, Some("invalid_dir")).is_err());
    }
}
