# 验收方法

## 使用入口

| 用途 | 从题包根目录执行 | 检查对象 |
| --- | --- | --- |
| 一次复核整份参考成品 | `node verification/all.cjs` | 完整规则、必要机制、绘图、操作绑定、离线版本和存储降级 |
| 检查题包结构 | `node verification/package.cjs` | 独立起始材料、两份海图一致性、正反例、单页重建和历史版本 |
| 仅验收另一实现的规则 | `node verification/run.cjs path/to/candidate` | 指定目录中的 `core.js` 和 `charts.js`，接口见起始工程说明 |
| 检查真实浏览器 | 打开 [试玩脚本](PLAYTEST.md) 并启动 `Twin-Tides.html` | 触控、键盘、视口、视觉反馈、通关流程 |

脚本正常结束返回 0，断言失败返回非零。只对可信本地代码运行这些 Node.js 检查。起始工程原样执行第二条命令时会报告 `TODO · sail`，用以示范尚未补齐的规则不能通过。

## 对照模型如何工作

`oracle.cjs` 独立实现一份规则。它使用两组行列坐标和一个布尔潮向，在原始字符图上判断能否通行。游戏本身使用两个一维格号、数字潮向和预处理后的地形。对照模型不导入游戏引擎。

1. 从每张海图的起始局面做广度优先搜索，对每个可达局面尝试四条舵令。两船位置与潮向共同确定一个状态。对照模型和成品就每一步的结果位置、下个潮向、取消原因、定潮事件、终局判断逐项比较。
2. 记录每个状态的最短距离和到达方式数。目标位置配对相同、潮向不同的两个终局均计入候选。只累加最短距离上的通路，不把原地无效指令计成答案。
3. 从所有胜利状态沿反向边做可达性检查。若一个可达状态不能沿合法舵令返回任何胜利状态，计为无出口。此项不允许依靠撤回、提示或重航来消除死路。
4. 逐条回放冻结的 `routes.json`，每一步检查预演不改状态，提交后再逐步撤回到起点。游戏给出的任一最短答案均可接受，无需按固定字母顺序破同分。
5. 改用固定种子生成 18 张不同布局，重新对比整张状态图。在官方图之外检测固定路线表、只比较坐标不比较潮向、只判第一艘船等不完整实现。

## 每一个偏航位置都能获得准确提示吗

`hints.cjs` 从所有可达终点沿反向边同时做一次广度优先搜索，得到每个位置到最近终点的距离。再逐一调用游戏自身的正向求解器，比较路线长度，并按独立规则走完它给出的每一条路。

本次共检查 12,054 个位置与潮向组合，包括 24 个已完成的局面。求解器返回的路线合计回放 118,363 步，最远的偏航位置需要 35 步才能回到目标。所有路线均合法、通关，且长度与反向距离一致。只在起点按答案表提示的实现无法满足这项要求。

## 关卡是否真正用到机制

`mechanics.cjs` 对同一张图分别禁止单船移动、进入顺潮门、进入镜潮门或驶入浮标，再独立寻找最短路。结果中的 `none` 表示删去该类动作后不可通关。数字比原最短航步大，表示即便可以绕路，也没有最短解能避开该类动作。

| 关卡 | 被验证的必要动作 | 对应结论 |
| --- | --- | --- |
| 2 至 4 | 单船受阻，另一船移动 | 若两船每步都必须移动，上述海图均无解。 |
| 5 | 进入顺潮门 | 避开顺潮门会从 7 步延长到 11 步。 |
| 6 | 两类潮门 | 分别避开其中任一种都会从 9 步延长到 11 步。 |
| 7 | 进入浮标 | 避开浮标会从 7 步延长到 9 步。 |
| 8 | 顺潮门和浮标 | 禁掉两者中的任意一种均无解。 |
| 9 至 12 | 两类潮门和浮标 | 三类动作在所有最短路中都不可少。末图删去任一类动作即无解。 |

## 结果范围

- `run.cjs` 共 23 组。正式图中有 12,054 个可达状态和 48,216 个状态与指令组合。额外生成图有 31,032 个组合。48,216 中含合法、受阻、碰撞和已通关后的方向输入，不能把该数字理解为 48,216 次通关。
- `art.cjs` 检查单文件是否来自当前源码、基础资源是否本地化、绘图参数是否为有限值、画笔状态是否配对、点击坐标是否能回到相应格子。它没有启动浏览器，也不判定视觉美观。
- `controls.cjs` 使用内存中的元素和事件替身接入正式控制器。133 个逐步检查点覆盖 12 个起点和 121 次合法移动。验证模拟输入在逻辑上只提交一次、撤回与通航记录、面板阻断以及无法写入存储时的行为。真实设备的事件分发和 CSS 布局另行试玩。
- `steps.tsv` 是从对照模型和冻结路线生成的制表符分隔文本。用 `node tools/trajectories.cjs` 可重新生成。自动验收会校核每一行。变体布局和冻结路线均无外部数据依赖。

详见 [本次实际输出](checks.log)。可单独运行 `node verification/hints.cjs`、`node verification/mechanics.cjs`、`node verification/art.cjs` 或 `node verification/controls.cjs` 复核各项。

## 真实浏览器记录

实测布局和额外操作见 [试玩记录](../notes/PLAY.md)。运行 `node verification/browser-proof.cjs` 会核对三个引擎的归档与单文件 SHA-256，再把每次开局与每一步观测同独立状态表逐项对照。改变游戏后需重新实测，不能把旧记录当成新版本的证据。

### 环境与命令

