# JobPilot AI V2.0 (Public Static Edition)

> **V2.0 纯静态重构升级说明**：本项目已由 V1.x 容器化演示原型全面重构升级为 **V2.0 纯静态免登录架构**（零后端容器、零外部框架依赖、100% 合成数据与浏览器本地沙盒；原 V1.0.4 历史版本已归档至 Git 标签 [`v1.0.0-archive`](../../releases/tag/v1.0.0-archive)）。

**JobPilot AI** 是一个以「人机协同、证据可溯源、关键动作人工确认」为原则的 AI 求职辅助工作台公开体验仓库。本仓库包含完整的纯静态前端界面、浏览器本地沙盒适配器、零依赖 OpenXML 导出器以及确定性静态多页构建脚本。

## 在线体验与作品集

- **新版正式公网在线体验（V2.0 免登录纯静态沙盒）**：https://www.modelscope.cn/studios/Liming1216/JobPilot-V2
- **项目作品集与演进展示**：https://www.modelscope.cn/studios/Liming1216/JobPilot-AI-Portfolio

## 核心模块与架构概览

1. **交互工作台与多端引导层（`public_v2/layer/`）**
   - `v66_app.js` / `v66_base.css` / `v66_shell.fragment.html`：工作台、双平台岗位探索、证据链岗位评估、收藏去重管理、历史岗位库与沟通助手（仅起草不自动发送）。
   - `v66_desktop.css` / `v66_mobile.css` / `v66_tour.js` / `v66_mobile_copy.js`：桌面端无闪烁原地路由引导与手机端 3 阶段交互引导（`390×844` 适配）。
   - `v66_bridge.js` / `v66_init.js` / `public_config.js`：静态多页路由持久化与跨站点参数化跳转配置。
2. **浏览器本地沙盒适配器（`public_v2/adapter/`）**
   - `public_fixtures.js`：100% 合成演示岗位、JD 原文与历史快照数据。
   - `public_sandbox_adapter.js`：本地内存状态机与契约模拟（含 Agent 计划哈希校验、幂等请求守卫与 409 冲突拦截、历史岗位检索与可编辑草稿）。
   - `public_control_session.js`：Fail-Closed 网络拦截守卫，确保体验版不会向任何外部招聘平台、商业模型 API 或本地私有服务发起网络请求。
   - `public_docx.js`：零第三方依赖的浏览器端 `.docx`（OpenXML / Store ZIP）生成器。
3. **确定性纯静态构建与验证（`public_v2/scripts/` & `tests/`）**
   - `public_v2/scripts/build_public_v2.py`：生成 `dist/`（12 个静态路由页 + `assets/` + `BUILD_MANIFEST.json`）并执行静态零泄露审计。
   - `tests/`：离线回归与状态机契约测试套件。

## 本地静态预览与校验

### 构建与启动本地静态预览
```bash
python public_v2/scripts/build_public_v2.py
python -m http.server 8000 --directory dist
```
然后在浏览器访问 `http://127.0.0.1:8000/`。

### 运行离线自检
```bash
node --check public_v2/layer/v66_tour.js
node tests/verify_fix1_complete.cjs public_v2/adapter
node tests/public_v2_fix_impl_01_verify.cjs
```

## 匿名模拟与合规声明

- 本公开仓库与在线体验环境仅包含 **100% 合成示例数据**，不包含任何真实个人简历、私有求职记录、账号凭据或第三方平台采集规则/自动化扩展。
- 所有沟通招呼语仅生成本地可编辑草稿或 `.docx` 导出文档，**不自动发送任何消息或自动投递简历**；所有选岗确认与知识库标注均须由使用人手动确认。
- 本项目采用 [MIT License](./LICENSE) 开源。
