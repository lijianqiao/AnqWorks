# ==============================================================================
# AnqWorks Rust Axum 后端多阶段生产镜像
#
# 目标：
# 1. 构建阶段使用官方 rust:1-slim-bookworm，开启 LTO 与符号剥离减小产物体积；
# 2. 运行阶段使用 gcr.io/distroless/cc-debian12:nonroot（纯 rustls，无 shell / 无 OpenSSL 依赖），
#    安全最小化，最终镜像约 18–25 MB，适配 Google Cloud Run（默认监听 PORT=8080）。
# ==============================================================================

FROM rust:1-slim-bookworm AS builder

WORKDIR /app

# 1. 先拷贝清单与锁文件并构建空壳，充分利用 Docker 依赖层缓存
COPY Cargo.toml Cargo.lock ./
RUN mkdir -p src && echo "fn main() {}" > src/main.rs
RUN cargo build --release --locked && rm -rf src

# 2. 拷贝真实源码与 SQL 迁移文件并执行正式发布构建
COPY migrations ./migrations
COPY src ./src

ENV CARGO_PROFILE_RELEASE_LTO=true \
    CARGO_PROFILE_RELEASE_CODEGEN_UNITS=1 \
    CARGO_PROFILE_RELEASE_STRIP=symbols \
    CARGO_PROFILE_RELEASE_PANIC=abort

RUN touch src/main.rs && cargo build --release --locked

# 3. 极简无 Shell 非 root 运行镜像
FROM gcr.io/distroless/cc-debian12:nonroot

WORKDIR /app

COPY --from=builder /app/target/release/anqworks-backend /app/anqworks-backend

ENV RUST_ENV=production \
    PORT=8080 \
    RUST_LOG=anqworks_backend=info,tower_http=info

EXPOSE 8080

ENTRYPOINT ["/app/anqworks-backend"]
