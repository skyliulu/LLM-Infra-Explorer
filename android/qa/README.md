# 显示偏好的原生界面补测

对**已经安装的签名预览 APK**执行 Compatibility → 冷启动 → Smooth → 冷启动，检查原生版本窗口的显示模式与内容身份，并保存设备原始 PNG、进程切换记录和 JSON 结果。测试结束后保留 Smooth。这里只覆盖显示模式；不测量帧率，也不替代课程页面的阅读验收。

此探针是独立的 Android 平台 instrumentation APK，目标是探针自身，通过 [UiAutomation](https://developer.android.com/reference/android/app/UiAutomation) 操作发布包的可见菜单。它使用标准 debug 证书，不重新构建、注入或签名发布包，也不访问发布包的私有文件；应用偏好通过实际菜单切换。`android/qa/` 不属于生产应用的 Gradle source set。

## 运行条件

- Python 3.9+、JDK 17、Android SDK Platform 35、Build Tools 35.0.0、Platform Tools。
- 启动专用 Android 15 模拟器，明确指定 `emulator-*` serial；脚本拒绝实体设备。保持飞行模式已开启，原生界面语言为英文。
- 预先安装 `docs/android/mobile-evidence/preview-release.json` 对应的单 APK。脚本先拉取已安装 APK 并校验 SHA256，身份不符就停止。本次探针的原生文本断言对应 App 1.0.1、内容 ID `724b0ecbf295bff5b62c`。
- 已有标准 Android debug keystore（alias `androiddebugkey`，默认测试密码 `android`）。不要传入正式签名文件。
- `--output` 必须是新的目录。脚本安装或覆盖的包只有 `io.llminfra.explorer.qa.rendering`。

```bash
python3 android/qa/run-rendering-probe.py \
  --serial emulator-5556 \
  --sdk "$ANDROID_HOME" \
  --jdk "$JAVA_HOME" \
  --debug-keystore "$HOME/.android/debug.keystore" \
  --output /tmp/llm-rendering-preferences-new-run
```

测试通过时，模式观察序列是 `Compatibility, Compatibility, Smooth, Smooth`。每次冷启动先确认旧进程退出，再记录新 PID 和 `am start -W` 输出；本次验收实际输出均为 `LaunchState: COLD`。截图先等待原生窗口稳定，再保留 1.5 秒呈现时间；无障碍文本出现本身不代表截图已经呈现新窗口。仍须人工打开截图检查，尤其是关闭弹窗后的 WebView 首页。

输出含 `result.json`、`instrumentation.txt` 和 7 张 PNG。已验收的一次运行保存在 [rendering-preferences](../../docs/android/mobile-evidence/rendering-preferences/)，操作与边界见 [mobile-qa.md](../../docs/android/mobile-qa.md)。这只是复测工具，不会创建 Release 或触发正式发布。