实测主机为 macOS 27.0（26A428）arm64。脚本和游戏互不依赖。纯 Node.js 套件实测 24.24.0 与 18.20.8，安装浏览器驱动和启动实测用 24.24.0。默认离线测试不需要 npm、Playwright 或任何网络访问。

从仓库根目录执行。前四项可单独运行，最后一项是特意对未完成框架做的反向检查，正确表现为报告 `TODO · sail` 并退出 1。

```sh
node tools/pack.cjs
node verification/package.cjs
node verification/run.cjs reference
node verification/all.cjs
node verification/run.cjs starter
```

[逐条命令与退出码](evidence/commands.log) 保存实际进程输出。每个 `$` 行标示调用，`[exit N]` 标示记录器读回的进程退出码。[Node 24 原始输出](checks.log) 和 [Node 18 原始输出](evidence/node18.log) 单独保留。旧版本 Node 的路径是此次测试的临时工具路径，本地用相应版本的 `node` 替代即可。

### 可选的真实浏览器复跑

采用官方 `playwright-core` 1.66.1、Chrome 稳定版 159.0.8154.113、测试版 WebKit 27.2 与 Firefox 162.0.1。WebKit 驱动构建号为 2413，Firefox 为 1589。本次使用本机 Chrome 通道、已备好的驱动包和单独解压的官方浏览器。驱动未提交。以下为另一台 macOS 机器上的**准备方式**，安装阶段需要网络。机器已有 Chrome 时，不需要另装 Chromium。

```sh
npm install --prefix ../browser-tools --no-save --ignore-scripts --no-audit --no-fund playwright-core@1.66.1
export NODE_PATH="$PWD/../browser-tools/node_modules"
export PLAYWRIGHT_BROWSERS_PATH="$PWD/../browser-tools"
node ../browser-tools/node_modules/playwright-core/cli.js install webkit firefox
node verification/live.cjs all
```

可以将 `all` 换成 `chrome`、`webkit` 或 `firefox`。本机只有 Chrome 时只准备 Node、Chrome 及驱动包即可，用 `node verification/live.cjs chrome`。要留存新 JSON 和截图，加 `--record ../fresh-observations`。目标须为仓库外尚未创建的目录，父目录须存在。脚本禁止覆盖仓库。测试结束时不得以新输出覆盖本版本的原始记录。

本次**实际记录命令**从仓库的上一级目录开始。`drivers` 放置独立测试工具，游戏未加载该目录。下列启动参数与本次运行一致。两条浏览器命令的进程退出码均为 0。

```sh
export NODE_PATH="$PWD/drivers/node_modules" PLAYWRIGHT_BROWSERS_PATH="$PWD/drivers"
cd Twin-Tides
node verification/live.cjs all --record ../browser-ink
node verification/baseline.cjs
```

- [live.log](evidence/live.log) 和 [baseline.log](evidence/baseline.log) 保留上述两个测试进程的完整合并输出。前者覆盖目前两个入口，后者用 Chrome 对修订前单页核对全程，并在三个入口复测 DWD。两项成绩分别计算。
- [driver.cjs](driver.cjs) 以全新上下文打开本地文件，检查浏览器报告离线、Canvas 2D 可用，并累积本地文件与内嵌数据以外的请求和未捕获页面错误。Firefox 使用一次性配置目录，macOS 有时会保留受系统管理的空目录。记录中的 NOTE 说明此清理边界。
- [interactions.cjs](interactions.cjs) 验证起始工程和 T1–T11。仅两项 R10 故障测试在页面启动前分别模拟存储被拒和格式损坏。触控测试监听浏览器实际分发的指针事件。测试没有注入解法、解锁关卡或设置成绩。
- [traverse.cjs](traverse.cjs) 用界面输入操作 T12。每一步核对航步、坐标、潮向、标题、撤回、重航、提示和到港控件，并从两个应有船只的格子读取画布。白帆与对应彩帆像素各至少 3 个才通过。此项只检查标记是否出现，美术可辨性另按量表核对。
- [responsive.cjs](responsive.cjs) 在 39 个尺寸各检查中文及英文开局，检查控件边界、中心点击命中、关卡信息和横向溢出。四种规定尺寸另在 T11 打开手册与海图面板。
- [Chrome](evidence/chrome.json)、[WebKit](evidence/webkit.json)、[Firefox](evidence/firefox.json) 的 `runs` 各含两轮实测。`commands` 按 WASD 记等价按键，实际输入方式见 `mode`。`observed` 中 `B2B4F` 表示青帆 B2、橙帆 B4、顺潮，`M` 表示镜潮。`pigments` 的四个整数依次是青帆白色 / 青色、橙帆白色 / 橙色的像素数，与渲染后端有关。`finale` 为单文件轮次额外执行的四种末图最短解。另附 [Chrome 坐标速查](browser-proof.txt)，每张海图一行。
- 要单独发题，在仓库根目录执行 `node tools/handout.cjs ../Twin-Tides-Task`。输出见 [handout.log](evidence/handout.log)。若要检查答题者的独立实现，仅对可信代码使用 `node verification/run.cjs` 加待测目录，同时照 [试玩脚本](PLAYTEST.md) 实际打开对方的界面。全套自检中的归档校验专用于本题参考版本。

### 独立拷贝复测

用上述浏览器工具环境在仓库根目录运行 `node verification/portable.cjs`。实际退出码为 0，见 [portable.log](evidence/portable.log)。脚本在临时目录分别生成六个发题文件、一份独立单页、一套六文件源码，监测是否产生指向本组文件以外的请求。Chrome 离线打开三个入口，检查第 12 图起始槽位和两版 WSAZ、DWD。最后移除本次创建的临时副本。
