# 验收对照表

**验收单位为一个完整的专家级解谜闯关开发题。** 十二图为同一游戏内的连续关卡。原始需求、答题起点、参考实现和检查工具分开存放。

## 五项交付标准

| 编号 | 要求 | 复核方式与通过条件 | 本次自检证据 |
| --- | --- | --- | --- |
| 1 | 原生浏览器解谜闯关开发题完整 | [需求](../brief/BRIEF.md) 可独立下发。运行 `node tools/handout.cjs ../Twin-Tides-Task`，仅导出题面与 5 份起始文件。工作台能选 12 图，规则未完成。两套图数据逐字节一致。分文件成品可重建单页。 | [导出记录](evidence/handout.log) 的 6 个文件、[三组独立拷贝实测](evidence/portable.log)，[起始界面](evidence/chrome-starter.png)，[环境和正反例](evidence/commands.log)。`node verification/package.cjs` 验证输入、接口、起始工程退出 1 和成品退出 0。 |
| 2 | 参考工程可运行、可玩、可验收 | 用 [运行说明](../README.md) 打开两个成品入口。首次 DWD 必须在第 3 步到 D1 / D5，末图可用不止一种 24 步路线。按 T12 走完得到 36 星。 | [首图和原版复核](evidence/baseline.log)、[真实浏览器记录](evidence/live.log)、[最终结算](evidence/chrome-finish.png)。三引擎分别两次完整通关，离线页面未观察到外部请求或未捕获错误。 |
| 3 | 提供可操作的验收材料 | `node verification/all.cjs` 退出 0，另能仅靠 [Agent 试玩方案](PLAYTEST.md) 完成操作和评分。完整试评门槛为 90 分、自动检查通过且无阻断。 | [Node 24 输出](checks.log)、[Node 18 输出](evidence/node18.log)、[试玩记录及未测范围](../notes/PLAY.md)。 |
| 4 | 各项可追溯、达标条件明确 | R1–R12 无遗漏，每条至少一个可重现的 T 用例。预定步骤和实测数据分开。 | 见下表及 [逐步对照表](steps.tsv)。[Chrome](evidence/chrome.json)、[WebKit](evidence/webkit.json)、[Firefox](evidence/firefox.json) 各保留两轮观测。 |
| 5 | 来源及授权明确 | 能指出题面、地图、规则、绘制、文字、测试和截图的来源，覆盖训练、评测、改写与加工。交付文件无第三方素材包、私密配置及生产数据。 | [来源及授权](../RIGHTS.md) 及 [设计、AI 开发与修复轨迹](../notes/DEVELOPMENT.md)。[清单](../SHA256SUMS) 可逐文件核对。 |

## 需求、实现与判定

路径以仓库根目录为准。每行的 R 编号与 [题面](../brief/BRIEF.md) 一致。操作的起始状态、方向、按键、评分方法见 [T1–T12](PLAYTEST.md)。按键 D、W、A、S 分别向右、上、左、下，键盘 R 用于重航。

| 需求 | 实现位置 | 操作与达标条件 | 检查 |
| --- | --- | --- | --- |
| R1 双帆联动 | [core.js](../reference/core.js) 中 `sail` | 第一图 D、W 得 C2 / C4 镜潮、C1 / C5 顺潮。两候选位置均按步前状态计算。 | T1，[规则对比](run.cjs) |
| R2 岸线、礁石和跟进 | [core.js](../reference/core.js) 中 `target`、`sail` | 第二图 WWAW 在 4 步到 A1 / C3。单船受阻不妨碍另一船合法移动，可进入刚腾空的格子。 | T2–T4，[机关必要性](mechanics.cjs) |
| R3 无效输入 | `sail`、`voyage`，[helm.js](../reference/helm.js) 中 `flash` | 第一图 WSA 后仍为 B1 / B3、镜潮、1 步。Z 一次回初始。WWSSWS 最后换位被拒，停在 5 步。冲突、受阻、换位提示分开。 | T2、T3，[界面操作](interactions.cjs) |
| R4 潮门 | `gateOpen`、`target`，[sea.js](../reference/sea.js) 中 `gate` | 仅按步前潮向准入。关门可停留或离开。图 5 WA 橙帆从 B3 到 C3，图 6 DDSD 青帆离开 C3 到 D3。 | T5，[规则对比](run.cjs) 05 |
| R5 定潮 | `sail` 的 `hold` 条件 | 图 7 ASWA 的潮向依次为顺、镜、顺、顺。双船新进入只保持一次。停留或取消不触发。 | T6，[规则对比](run.cjs) 04、06 |
| R6 计步与胜利 | `done`、`voyage` 和 `helm.js` 的 `win` | 同步抵达才通关。第一图 DWD 得三星，完成后继续输入方向无效。图 4 单船入港仍能驶离。 | T1、T4、T12，[通关回放](traverse.cjs) |
| R7 撤回和重航 | `voyage.undo/reset` 与 `cancelTransients` | 撤回精确恢复上个合法状态，重航归零。通关后立刻撤回不应出现延迟弹窗，最佳纪录保留。 | T1、T7，[交互与动画](interactions.cjs) |
| R8 动态最短提示 | `shortest`、`hint` | 第一图 WHZH 的两次距离为 4 和 3，不额外加步。所有可达状态的解都必须合法且与独立最短距离相同。 | T7，[反向距离复核](hints.cjs) |
| R9 进度和三星 | `rating`、`lastOpen`、`mapMenu` | 第一图 6、5、3、6 步分别给 1、2、3、1 星，最佳仍为 3 步。第 3 至 12 图仍锁定。全部完成后 12 图可重玩，总计 36 星。 | T8、T12，[界面操作](interactions.cjs) |
| R10 存储恢复 | `progress`、`remember`、`loadChart` | 允许存储时刷新后从最靠后开放关起航，保留语言和最佳成绩。拒绝存储和损坏记录分别模拟，均可从第 1 图通关并进入第 2 图。 | T8、T9、T12，[异常记录](evidence/live.log) 中两条 R10 |
| R11 输入 | `keyDirection`、`gesture`、`nearCell` 与 `helm.js` 的键盘及指针处理 | 按住移出再放开为 0 步。方向盘、滑动、点相邻格依次到 1、2、3 步。手册与海图面板阻断方向输入。 | T9、T10，[控制器](controls.cjs) 和 [浏览器手势](interactions.cjs) |
| R12 离线呈现 | [game.css](../reference/game.css)、`sea.js`、`resize`、`animate` | 四组指定尺寸下中英文可辨，主按钮可点，无横向溢出，弹窗可读或可滚动。圆点与菱形、潮门锁、预演方向可辨。断网可用，无音频依赖。 | T11，[程序绘图检查](art.cjs)、[尺寸检查](responsive.cjs)、[画面复核](../notes/PLAY.md) |

## 如何判读结果

- [工具说明](README.md) 给出实测命令和可选浏览器环境。规则模型不依赖成品的寻路器。允许不同的等长正确最短解。
- [逐步对照表](steps.tsv) 来自独立模型，是对照值。三个引擎的 JSON 来自实际浏览器界面，是观测值。`node verification/browser-proof.cjs` 只复核归档文件，`node verification/live.cjs all` 才会启动新一轮浏览器操作。
- 自动结果和 Agent 试玩均为开发端验证。实体设备认证、真人用户研究和第三方平台结算不在此题的验证范围内。
