//! 通用输入与文件上传安全校验模块
//!
//! 实现流程：
//! 1. `validate_slug`：约束产品和文章 URL slug 仅允许小写字母、数字和单连字符，
//!    防止路径穿越或奇怪 URL；
//! 2. `validate_github_repo`：校验 `owner/repo` 格式，供一键同步 GitHub Releases 使用；
//! 3. `validate_upload`：强制白名单扩展名（图片、演示视频与 `.glb`）及体积上限（图片 ≤ 5MB，
//!    `.glb` ≤ 3MB，演示视频 `.mp4`/`.webm` ≤ 15MB），避免恶意脚本上传或撑爆 Supabase 免费 1GB 桶。

use crate::error::{AppError, AppResult};

/// 图片最大 5 MB
pub const MAX_IMAGE_BYTES: usize = 5 * 1024 * 1024;
/// 3D .glb 模型最大 3 MB（对齐前端 Draco 压缩规范）
pub const MAX_GLB_BYTES: usize = 3 * 1024 * 1024;
/// 产品演示短视频（.mp4 / .webm）最大 15 MB
pub const MAX_VIDEO_BYTES: usize = 15 * 1024 * 1024;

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

/// 系统保留子域名列表（开启独立产品官网时禁止占用）
const RESERVED_SUBDOMAINS: &[&str] = &[
    "www",
    "api",
    "admin",
    "mail",
    "static",
    "cdn",
    "app",
    "sites",
    "anqworks",
    "localhost",
    "docs",
    "blog",
    "status",
];

/// 校验独立产品官网使用的子域名标签合法性（遵循 DNS 单标签 ≤ 63 字符且避开系统保留字）
pub fn validate_site_subdomain_slug(slug: &str) -> AppResult<()> {
    validate_slug(slug)?;
    if slug.len() > 63 {
        return Err(AppError::BadRequest(
            "开启独立官网时产品 slug 长度不能超过 63 个字符".to_string(),
        ));
    }
    if RESERVED_SUBDOMAINS.contains(&slug) {
        return Err(AppError::BadRequest(format!(
            "子域名 `{slug}` 为系统保留名称，不能用作独立产品官网"
        )));
    }
    Ok(())
}

/// 校验可选的十六进制主题强调色（留空使用默认色，否则必须为 `#RRGGBB`）
pub fn validate_hex_color(color: &str) -> AppResult<()> {
    let trimmed = color.trim();
    if trimmed.is_empty() {
        return Ok(());
    }
    let bytes = trimmed.as_bytes();
    if bytes.len() == 7 && bytes[0] == b'#' && bytes[1..].iter().all(|b| b.is_ascii_hexdigit()) {
        return Ok(());
    }
    Err(AppError::BadRequest(
        "主题强调色必须为标准 6 位十六进制颜色，例如 #cc785c".to_string(),
    ))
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
        "mp4" => ("mp4", "video/mp4", MAX_VIDEO_BYTES, "sites"),
        "webm" => ("webm", "video/webm", MAX_VIDEO_BYTES, "sites"),
        _ => {
            return Err(AppError::BadRequest(
                "仅支持 png/jpg/webp/avif/gif 图片、mp4/webm 演示视频或 glb 3D 模型".to_string(),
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
        Some("sites") => "sites",
        None | Some("") => default_folder,
        Some(_) => {
            return Err(AppError::BadRequest(
                "folder 仅允许 covers、posts、models、payments 或 sites".to_string(),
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

        let mp4 = validate_upload("demo.MP4", MAX_VIDEO_BYTES, Some("sites"))
            .expect("15MB 视频边界应通过");
        assert_eq!(mp4.extension, "mp4");
        assert_eq!(mp4.content_type, "video/mp4");
        assert_eq!(mp4.folder, "sites");

        let webm = validate_upload("preview.webm", 1024 * 1024, None).expect("webm 应通过");
        assert_eq!(webm.content_type, "video/webm");
        assert_eq!(webm.folder, "sites");

        assert!(validate_upload("huge.png", MAX_IMAGE_BYTES + 1, None).is_err());
        assert!(validate_upload("huge.glb", MAX_GLB_BYTES + 1, None).is_err());
        assert!(validate_upload("huge.mp4", MAX_VIDEO_BYTES + 1, Some("sites")).is_err());
        assert!(validate_upload("empty.png", 0, None).is_err());
    }

    #[test]
    fn site_subdomain_and_hex_color_validation_works() {
        assert!(validate_site_subdomain_slug("litedisk").is_ok());
        assert!(validate_site_subdomain_slug("zeph-bar").is_ok());
        assert!(validate_site_subdomain_slug("www").is_err());
        assert!(validate_site_subdomain_slug("admin").is_err());
        assert!(validate_site_subdomain_slug("api").is_err());
        assert!(validate_site_subdomain_slug(&"a".repeat(64)).is_err());

        assert!(validate_hex_color("").is_ok());
        assert!(validate_hex_color("#cc785c").is_ok());
        assert!(validate_hex_color("#1A2B3C").is_ok());
        assert!(validate_hex_color("#fff").is_err());
        assert!(validate_hex_color("red;background:url(x)").is_err());
    }

    #[test]
    fn upload_validation_rejects_disallowed_extensions_and_traversal() {
        assert!(validate_upload("evil.svg", 100, None).is_err());
        assert!(validate_upload("payload.html", 100, None).is_err());
        assert!(validate_upload("../escape.png", 100, None).is_err());
        assert!(validate_upload("ok.png", 100, Some("invalid_dir")).is_err());
    }
}
