# 双汐航标 · 来源和授权

本题由 OpenAI Codex 辅助设计、编程、绘制、试玩和修订。游戏的十二张海图、各元素及两种语言文本均为本题制作。测试只使用合成输入和游戏中的观测结果。开发过程见 [设计与修订记录](notes/DEVELOPMENT.md)，实际验证范围见 [试玩反馈](notes/PLAY.md)。

## 交付内容的来源

| 交付内容 | 来源和可核查位置 |
| --- | --- |
| 题目、起始工程 | 以“浏览器原生 Canvas/WebGL、专家级解谜闯关”的开发任务为起点，自行编写 [玩法及判定标准](brief/BRIEF.md)、[规则接口](starter/README.md)、[输入框架](starter/scaffold.js) 与初始绘制。 |
| 关卡与规则 | 自行设计双船联动、换潮、潮门、定潮和计分规则。教学图与经程序筛选的后续布局固定在 [charts.js](starter/charts.js)。[参考规则](reference/core.js) 和 [独立对照模型](verification/oracle.cjs) 分别实现。 |
| 画面、交互、美术 | 海面、罗盘、船、塔、礁石、潮门与浮标用 [Canvas 路径和渐变](reference/sea.js) 绘制。界面图标为 [内嵌 SVG](reference/index.html)，[样式](reference/game.css) 和 [控制器](reference/helm.js) 为本题编写。历史单页也来自本题。 |
| 文案与字形 | 中文和英文文案随源码提供。文字使用设备可用的系统字体及通用回退字体。没有分发字体文件。游戏全程静音，不含音乐、录音或音频片段。 |
| 测试、图像与记录 | [测试程序](verification/) 与 [工具](tools/) 为本题编写。表格、路线与变体使用合成海图。PNG 为本游戏或起始工作台的真实视口截图。记录来自本题的命令输出与页面观测，未使用真实业务数据或真人资料。 |

## 使用范围

按本题约定，付款后将上述交付成果中交付方有权转让的权益转交买方。明确允许买方将题面、起始工程、代码、关卡、程序美术、文案、成品、测试、观测数据、截图及说明用于 **AI 模型训练、评测、复制、修改、改写、加工和制作衍生成果**。对需以许可方式使用的部分，在交付方有权授权的范围内按相同用途授权。平台按已约定的交付条款使用本题材料。

仓库供匿名下载与核验。除上述约定、托管服务条款及适用法律已允许的范围外，向公众展示本仓库不另行授予通用开源许可。有关买方的约定仅适用于本题交付的创作和材料。

## 工具与隐私

成品没有引用外部游戏库、开源素材包、购买素材、图像服务或网络 API。仅在浏览器尝试保存本机语言和海图最佳成绩，无账号、上传、广告或分析埋点。发布内容不包含凭据、个人资料、订单通信或真实生产数据。

运行工具与可选测试驱动由复测者自行准备，未拷入成品或仓库。其自身许可不发生变更。

- [Node.js](https://nodejs.org/) 标准库用于离线测试和打包，见 [Node.js 许可](https://github.com/nodejs/node/blob/main/LICENSE)。
- 可选浏览器驱动 [playwright-core](https://www.npmjs.com/package/playwright-core) 1.66.1 由 Microsoft Playwright 项目提供，采用 [Apache License 2.0](https://github.com/microsoft/playwright/blob/main/LICENSE)。本题仅调用其公开测试接口。
- Chrome、Playwright 的 WebKit 与 Firefox 测试构建均只作为运行环境。未打包浏览器、驱动二进制、用户配置或操作系统字体。
