# 依赖与许可

自有代码与虚构演示样本采用 [MIT](LICENSE)。版权署名为 Copyright (c) 2026 jdndwjsm-cmd。

[运行依赖锁定文件](requirements-stage05a.txt) 声明 Python 3.12 运行库。运行库的许可证以其上游分发为准。

| 许可证 | 运行库 |
| --- | --- |
| MIT | annotated-doc、annotated-types、anyio、fastapi、h11、pydantic、pydantic_core、typing-inspection |
| BSD-3-Clause | click、idna、starlette、uvicorn |
| Apache-2.0 | opentelemetry-api |
| PSF-2.0 | typing_extensions |

前端使用原生 ES Modules 和 CSS，图标为内联 SVG。源码包包含应用代码和运行依赖声明。容器使用上游 `python:3.12-slim` 基础镜像，镜像内组件按各自许可证提供。
