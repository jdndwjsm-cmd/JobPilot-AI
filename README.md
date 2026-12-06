# JobPilot AI

JobPilot AI 是一个求职工作台。导入岗位说明后，可以查看匹配判断和原文依据、决定哪些岗位值得联系、用已核验经历起草沟通文案，并跟踪后续进度。

**v1.0.3** · [在线体验](https://www.modelscope.cn/studios/Liming1216/JobPilot-AI)（免费纯模拟，无需模型 Key） · [个人作品集](https://www.modelscope.cn/studios/Liming1216/JobPilot-AI-Portfolio)，也可按下文在本机运行。请只使用示例或非敏感资料，避免输入私人简历和联系方式。

## 3 分钟体验

1. 从首页进入五幕教程，载入虚构画像，导入示例岗位并核对查重结果。
2. 运行模拟分析，点击一条证据回看岗位原文。把岗位标记为待沟通，选一条已核验经历生成沟通草稿。
3. 打开「制造业工程师求职」或「转型 AI 应用岗位」案例。对比岗位职责与证据，试试排除和恢复，再刷新页面核对进度。

## 工作方式

应用用结构化规则处理岗位信息和匹配判断，并把结论关联到岗位原文及已核验的经历。模拟模式用于体验导入、分析、证据和草稿工作流。源码另含真实 AI 适配，供用户在自己的本机环境自备密钥、显式配置。

作者主导产品需求、判断规则、架构取舍、AI 协作与验收。

## 本机启动

需要 Python 3.12 和 PowerShell 7。在干净目录解压后执行：

```powershell
py -3.12 -m venv .venv312
& ./.venv312/Scripts/python.exe -m pip install -r requirements-stage05a.txt
pwsh -NoProfile -File tests/browser/batch1b-launch.ps1 -Port 25381
```

打开 [本机工作台](http://127.0.0.1:25381/)。服务监听环回地址，在 `runtime/` 创建独立模拟数据库。`/health` 应显示 `mode=local-mock`、`model_transport=null`、`worker_ready=true`。

## 技术与部署

Python 3.12、FastAPI、SQLite、原生 ES Modules 和 CSS。公开纯模拟容器使用 [专用部署配置](deploy/modelscope-public-mock/README.md)。根目录旧 Dockerfile 对应持久化部署模式。

源码采用 [MIT](LICENSE)。运行依赖及其许可见 [依赖说明](DEPENDENCIES.md)。
