# ECHO 回声

> 黑暗里，声音是你唯一的光。

TINY GAMES 的旗舰作品：一款用声呐探索黑暗迷宫的潜行游戏。你什么都看不见；每次敲响声呐，墙会短暂浮现，但同时也会把盲眼的猎手引向你。

**[▶ 在线游玩](https://regding.github.io/tiny-games/games/echo/)** · [返回游戏库](https://regding.github.io/tiny-games/)

![ECHO 游戏画面](../../assets/echo-gameplay.png)

## 操作

- **移动**：`WASD` / 方向键 / 触屏拖动
- **声呐**：`空格` / 鼠标点击 / 触屏轻点
- **暂停**：`P` / `Esc`
- **静音**：`M` / 右上角按钮

## 规则

1. 收集 **4 枚碎片**，出口会亮起绿光。
2. 声呐会照亮约 7 格范围内的墙、碎片与猎手，光约 3 秒内衰减。
3. 猎手听见每一次声呐，会先去调查声源；靠得太近时它会直接追击。
4. 被猎手碰到即结束。每下潜一层，迷宫更大、猎手更快。

## 实现

- `js/core.js` — 纯逻辑：递归回溯迷宫、BFS 寻路、圆与网格碰撞。无 DOM，可在 Node 中测试。
- `js/game.js` — Canvas 渲染、Web Audio 合成音效、输入、猎手状态机与游戏流程。
- 无任何图片 / 音频 / 字体素材；封面由 `scripts/generate-cover.js` 用真实迷宫生成。

```bash
npm test
npm run serve   # http://127.0.0.1:4173/games/echo/
```
