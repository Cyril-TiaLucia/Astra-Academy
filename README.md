# Academia Astrorum · 群星学院

*Per aspera ad astra.*　循此苦旅，以达群星。

Astra Academy 的单文件离线版。页面使用拉丁文主标和中文院名，内置星白与星夜两套配色，学习记录保留在当前浏览器。

## 视觉资源

- 主题和插画槽位定义在 `theme/academy.css`，原生校徽在 `theme/crest.svg`。左上角、首页和页脚沿用同一套名称。
- `theme/dome.webp` 与 `theme/study-window.webp` 分别用于湖畔观测楼和书房窗景。`theme/dean.webp` 是院主，`theme/pupil.webp` 是小助教。音乐学院与工作台共用 `music/tia.webp`。
- 构建时将 16 个 WebP 资源各嵌入一次，页面按需从静态数据区挂载对应图像。页面使用系统字体，来源网址仅以可复制文本展示。更新图片后重新构建并运行视觉检查。
- [品牌改版验收记录](ACCEPTANCE-BRAND.md) 记录离线测试、版本差异和文件体积。

## 打开

在本目录运行 `python build.py`（Python 3.9+，标准库）。双击生成的 `dist/Astra-Academy.html`，从左栏「音乐学院」进入，或在地址末尾加 `#/music`。运行时不需要服务器。移动页面前从原版「设置与数据」导出学习记录，再在新文件导入。浏览器可能按本地文件路径分别存储。导入会替换现有状态，只使用自己的可信备份。

## 音乐模块

- `music/lessons.txt` 有 10 单元、50 章。每行依次为标题、导读、示例、练习、问题、三个选项、答案字母、解析、指板预设。用竖线分隔，章节序号与现有进度绑定，后续勿重排。
- `music/core.js` 计算标准调弦的实际音高、频率、音级、变调夹与移调，并规范化存档。按十二平均律 A4 = 440 Hz。等音可全局选择升号或降号，不自动按调号拼写。
- `music/view.js` 接入原有路由、书签、搜索与进度。已读沿用 `S.progress['gch:'+id]`，最近章节、自测答案和偏好进入 `S.music`。课程预设不覆盖独立指板的根音、夹位和音阶。练耳首答计分，同一模式、主音和答案的待重练项去重。
- `host/` 保存旧站模板及非音乐数据。词典按原序切为三段各 5000 条。保留原始数据中的来源和许可说明，不含源缓存、个人存档或构建输出。

## 练琴工作台

进入音乐学院后，横幅下可直接进入六个工具。伴奏使用 4/4 拍，每小节一个和弦。「我的进行」保留一组 4–8 小节，可输入如 C G/B Am F 的和弦符号。切换调性时，和弦与指定低音同步移调。夹位工具沿用所选进行，按原曲最高音和舒适上限的差值移调。

- `music/sound.js` 通过一个按需创建的 Web Audio 上下文播放本地合成音。清音电吉他使用 Karplus-Strong、拾音位置梳状滤波和高频衰减。切换工具或转到后台会停声。
- `music/guitar.js` 提供指法、音阶、和弦拼写、节拍及存档校验。升降号支持常用等音，重升与重降可能简化显示。
- `music/workbench.js` 按当前工具加载界面。进行、音色、节拍器参数、音域推荐设置和练耳记录位于 `S.music.practice`，随全站备份导入导出。
- `music/tia.webp` 是音乐学院的电吉他插画。构建时转为内嵌资源，运行时无额外图片请求。

## 复验

构建后运行 `node tests/core.cjs` 和 `node tests/practice.cjs`。浏览器测试需要可用的 Chrome 和 Node 的 playwright 包，运行 `node tests/browser.cjs`、`node tests/workbench.cjs`、`node tests/brand.cjs` 和 `node tests/quest.cjs`。另运行 `node tests/lounge.cjs` 验证扫雷。测试在隔离浏览器中进行，不读取日常浏览器的存档。

## 背词、图鉴与休息室

从侧栏进入「背词闯关」「星盘扫雷」和「星尘图鉴」。旧翻卡仍在「经典翻卡」中。请先在旧版设置页导出 JSON 再换文件，在新版设置页恢复。不同浏览器可能按文件路径隔离保存空间。

- `quest/` 包含假名转换、SM-2、练习视图、题目和伴学挂件。`lounge/game.html` 改编自 Tia-Minesweeper 项目，脚本在隔离框架中运行，成绩与复盘进入同一份备份。
- `quest/pitch.txt` 由 [Kanjium](https://github.com/mifunetoshiro/kanjium) 的 Uros O. 等贡献者整理的 [accents.txt](https://github.com/mifunetoshiro/kanjium/blob/master/data/source_files/raw/accents.txt) 经词形和读音匹配、按本站词典顺序重排而成。上游数据对象为 `adb79f07c7bfd86be1dfa0eba6b9b182c232c1d0`。此派生数据沿用 [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/)。空项表示未核实。
- 详见 [本轮验收说明](ACCEPTANCE-QUEST.md)。
