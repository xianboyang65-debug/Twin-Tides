# 双汐航标　Twin Tides

一副船舵，两只帆船，十二张海图。顺潮时同向航行，镜潮时橙帆反向。利用岸线、礁石、潮门和定潮浮标，让圆点青帆和菱形橙帆在同一步各自抵达对应灯塔。

![第一图启灯湾的两条预演航线和方向盘](verification/evidence/chrome-chart-1.png)

## 直接玩

下载固定版本的完整 ZIP，先解压，再用浏览器打开根目录的 [Twin-Tides.html](Twin-Tides.html)。也可以只保留这一个文件。GitHub 的源码预览页不会运行游戏。原生 HTML、CSS 和 JavaScript，海图使用 Canvas 2D。无需联网、服务器、插件、账号或音频权限。中文开局，右上角可切换英文。

1. 在新进度上短按 **D → W → D**，也就是右、上、右。第一步两船同向，第二步分开，第三步同时到达 D1 和 D5。应看到 3 航步、最短 3 步和三颗星。
2. 用方向键、WASD 或画面上的方向盘操舵。按住预演，移出按钮再松开可取消。也可在海图上滑动，或点青帆上下左右相邻格。
3. **Z** 撤回，**R** 重航，**H** 查看当前位置的下一步提示，**M** 选图，**?** 打开手册，**Esc** 收起面板。提示不会扣星。
4. 用最短步数完成一图得三星，多一至两步得两星，更多得一星。每图保留最好成绩。完成全部海图最多 36 星。浏览器允许时在本机保存最佳航步与语言。更换文件路径、清理站点数据或禁用本地存储可能改变成绩保留情况，均可从头玩。

## 使用这道开发题

本题是一项专家级浏览器解谜闯关开发任务。**只向答题者分发 [brief/](brief/) 和 [starter/](starter/) 两个目录**，其余部分由验收者留存。若已安装 Node.js，可执行 `node tools/handout.cjs ../Twin-Tides-Task` 导出六个文件。输出目录须尚不存在。

| 目的 | 入口 | 内容 |
| --- | --- | --- |
| 布置任务 | [原始需求](brief/BRIEF.md) 与 [对外接口](starter/README.md) | R1–R12、符号、示例、函数契约及通过条件 |
| 开始开发 | [海图工作台](starter/index.html) | 12 张固定海图、绘图框架与输入接线。移动、求解等留作 TODO，未附解法 |
| 核对成品 | [分文件入口](reference/index.html) 与 [源码](reference/) | 与根目录单文件使用同一套海图、规则、画面和交互 |
| 验收 | [逐项对照](verification/ACCEPTANCE.md)、[可执行检查](verification/README.md)、[Agent 试玩及量表](verification/PLAYTEST.md) | 含预设操作、逐步期望表、正反例、实际输出和已测范围 |
| 追溯 | [设计与开发记录](notes/DEVELOPMENT.md)、[实测反馈](notes/PLAY.md)、[来源和授权](RIGHTS.md) | 改动依据、修复、局限与使用范围 |

## 复现

游戏本身只需支持 Canvas 2D、Pointer Events 与原生对话框的现代浏览器。实际测试系统为 macOS 27.0（26A428），arm64。以本目录为工作目录，离线复核仅需 Node.js 标准库，实测 Node.js 18.20.8 和 24.24.0。浏览器驱动单独准备，详见 [完整复现步骤](verification/README.md)。

```sh
node verification/all.cjs
```

成功时退出码 0，末行为 `COMPLETE · all offline checks passed`。它会分开验证起始工程和成品，枚举规则状态，并与归档的浏览器记录核对。要重新操作真实浏览器，请按复现步骤运行 `node verification/live.cjs all`。完整实测见 [Node 输出](verification/checks.log) 和 [浏览器输出](verification/evidence/live.log)。

| 实测引擎 | 单文件版 | 分文件版 | 每轮结果 |
| --- | --- | --- | --- |
| Chrome 159.0.8154.113 | 中文方向盘 | 英文 WASD | 12 图、36 星、133 个局面对照通过 |
| WebKit 27.2 | 中文方向盘 | 英文方向键 | 12 图、36 星、133 个局面对照通过 |
| Firefox 162.0.1 | 中文方向盘 | 英文 WASD | 12 图、36 星、133 个局面对照通过 |

以上均为独立无头浏览器进程中的离线页面。小屏和触控采用模拟视口与事件，未用实体手机或原生 Safari 验证。请见 [测试范围](notes/PLAY.md)。

## 完整性

```sh
node tools/pack.cjs
shasum -a 256 -c SHA256SUMS
```

打包命令只从 [reference/](reference/) 重建根目录单页，校验清单包括除自身外的版本文件。Windows 可用 Git Bash 或具备相应命令的终端进行比对，注意保留 LF 换行。

**本次参考成品**为 79,744 字节，SHA-256 为 `ff7086ea1e6a0295299f02676a005cea093b7b4cccab401cc3b2b3f8d42dae7b`。[历史单页](notes/baseline/Twin-Tides.html) 仅用于证明修订前后的海图和通路一致。运行和复评均以根目录单页和 `reference/` 为准。
