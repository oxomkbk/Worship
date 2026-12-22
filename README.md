<div align="center">

**软趴趴小黑屋Ai资源网：[https://human.rlybtd.com/](https://human.rlybtd.com/)**

# Worship · 泥嚎糕手

**50 名族人，六座 AI 石碑，一片会呼吸的森林祭坛**

一个打开就能玩的 3D 互动场景：点击前排 ChatGPT / Claude / Gemini 石碑，全队转身、跑位、下跪、反复行礼；再次选择别的石碑，整支队伍起身转移。后排 DeepSeek、minimax、kimi 每次随机常驻 1–5 人。

![Three.js](https://img.shields.io/badge/Three.js-r187-black)
![WebGL2](https://img.shields.io/badge/WebGL-2.0-red)
![esbuild](https://img.shields.io/badge/build-esbuild-FFCF00)
![Offline](https://img.shields.io/badge/offline-single%20HTML-brightgreen)
![MIT](https://img.shields.io/badge/license-MIT-green)
![Skeletons](https://img.shields.io/badge/skeletons-50%20%2B%205%20%2B%205%20%2B%205-orange)

[中文](#中文) · [English](#english)

</div>

<p align="center">
  <a href="screenshot/01-forest-altar.jpg"><img src="screenshot/01-forest-altar.jpg" alt="森林祭坛：50 名族人与六座 AI 石碑" width="100%"></a>
</p>

<p align="center"><sub><b>森林祭坛</b> — 前排 ChatGPT / Claude / Gemini，后排 DeepSeek / minimax / kimi；50 名族人待命<br>Forest Altar — three front tablets, three rear tablets, and 50 tribespeople waiting</sub></p>

---

# 中文

> 这不是游戏，也不是预渲染视频，而是一个可以旋转、缩放、点击的 3D 桌面摆件。
> 场景完全由代码实时生成：巨树、垂藤、蕨丛、溪流、瀑布、火光与体积光，加上 50 名会跑、会跪、会行礼的族人。

## ✨ 玩法与看点

- **50 名族人队列** — 五条平行通道各站十人，同排左右顺序固定；移动速度驱动原地跑步相位，骨架不叠加世界位移。
- **六座 AI 石碑** — 前排从左到右 ChatGPT、Claude、Gemini；后排从左到右 DeepSeek、minimax、kimi。
- **点谁拜谁** — 点击前排石碑，或点下方同名按钮：50 名族人各自转向、跑到站位、下跪、反复行礼；再点另一座石碑，全队起身转移。待命时没有默认目标。
- **后排随机常驻** — 每次打开页面，DeepSeek、minimax、kimi 各自独立抽取 1–5 名族人，最多 50 + 5 + 5 + 5 = 65 套骨架。
- **实时状态栏** — 集合阶段显示已站定人数，下跪与跪拜阶段显示已完成下跪的人数。
- **自由镜头** — 拖动旋转，滚轮或双指捏合缩放，右键拖动或双指平移；右上角四个图标控制环境音、画质、返回全景和全屏。
- **手机适配** — 竖屏为完整全景，横屏或捏合放大更便于看角色表演；帧率不足时可在画质菜单选择「流畅」。
- **离线单文件** — 直接双击 `index.html` 即可进入；只要浏览器支持 WebGL 2，单独复制这一个 HTML 文件也能离线运行。

## 📸 截图

<p align="center"><sub>实机截图，包含界面。<br>Captured from the running scene, including the UI.</sub></p>

<table>
  <tr>
    <td width="50%">
      <a href="screenshot/02-full-march.jpg"><img src="screenshot/02-full-march.jpg" alt="全员集合 · ChatGPT" width="100%"></a>
      <br><sub><b>全员集合</b> — 50 人转向并跑向 ChatGPT 石碑<br>Full March — all 50 turn and run toward ChatGPT</sub></td>
    <td width="50%">
      <a href="screenshot/03-full-prayer.jpg"><img src="screenshot/03-full-prayer.jpg" alt="满员跪拜 · Gemini" width="100%"></a>
      <br><sub><b>满员跪拜</b> — 50 / 50 在 Gemini 石碑前下跪行礼<br>Full Prayer — 50 / 50 kneeling before Gemini</sub></td>
  </tr>
</table>

<p align="center">
  <a href="screenshot/04-mobile.jpg"><img src="screenshot/04-mobile.jpg" alt="手机竖屏布局" width="34%"></a>
</p>

<p align="center"><sub><b>手机竖屏</b> — 完整全景与底部石碑按钮<br>Mobile portrait — full panorama with tablet buttons at the bottom</sub></p>

## 🚀 快速开始

### 直接打开

双击项目根目录的 **`index.html`**（推荐开启硬件加速的 Chrome / Edge）。首次打开需要等待浏览器解码模型、准备着色器；之后可离线运行。

### 开发与重新构建

```bash
npm ci
npm run build     # 重新生成单文件 index.html
npm test          # 运行队列模拟测试
```

- `npm run build` 由 `tools/build.mjs` 把 `src/`、`assets/` 与 `vendor/` 打包进单个 `index.html`。
- 只有更换待机或跑步动作源时，才需要重新执行 `node tools/bake.mjs`。
- 需要 Python Playwright 的浏览器验收：`python tests/browser.py`；其他测试见 `tests/`。
- 首次换系统可运行 `npm ci` 按锁文件安装依赖。

## 🎮 操作

| 操作 | 输入 |
| :--- | :--- |
| 选择前排石碑 | 点击 ChatGPT / Claude / Gemini 石碑，或点下方同名按钮 |
| 切换目标 | 再点另一座前排石碑；全队起身并转移 |
| 旋转视角 | 左键拖动 |
| 缩放 | 滚轮 / 双指捏合 |
| 平移 | 右键拖动 / 双指平移 |
| 环境音 / 画质 / 全景 / 全屏 | 右上角四个图标 |
| 手机 | 竖屏看全景；横屏或捏合放大看角色；左上角状态栏显示人数 |

## 🎨 画面与性能

- **角色** — 每人独立 23 骨骼蒙皮、6 种外观、动作混合与脚底校准；65 套骨架保持独立。
- **森林** — 台地、巨树、根系、垂藤、蕨丛、野花、落叶、溪流、瀑布、火焰与余烬；场景与角色均由代码实时生成。
- **光影** — 精细档使用 HDR 中间画面、32 步体积光、接触阴影与 4× MSAA，普通像素密度屏幕最高约 415 万内部像素；均衡档 17 步；流畅档跳过额外后期、降低环境与阴影开销，但保留全部人物。
- **本机短测** — Windows Chrome、RTX 3060、1440×900 视窗、内部分辨率 1944×1215、场内 50 + 5 + 5 + 5 人：转向、跑动、下跪、跪拜、起身阶段平均帧间隔约 6.94–7.86 ms（含交互与测试开销，不代表其他设备）。
- **技术栈** — Three.js r187 · meshoptimizer 1.3 · esbuild 0.25 · WebGL2 · 本地 WebAudio 合成环境音；无后端、无联网依赖。

## 📁 项目结构

| 文件 / 目录 | 职责 |
| :--- | :--- |
| `index.html` | 单文件成品（约 8 MB），双击即可离线运行 |
| `src/crowd.js` | 阵列、角色与队伍 ID、指令版本、动作状态和移动 |
| `src/people.js`、`src/poses.json` | 23 骨骼蒙皮、6 种外观、动作混合与脚底校准 |
| `src/stone.js` | 碑身、刻字、Logo 深度图与选中反馈 |
| `src/forest.js`、`src/effects.js` | 台地、巨树、根系、植被、光影与微粒 |
| `src/grove.js`、`src/water.js`、`src/fire.js` | 垂藤、蕨丛、野花、落叶、溪流、瀑布、火焰与余烬 |
| `src/light.js` | 深度遮挡、体积光、环境光遮蔽、泛光、火光与色调映射 |
| `src/main.js`、`src/picking.js` | 启动、分块命中检测、镜头、画质和实时状态 |
| `assets/`、`vendor/` | 本地模型、贴图、字体与第三方许可 |
| `tools/` | 动作提取与单文件打包 |
| `tests/` | 队列模拟、时序、浏览器验收与姿态测试 |
| `screenshot/` | README 截图 |

## 📦 构建与测试

```bash
npm ci
npm run build
npm test
node tests/timing.mjs
python tests/browser.py
```

- 页面末尾加 `?test` 会把后排固定成 5、5、5，并开放 `window.lab` 供自动化检查；正常打开保持随机人数。
- 场景为创意 / 幽默表达，与 OpenAI、Anthropic、Google、DeepSeek、MiniMax、Moonshot 等公司无关联；品牌名称与商标归各自所有者。

## 📄 资源与许可

- 角色基础网格、发型与 Universal Animation Library 动作：Quaternius，CC0；待机与冲刺姿态经重定向，兽皮、皮带、饰物、下跪、行礼与起身动作为另制。
- 林地、草地、树皮、苔石贴图与 fern_02、shrub_02、rock_moss_set_01、tree_stump_01：Poly Haven，CC0。
- 题字：Ma Shan Zheng，SIL OFL（见 `assets/brush-OFL.txt`）。
- 品牌图标：OpenAI、Claude、Gemini、DeepSeek、MiniMax、Kimi 官网图标与 Lobe Icons；商标权归各自所有者。
- Three.js、meshoptimizer、Lobe Icons 许可保存在 `vendor/` 并内嵌在单文件页面中。
- 代码以 **MIT License** 开源，详见 [LICENSE](LICENSE)。

---

# English

**Worship · 泥嚎糕手 — a 3D forest altar with 50 tribespeople and six AI stone tablets.**

Open `index.html` and you get a rotatable, zoomable 3D diorama: giant trees, vines, ferns, streams, waterfalls, fire and volumetric light, with 50 characters who turn, run, kneel and repeatedly bow at the tablet you choose.

## Highlights

- **50-person formation** — five parallel lanes of ten; fixed left-to-right order; animations blend in place while movement drives the run cycle.
- **Six tablets** — front row: ChatGPT, Claude, Gemini. Back row: DeepSeek, minimax, kimi.
- **Pick a tablet** — click a front-row tablet or its bottom button: all 50 turn, run to their places, kneel and bow. Pick another and the whole crowd stands up and moves. No default target while idle.
- **Random back row** — on every load, DeepSeek, minimax and kimi each independently host 1–5 residents: up to 50 + 5 + 5 + 5 = 65 skeletons.
- **Live status** — standing count during assembly, kneeling count during bowing.
- **Camera** — drag to orbit, wheel/pinch to zoom, right-drag/two-finger to pan; four top-right icons control ambience, quality, reset and fullscreen.
- **Mobile** — portrait shows the full panorama; landscape or pinch zoom makes the performance easier to watch; choose Smooth in the quality menu if needed.
- **Offline single file** — just double-click `index.html`. If the browser supports WebGL 2, the single HTML file runs offline on its own.

## Screenshots

The hero image shows the forest altar with all 50 waiting; the gallery shows the full march to ChatGPT, full prayer before Gemini, and the mobile portrait layout.

## Run & Build

Double-click `index.html` (Chrome / Edge with hardware acceleration recommended). First open waits for model decoding and shader setup.

```bash
npm ci
npm run build     # regenerates the single-file index.html
npm test          # crowd simulation tests
python tests/browser.py   # optional Playwright browser acceptance tests
node tools/bake.mjs       # only when changing the idle / sprint motion source
```

## Controls

| Action | Input |
| :--- | :--- |
| Choose a front-row tablet | Click the ChatGPT / Claude / Gemini tablet or its bottom button |
| Switch target | Click another front-row tablet; the crowd stands up and moves |
| Orbit / zoom / pan | Left-drag / wheel or pinch / right-drag or two-finger pan |
| Ambience, quality, reset, fullscreen | Four top-right icons |
| Mobile | Portrait for the full view; landscape or pinch for character details |

## Tech & Performance

- **Characters** — independent 23-bone skinned meshes, six appearances, animation blending and foot grounding; up to 65 skeletons.
- **Forest** — terrace, giant trees, roots, hanging vines, ferns, wildflowers, falling leaves, streams, waterfalls, fire and embers, all generated at runtime.
- **Lighting** — Fine quality uses an HDR intermediate target, 32-step volumetric light, contact shadows and 4× MSAA (up to ~4.15 MP internal resolution on normal-DPI screens); Balanced uses 17 steps; Smooth skips extra post-processing and reduces environment/shadow cost while keeping every character.
- **Local benchmark** — Windows Chrome, RTX 3060, 1440×900 viewport, 1944×1215 internal, 50 + 5 + 5 + 5 characters: average frame intervals around 6.94–7.86 ms across turn/run/kneel/bow/stand phases (includes interaction and test overhead; results vary by device).
- **Stack** — Three.js r187 · meshoptimizer 1.3 · esbuild 0.25 · WebGL2 · locally synthesized WebAudio ambience · no backend.

## Credits & License

Quaternius character meshes, hair and Universal Animation Library (CC0); Poly Haven forest textures and props (CC0); Ma Shan Zheng calligraphy (SIL OFL); brand icons from OpenAI, Claude, Gemini, DeepSeek, MiniMax, Kimi and Lobe Icons, with trademarks belonging to their respective owners. Three.js, meshoptimizer and Lobe Icons licenses live in `vendor/`. This is an independent, playful creative scene and is not affiliated with any AI company.

Code is released under the **MIT License** — see [LICENSE](LICENSE).
