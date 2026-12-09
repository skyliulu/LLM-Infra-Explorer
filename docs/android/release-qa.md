# Android Release 发布验收

2026-12-09，基于 Android 修复 PR #26 扩展正式发布配置。

## 已验证

- `npm run check:android-release`：正式版本与标签一致；拒绝无效版本、非正式版本、换行和命令文本；拒绝不递增的 versionCode、变更证书、覆盖已发布版本及复用其他提交的草稿。
- `npm run android:prepare`、离线内容 173 个文件哈希检查通过。
- 使用本机专用正式密钥执行 `testDebugUnitTest lintRelease assembleRelease` 通过，JVM 5/5。
- `bundle` 实际调用 Android `apksigner` 和 `aapt`，核对签名、包名、版本及非 debuggable 构建，成功生成固定名称 APK、SHA256SUMS 和公开版本元数据。
- 正式公共证书 SHA256：`27032a995db415dd7742ca9678b4c19823278e7524466fbf09eadad5ef115db2`。私钥与密码未进入 Git；本机文件使用仅当前用户可读权限。
- 缺少签名环境变量时，`assembleRelease` 明确失败；提供错误的预期证书时，`bundle` 明确失败。
- 官方 actionlint 1.7.12 检查 Android CI 和正式发布 workflow 通过。
- PR CI 使用一次性 QA 密钥验证 Release 打包，不读取正式密钥。正式 publish 命令另行强制核对仓库固定公共证书，因此 QA 签名不会被发布成正式 APK。

## 发布契约

`android-v*` 标签或 main 上的手动运行 → 验证标签与 main 祖先关系 → 构建课程 → 恢复仓库 Secrets 中的正式密钥 → 测试与签名构建 → 校验证书和 APK 信息 → 比较上一正式版版本号及证书 → 上传到草稿 → 发布并设置 Latest。

首次正式 Release 发布后，固定入口为：

[下载最新 APK](https://github.com/skyliulu/LLM-Infra-Explorer/releases/latest/download/LLM-Infra-Explorer.apk)

只有正式发布 job 有仓库写权限。已发布版本不覆盖；失败草稿可在同一提交上重试，失败发布不会替换原 Latest。签名配置见 [android/README.md](../../android/README.md)。

## 边界

本轮未推送发布标签、未创建正式 Release，也未合并 PR。真实 Secrets 写入与云端正式发布仍取决于仓库账号授权及 PR 合并后的发版操作。当前 GitHub 连接器不支持 Secrets 管理；本机 GitHub CLI 初始没有登录。上述限制不影响本地正式签名构建和 PR 中的临时签名检查。
