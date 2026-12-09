# Android 滚动与手机拓扑修复验收

2026-12-09。基线为 main `cf15b4d`（#28）。小于 768 CSS px 的窗口启用手机布局，手机浏览器与 APK 共用；桌面保留原布局。

## 原因与处理

旧版 `MainActivity` 无条件调用 `LAYER_TYPE_SOFTWARE`，为模拟器显示问题关闭了整个 WebView 的硬件绘制。滚动与动画需要不断重绘，这种设置会增加绘制开销。1.0.1 恢复默认硬件加速，移除离屏预栅格化，并保留可持久化的“兼容显示（较慢）”开关。[Android 官方文档](https://developer.android.com/develop/ui/views/graphics/hardware-accel)说明软件层、硬件层及重绘方式；这里没有测量三星真机的 FPS，也不报告提速倍数。

页面原本有 500–1080px 的图形宽度下限。主要拓扑改为：

- Model Loading：文件 → 加载类 → 两台机器的 16 个 rank 纵向阅读。当前文件直接显示，完整目录与加载类细节可展开。播放控制随屏保留；选中 rank 的结果在卡片附近显示。仍由同一个 lifecycle/placement 模型计算所有权、字节量和写入状态。
- 服务启动：CPU 主进程、IPC、两台机器向下排列；资源矩阵每行对应一张 GPU，保留初始化回报与 HTTP Up 的真实依赖。
- Model Architecture：主干纵向展开，Block 主路和残差旁路完整连接。MoE 保留共享专家、Router、选中专家和合流关系；前缀树按真实 parent 层级绘制。
- Collective Comm：四卡 Ring 完整入屏，双树上下排列，NVLS 保留四卡分支；跨机通路按 GPU/Host/NIC/Fabric 的实际顺序纵向阅读。TCP 与 RDMA 的 Host 拷贝区别仍可切换。
- Engram：token 上下文列表、并排哈希通道、保留时间比例的编号条与完整文字图例。DP Attention 的维度图例分两列。Linear Attention 的运算链纵向排列。
- GPU、PD、EPD、PagedAttention、Scheduler、Structured Output、VLM、DiT 等已接入 SVG 视口的面板默认展示全图，可按需放大和拖动，再点“全图”返回。仅图示缩放，正文和按钮保持正常字号。长代码、公式、数据表和部分稠密张量细节仍允许局部横向滚动。

## 实际渲染验收

开发服务完成交互验证后，再使用两份生产构建单独复查，避免两个 worktree 共用开发依赖缓存影响对照。

| 检查 | 结果与范围 |
| --- | --- |
| 29 个章节默认入口，320 / 390px，中文浅色 | 58 次通过：章节内容存在、页面无横向溢出、无 KaTeX 错误、无控制台错误 |
| 修改前后 1440px 桌面对照 | 58 次加载；采集的 SVG 外框、加载/启动大图、模型主干、线性运算链、Engram token 区宽高与 scrollWidth 一致 |
| 6 个重点章节，390 / 768 / 1440px，中英文 × 浅深色 | 72 次通过页面宽度、公式及实际主题检查；重点为 Loading / Model Architecture / Radix / Engram / DP / Collective |
| System | 当前系统浅色解析为浅色；显式深色另行验证，未切换操作系统配色 |
| 手动交互 | 缩放 → 全图；Ring / 双树 / NVLS；TCP / RDMA / PFC；Dense / MoE Block → 残差解释 → 关闭返回；前缀树选页；Engram 推理/训练；DP 图例与同步边界 |
| 加载与启动 | Q/gate/expert/embedding 跳转、单步；E56 非归属 rank 为 0 MiB 且无本地槽位，rank 1 才接收；rank 选择不被固定工具栏遮住；延迟 rank 3 时 7/8 且 HTTP 未 Up，恢复后 16 ranks 就绪到第 11 步 |

默认入口扫描不是 29 章全部分支的完整验收。机器可读结果见 [手机入口](mobile-evidence/production-mobile-audit.json)、[桌面对照](mobile-evidence/production-desktop-audit.json)、[主题矩阵](mobile-evidence/production-theme-audit.json)。

## 阅读复查

Owner 在实际 390px 页面从 Model Loading 第一屏连续读到源码和页脚：文件树与实现类 → 93 层主干及部署精度 → Safetensors 字节区 → MXFP4 → 四组权重 → 加载类 → 16 张卡 → 参数区域 → 启动回报 → 故障题和源码。随后探索专家分区及 rank 0/1，启动失败/恢复，并重新读启动区至结尾。可从可见内容复述：索引负责定位具名张量，各 rank 自行读取并按 TP/EP 所有权写入本地参数；权重就绪后仍须资源、后端和执行准备，HTTP 要等初始化回报及服务预热。手机重排没有引入“rank 0 广播所有权重”或“先后依次加载每个 rank”的错误含义。

另外实际打开 MoE Block，沿 RMSNorm → MLA → 第一次残差 → FFN → 第二次残差阅读，打开残差解释并返回原层；检查通信 Ring/双树/NVLS 全图、缩放返回与分支连线。独立复查覆盖 Engram、DP、Block、前缀树、Loading 和通信。复查发现并修复过：图标继承 SVG 大宽度、过小的横向时间条文字、Block 主路入口缺线、专家非归属槽位文案、选中卡片被工具栏遮住、VLM 子网格被内容撑宽。最终重点路径通过；截图保留实际结果，不把扫描数量当成阅读理解证明。

## Android 安装与边界

使用与 1.0.0 相同的正式证书构建 1.0.1 / versionCode 2。已经在隔离的 Android 15 ARM64 / WebView 124 模拟器检查签名覆盖安装、断网启动、连续滚动、离线版本菜单和兼容显示切换。默认硬件模式下完整显示正文。该模拟器使用 host GPU 并关闭 Vulkan；SwiftShader 配置出现过合成残影，不能拿其少量帧统计推断三星手机性能。

原生性能修改必须安装新 APK。已下载并启用的旧课程不会因 APK 升级被删除；本地预览时可断网后选“更多 → 使用内置版本”加载本次布局。正式合并并发布网页后，也可正常检查、下载并打开新课程。此分支只准备待审代码与签名预览包，不合并、不创建正式 Release、不移动固定下载入口。

## 本地签名预览构建

- 代码提交：`cf3ff51c9dc3ce24cd5a4a523d7b663aee1fd84f`；内容包：`724b0ecbf295bff5b62c`，176 个文件。
- APK：1.0.1 / 2，20,272,544 bytes；SHA256：`da7e250c00f8cbf72cb4ba24797ea40de09e8c8e7290ed196992eab22c36089e`。
- `android:prepare`、5 项 JVM 测试、`lintRelease`、`assembleRelease` 与实际 APK 签名/包名/版本校验通过；最终包覆盖安装成功。公开元数据见 [preview-release.json](mobile-evidence/preview-release.json)。
- 原生启动、滚动与显示开关截图来自此前内容包 `af610fe2cf43895e4acc` 的同一原生实现预检。最终内容另通过上面的生产渲染复查；最终包安装后 Mac 锁屏，尚未重复其原生界面检查。

![手机加载与 rank 结果](mobile-evidence/after-loading-rank-390.jpg)
![手机通信全图](mobile-evidence/after-ring-390.jpg)
![桌面保持大图](mobile-evidence/desktop-loading-1440.jpg)
