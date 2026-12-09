<div align="center">

# TINY GAMES

**100 个即开即玩的浏览器微型游戏。**

*A collection of 100 tiny browser games, plus ECHO.*

无需安装 · 无需登录 · 无第三方依赖 · 支持手机触屏

[在线游玩](https://regding.github.io/tiny-games/) · [游戏目录](#游戏目录) · [ECHO 回声](https://regding.github.io/tiny-games/games/echo/)

<a href="https://regding.github.io/tiny-games/games/echo/">
  <img src="assets/echo-cover.png" alt="ECHO 回声 — 声呐迷宫" width="760">
</a>

</div>

---

## 目录

- [概览](#概览)
- [开始游玩](#开始游玩)
- [ECHO 回声](https://regding.github.io/tiny-games/games/echo/)
- [游戏目录](#游戏目录)
  - [反应 · 20](https://regding.github.io/tiny-games/?category=reflex#games)
  - [街机 · 22](https://regding.github.io/tiny-games/?category=arcade#games)
  - [解谜 · 24](https://regding.github.io/tiny-games/?category=puzzle#games)
  - [物理 · 11](https://regding.github.io/tiny-games/?category=physics#games)
  - [策略 · 12](https://regding.github.io/tiny-games/?category=strategy#games)
  - [文字 · 5](https://regding.github.io/tiny-games/?category=word#games)
  - [实验 · 6](https://regding.github.io/tiny-games/?category=weird#games)
- [技术实现](#技术实现)
- [本地运行](#本地运行)
- [项目结构](#项目结构)
- [部署](#部署)
- [License](#license)

## 概览

TINY GAMES 是一个纯前端浏览器游戏合集：**100 个 30–90 秒的微型游戏**，加上一款完整的声呐迷宫 **ECHO 回声**。

所有内容使用原生 HTML、CSS、JavaScript、Canvas 2D 与 Web Audio 实现。没有构建步骤、第三方运行时、外部素材或后端服务。

| | |
| --- | --- |
| 游戏数量 | 100 个微型游戏 + ECHO |
| 运行方式 | 浏览器直接运行，无需安装 |
| 手机支持 | 触屏操作、横屏 / 竖屏 / 方形布局、全屏 |
| 数据 | 无账号、无后端、无追踪；最高分仅保存在本地 |
| 技术栈 | Canvas 2D · Web Audio · 原生 JavaScript |

## 开始游玩

- **游戏库**：<https://regding.github.io/tiny-games/>
- **ECHO 回声**：<https://regding.github.io/tiny-games/games/echo/>
- **随机一局**：在游戏库点击「随机一局」。
- **继续上次**：打开游戏库，页面会显示最近玩过的游戏。

## 旗舰游戏：ECHO 回声

> 黑暗里，声音是你唯一的光。

你在一座完全黑暗的迷宫里醒来。敲响声呐，墙壁会短暂浮现；但每一次回声，也会把盲眼的猎手引向你。收集四枚碎片，唤醒出口，然后活着离开。

<div align="center">
  <img src="assets/echo-gameplay.png" alt="ECHO 回声游戏画面：声呐扫过之处，迷宫的墙才短暂可见" width="760">
</div>

**操作**：`WASD` / 方向键移动；`空格` / 点击声呐；`P` 暂停；`M` 静音。触屏支持拖动移动、轻点声呐。

**机制**：声呐半径约 7 格，回声在约 3 秒内衰减；猎手会调查声源，并在近距离追击。每下潜一层，迷宫更大、猎手更快。

## 游戏目录

100 个微型游戏按类型分组。点击任意名称直接开始。

### 反应 · 20

[BEAT GATES 节拍之门](https://regding.github.io/tiny-games/play.html?game=beat-gates) · [PRISM STOP 棱镜急停](https://regding.github.io/tiny-games/play.html?game=prism-stop) · [RED LIGHT RUN 红绿灯冲刺](https://regding.github.io/tiny-games/play.html?game=red-light-run) · [QUICKDRAW 拔枪对决](https://regding.github.io/tiny-games/play.html?game=quickdraw-duel) · [NEON LANES 霓虹音轨](https://regding.github.io/tiny-games/play.html?game=neon-lanes) · [STROOP RUSH 色彩骗局](https://regding.github.io/tiny-games/play.html?game=stroop-rush) · [ODD SIGNAL 异类信号](https://regding.github.io/tiny-games/play.html?game=odd-signal) · [DODGE RAIN 躲避暴雨](https://regding.github.io/tiny-games/play.html?game=dodge-rain) · [PERFECT PAUSE 完美暂停](https://regding.github.io/tiny-games/play.html?game=perfect-pause) · [SIMON ECHO 回声序列](https://regding.github.io/tiny-games/play.html?game=simon-echo) · [BLINK WATCH 眨眼之间](https://regding.github.io/tiny-games/play.html?game=blink-watch) · [TWITCH GRID 闪烁网格](https://regding.github.io/tiny-games/play.html?game=twitch-grid) · [BALANCE BEAM 平衡木](https://regding.github.io/tiny-games/play.html?game=balance-beam) · [METRONOME 节拍器](https://regding.github.io/tiny-games/play.html?game=metronome) · [PULSE JUMP 脉冲跳跃](https://regding.github.io/tiny-games/play.html?game=pulse-jump) · [ODD ONE OUT 找不同](https://regding.github.io/tiny-games/play.html?game=odd-one-out) · [COUNT FLASH 数一数](https://regding.github.io/tiny-games/play.html?game=count-flash) · [SHADOW MATCH 影子配对](https://regding.github.io/tiny-games/play.html?game=shadow-match) · [SPINNING PLATES 转盘子](https://regding.github.io/tiny-games/play.html?game=spinning-plates) · [PATTERN LOCK 图案锁](https://regding.github.io/tiny-games/play.html?game=pattern-lock)

### 街机 · 22

[ORBIT BREAKER 环轨打砖](https://regding.github.io/tiny-games/play.html?game=orbit-breaker) · [GRAVITY FLIP 重力翻转](https://regding.github.io/tiny-games/play.html?game=gravity-flip) · [ONE BULLET 一弹到底](https://regding.github.io/tiny-games/play.html?game=one-bullet) · [REVERSE INVADERS 反向入侵](https://regding.github.io/tiny-games/play.html?game=reverse-invaders) · [SHIELD BUBBLE 护盾泡泡](https://regding.github.io/tiny-games/play.html?game=shield-bubble) · [HOOK SWING 钩索飞荡](https://regding.github.io/tiny-games/play.html?game=hook-swing) · [WALL JUMPER 蹬墙者](https://regding.github.io/tiny-games/play.html?game=wall-jumper) · [BULLET TIME 子弹时间](https://regding.github.io/tiny-games/play.html?game=bullet-time) · [PHASE DASH 相位冲刺](https://regding.github.io/tiny-games/play.html?game=phase-dash) · [TUNNEL RUN 隧道穿梭](https://regding.github.io/tiny-games/play.html?game=tunnel-run) · [SPACE CLEANER 太空清洁工](https://regding.github.io/tiny-games/play.html?game=space-cleaner) · [LASER GRID 激光网格](https://regding.github.io/tiny-games/play.html?game=laser-grid) · [TURRET SWAP 炮塔转向](https://regding.github.io/tiny-games/play.html?game=turret-swap) · [BLACK HOLE KEEP 黑洞守望](https://regding.github.io/tiny-games/play.html?game=black-hole-keep) · [RICOCHET ARENA 弹射竞技场](https://regding.github.io/tiny-games/play.html?game=ricochet-arena) · [STACK TOWER 叠塔](https://regding.github.io/tiny-games/play.html?game=stack-tower) · [TIME REWIND 时间倒流](https://regding.github.io/tiny-games/play.html?game=time-rewind) · [REVERSE CONTROL 反向操控](https://regding.github.io/tiny-games/play.html?game=reverse-control) · [ONE BUTTON BOSS 一键 Boss](https://regding.github.io/tiny-games/play.html?game=one-button-boss) · [THERMAL KEEP 恒温](https://regding.github.io/tiny-games/play.html?game=thermal-keep) · [COLOR SWITCH 换色](https://regding.github.io/tiny-games/play.html?game=color-switch) · [ORBIT RUN 环轨奔跑](https://regding.github.io/tiny-games/play.html?game=orbit-run)

### 解谜 · 24

[CHAIN POP 连锁消消](https://regding.github.io/tiny-games/play.html?game=chain-pop) · [LIGHTS OUT 关灯](https://regding.github.io/tiny-games/play.html?game=lights-out) · [FIFTEEN 十五滑块](https://regding.github.io/tiny-games/play.html?game=fifteen) · [COLOR FLOOD 色彩泛滥](https://regding.github.io/tiny-games/play.html?game=color-flood) · [ICE SLIDE 冰面滑行](https://regding.github.io/tiny-games/play.html?game=ice-slide) · [PIPE ROTATE 转接管道](https://regding.github.io/tiny-games/play.html?game=pipe-rotate) · [LASER PATH 光路](https://regding.github.io/tiny-games/play.html?game=laser-path) · [GRAVITY MAZE 重力迷宫](https://regding.github.io/tiny-games/play.html?game=gravity-maze) · [MINESWEEPER 扫雷](https://regding.github.io/tiny-games/play.html?game=minesweeper-mini) · [NONOGRAM 数织](https://regding.github.io/tiny-games/play.html?game=nonogram-mini) · [MASTERMIND 猜色](https://regding.github.io/tiny-games/play.html?game=mastermind) · [HANOI 汉诺塔](https://regding.github.io/tiny-games/play.html?game=hanoi) · [RUSH HOUR 堵车突围](https://regding.github.io/tiny-games/play.html?game=rush-hour) · [WATER SORT 倒水排序](https://regding.github.io/tiny-games/play.html?game=water-sort) · [CHAIN REACTION 连锁机关](https://regding.github.io/tiny-games/play.html?game=chain-reaction) · [MATH SPRINT 算术冲刺](https://regding.github.io/tiny-games/play.html?game=math-sprint) · [TWENTY FOUR 算 24](https://regding.github.io/tiny-games/play.html?game=twenty-four) · [HIGHER LOWER 猜数字](https://regding.github.io/tiny-games/play.html?game=higher-lower) · [SEQUENCE NEXT 下一项](https://regding.github.io/tiny-games/play.html?game=sequence-next) · [PEG SOLITAIRE 孔明棋](https://regding.github.io/tiny-games/play.html?game=peg-solitaire) · [CARD PAIRS 记忆翻牌](https://regding.github.io/tiny-games/play.html?game=card-pairs) · [ONE LINE 一笔画](https://regding.github.io/tiny-games/play.html?game=one-line) · [BATTLESHIP 海战棋](https://regding.github.io/tiny-games/play.html?game=battleship-mini) · [BOMB DEFUSE 拆弹](https://regding.github.io/tiny-games/play.html?game=bomb-defuse)

### 物理 · 11

[ASTEROID GOLF 引力高尔夫](https://regding.github.io/tiny-games/play.html?game=asteroid-golf) · [DRONE HERDER 无人机牧人](https://regding.github.io/tiny-games/play.html?game=drone-herder) · [SLINGSHOT CASTLE 弹弓城堡](https://regding.github.io/tiny-games/play.html?game=slingshot-castle) · [PENDULUM PAINTER 摆锤画家](https://regding.github.io/tiny-games/play.html?game=pendulum-painter) · [DOMINO RUN 多米诺](https://regding.github.io/tiny-games/play.html?game=domino-run) · [GRAVITY PAINT 重力涂鸦](https://regding.github.io/tiny-games/play.html?game=gravity-paint) · [MAGNETIC SAND 磁力沙](https://regding.github.io/tiny-games/play.html?game=magnetic-sand) · [BALLOON CRATE 气球空投](https://regding.github.io/tiny-games/play.html?game=balloon-crate) · [SUMO PUSH 相扑推挤](https://regding.github.io/tiny-games/play.html?game=sumo-push) · [ANT COLONY 蚁群](https://regding.github.io/tiny-games/play.html?game=ant-colony) · [SAND FALL 流沙寻宝](https://regding.github.io/tiny-games/play.html?game=sand-fall)

### 策略 · 12

[CONNECT FOUR 四子棋](https://regding.github.io/tiny-games/play.html?game=connect-four) · [NIM 取火柴](https://regding.github.io/tiny-games/play.html?game=nim-match) · [TOWER DEFENSE 微型塔防](https://regding.github.io/tiny-games/play.html?game=tower-defense) · [AUTO BATTLER 自走棋](https://regding.github.io/tiny-games/play.html?game=auto-battler) · [TERRITORY 领地争夺](https://regding.github.io/tiny-games/play.html?game=territory-claim) · [CASTLE SIEGE 攻城](https://regding.github.io/tiny-games/play.html?game=castle-siege) · [MARKET TRADER 低买高卖](https://regding.github.io/tiny-games/play.html?game=market-trader) · [ZOMBIE SIEGE 尸潮](https://regding.github.io/tiny-games/play.html?game=zombie-siege) · [DIPLOMACY DICE 骰子战争](https://regding.github.io/tiny-games/play.html?game=diplomacy-dice) · [KITCHEN RUSH 厨房冲刺](https://regding.github.io/tiny-games/play.html?game=kitchen-rush) · [DOTS & BOXES 点格棋](https://regding.github.io/tiny-games/play.html?game=dots-and-boxes) · [REVERSI 黑白棋](https://regding.github.io/tiny-games/play.html?game=reversi-mini)

### 文字 · 5

[WORD RAIN 单词雨](https://regding.github.io/tiny-games/play.html?game=word-rain) · [WORD CHAIN 接龙](https://regding.github.io/tiny-games/play.html?game=word-chain) · [EMOJI RIDDLE 看图猜词](https://regding.github.io/tiny-games/play.html?game=emoji-riddle) · [WORD SNAKE 单词蛇](https://regding.github.io/tiny-games/play.html?game=word-snake) · [CIPHER 密码信](https://regding.github.io/tiny-games/play.html?game=cipher)

### 实验 · 6

[ONE PIXEL 一个像素](https://regding.github.io/tiny-games/play.html?game=one-pixel) · [BLIND DRAW 盲画](https://regding.github.io/tiny-games/play.html?game=blind-draw) · [INVISIBLE PLATFORMER 隐形平台](https://regding.github.io/tiny-games/play.html?game=invisible-platformer) · [GRAVITY GARDEN 引力花园](https://regding.github.io/tiny-games/play.html?game=gravity-garden) · [FEEDBACK LOOP 反馈回路](https://regding.github.io/tiny-games/play.html?game=feedback-loop) · [SOUND MAZE 声音迷宫](https://regding.github.io/tiny-games/play.html?game=sound-maze)

## 技术实现

- `micro/arcade.js`：共享运行时，负责响应式画布、输入、音频、HUD、计分与最高分存储。
- `micro/manifest.js`：游戏目录元数据。
- `micro/<slug>.js`：每款游戏一个独立文件，只实现自身机制。
- `games/echo/`：独立的声呐迷宫，包含程序化迷宫、BFS 寻路、碰撞与回声渲染。
- `tests/echo-core.test.js`：13 个核心逻辑测试。
- `scripts/check-games.js`：使用无头 Chrome / Edge 逐款启动 100 个游戏。
- `scripts/check-static.js`：目录、语法与元数据检查。

## 本地运行

需要 Node.js 20+。项目没有 npm 依赖，无需 `npm install`。

```bash
npm test             # 核心逻辑单元测试
npm run check:static # 目录 / 语法 / 元数据检查
npm run check        # 无头浏览器逐款启动（需要 Chrome 或 Edge）
npm run check:mobile # 390×844 手机视口逐款启动
npm run serve        # 本地静态服务器 http://127.0.0.1:4173
```

## 项目结构

```text
.
├─ index.html              # 游戏库首页（搜索、筛选、随机）
├─ play.html               # 微游戏运行壳
├─ micro/
│  ├─ manifest.js          # 游戏目录
│  ├─ arcade.js            # 共享运行时
│  ├─ arcade.css
│  └─ <slug>.js            # 100 款微型游戏
├─ games/echo/             # 旗舰游戏 ECHO
├─ css/portal.css
├─ assets/                 # 封面与截图
├─ tests/
├─ scripts/
└─ .github/workflows/pages.yml
```

## 部署

推送到 `main` 后，GitHub Actions 会自动构建并发布到 GitHub Pages。工作流位于 `.github/workflows/pages.yml`。

## License

[MIT](LICENSE) © 2026 regding
