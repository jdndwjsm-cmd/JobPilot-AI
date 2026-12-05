# 魔搭纯模拟容器

在仓库根目录指定本目录的 Dockerfile，构建上下文使用仓库根目录。魔搭专用部署树保留 Dockerfile 的 COPY 相对路径，在根目录放置此 Dockerfile 与精确白名单 .dockerignore。

容器对外端口为 7860。使用免费 CPU，OAuth 关闭。设置 `JOBPILOT_PUBLIC_HOST` 为平台分配的确切域名。需要嵌入魔搭页面时，设置 `JOBPILOT_PUBLIC_FRAME_ANCESTOR=https://www.modelscope.cn`。部署固定使用 `public-mock`、`local-mock` 与 `modelscope-fc`。公网纯模拟环境无需模型 Key。

容器以非 root 用户运行，经固定反代访问环回后端，使用临时数据库和独立会话。实例重启会清空体验状态。请只使用示例或非敏感资料。
