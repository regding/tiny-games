/* TINY GAMES — catalog. One entry per microgame. */
window.TINY_CATEGORIES = {
  reflex: '反应',
  arcade: '街机',
  puzzle: '解谜',
  physics: '物理',
  word: '文字',
  strategy: '策略',
  weird: '实验'
};

window.TINY_MANIFEST = [
  {
    id: 'beat-gates', no: 2, title: 'BEAT GATES', cn: '节拍之门',
    tagline: '在收缩的光环与靶环重合的瞬间敲下。',
    how: ['点击 / 空格：敲击', '太早或太晚都会少一颗心'],
    accent: '#ff6ec7', glyph: '◎', category: 'reflex', aspect: 'landscape'
  },
  {
    id: 'prism-stop', no: 3, title: 'PRISM STOP', cn: '棱镜急停',
    tagline: '光针越转越快，把它的尖脚停在缺口里。',
    how: ['点击 / 空格：停下光针', '停在缺口外会断掉一根棱镜'],
    accent: '#8b7bff', glyph: '✦', category: 'reflex', aspect: 'landscape'
  },
  {
    id: 'red-light-run', no: 4, title: 'RED LIGHT RUN', cn: '红绿灯冲刺',
    tagline: '绿灯亮着就往前冲，红灯亮起的一瞬间必须站住。',
    how: ['按住 / 空格：前进', '红灯时移动会被抓个正着'],
    accent: '#ff4d6d', glyph: '▲', category: 'reflex', aspect: 'landscape'
  },
  {
    id: 'quickdraw-duel', no: 5, title: 'QUICKDRAW', cn: '拔枪对决',
    tagline: '等它先动。谁先出手，谁就输。',
    how: ['出现 DRAW 时点击 / 空格', '抢跑直接判负'],
    accent: '#ffb347', glyph: '⚡', category: 'reflex', aspect: 'landscape'
  },
  {
    id: 'neon-lanes', no: 6, title: 'NEON LANES', cn: '霓虹音轨',
    tagline: '四条轨道落下光点，跟着节拍把它们点亮。',
    how: ['点击轨道 / D F J K', '漏掉三个音符就结束'],
    accent: '#4df0b0', glyph: '▮', category: 'reflex', aspect: 'landscape'
  },
  {
    id: 'stroop-rush', no: 7, title: 'STROOP RUSH', cn: '色彩骗局',
    tagline: '字面写着“红”，墨水却是蓝的。只相信颜色。',
    how: ['点击正确的颜色', '答错或超时扣一条命'],
    accent: '#ff7a59', glyph: '◐', category: 'reflex', aspect: 'landscape'
  },
  {
    id: 'odd-signal', no: 8, title: 'ODD SIGNAL', cn: '异类信号',
    tagline: '两张信号图一闪而过：它们相同，还是不同？',
    how: ['点击“相同”或“不同”', '犹豫也会扣时间'],
    accent: '#64d2ff', glyph: '≠', category: 'reflex', aspect: 'landscape'
  },
  {
    id: 'dodge-rain', no: 9, title: 'DODGE RAIN', cn: '躲避暴雨',
    tagline: '拖动那颗光点，让每一滴雨都永远差一点。',
    how: ['拖动 / WASD 移动', '被雨点击中一次就结束'],
    accent: '#9b8cff', glyph: '☂', category: 'reflex', aspect: 'landscape'
  },
  {
    id: 'perfect-pause', no: 10, title: 'PERFECT PAUSE', cn: '完美暂停',
    tagline: '扫描线来回掠过，绿区一次比一次窄。',
    how: ['点击 / 空格：暂停扫描', '停在绿区外会失去一颗心'],
    accent: '#ffd166', glyph: '▮', category: 'reflex', aspect: 'landscape'
  },
  {
    id: 'simon-echo', no: 11, title: 'SIMON ECHO', cn: '回声序列',
    tagline: '四盏灯依次亮起，用同样的顺序回应它们。',
    how: ['点击灯复述序列', '每过一轮就多一个音'],
    accent: '#4dd6ff', glyph: '◈', category: 'reflex', aspect: 'landscape'
  },
  {
    id: 'blink-watch', no: 12, title: 'BLINK WATCH', cn: '眨眼之间',
    tagline: '它睁开眼时立刻按下；闭上眼时，手不要动。',
    how: ['睁眼时点击 / 空格', '闭眼时出手会丢一颗心'],
    accent: '#b28dff', glyph: '◉', category: 'reflex', aspect: 'landscape'
  },
  {
    id: 'twitch-grid', no: 13, title: 'TWITCH GRID', cn: '闪烁网格',
    tagline: '亮起的格子只给你一瞬间。',
    how: ['点击发光的格子', '点错或超时都会失去一颗心'],
    accent: '#64d2ff', glyph: '▣', category: 'reflex', aspect: 'landscape'
  },
  {
    id: 'balance-beam', no: 14, title: 'BALANCE BEAM', cn: '平衡木',
    tagline: '风在推，球在滚，你要让两端都不落地。',
    how: ['按住左 / 右半屏：倾斜平衡木', '坚持 30 秒'],
    accent: '#ffc46a', glyph: '⚖', category: 'reflex', aspect: 'landscape'
  },
  {
    id: 'metronome', no: 15, title: 'METRONOME', cn: '节拍器',
    tagline: '摆锤每掠过中线一次，就敲一下。',
    how: ['摆锤过中线时点击 / 空格', '越准越快，三次失误结束'],
    accent: '#ff6ec7', glyph: '♪', category: 'reflex', aspect: 'landscape'
  },
  {
    id: 'pulse-jump', no: 16, title: 'PULSE JUMP', cn: '脉冲跳跃',
    tagline: '沿着发光轨道一直跑，跳过每一道脉冲。',
    how: ['点击 / 空格：跳跃', '撞上脉冲就结束'],
    accent: '#5ef2c0', glyph: '▲', category: 'reflex', aspect: 'landscape'
  },
  {
    id: 'orbit-breaker', no: 17, title: 'ORBIT BREAKER', cn: '环轨打砖',
    tagline: '球在环形竞技场里反弹，你的挡板绕着边缘转。',
    how: ['拖动 / A D：绕圈移动挡板', '打光所有环形砖块'],
    accent: '#4dd6ff', glyph: '◯', category: 'arcade', aspect: 'landscape'
  },
  {
    id: 'gravity-flip', no: 18, title: 'GRAVITY FLIP', cn: '重力翻转',
    tagline: '隧道有天花板，也有地板。点一下，世界就翻过来。',
    how: ['点击 / 空格：翻转重力', '躲开尖刺，收集光点'],
    accent: '#b28dff', glyph: '⇅', category: 'arcade', aspect: 'landscape'
  },
  {
    id: 'one-bullet', no: 19, title: 'ONE BULLET', cn: '一弹到底',
    tagline: '只有一发子弹，但它会在墙上弹八次。',
    how: ['拖动瞄准，松手开火', '一发打中所有目标'],
    accent: '#ffb347', glyph: '➤', category: 'arcade', aspect: 'landscape'
  },
  {
    id: 'reverse-invaders', no: 20, title: 'REVERSE INVADERS', cn: '反向入侵',
    tagline: '这次从天上下来的是你。',
    how: ['拖动左右移动，点击下冲', '躲开地面炮火，抵达底部'],
    accent: '#ff4d6d', glyph: '▼', category: 'arcade', aspect: 'landscape'
  },
  {
    id: 'asteroid-golf', no: 21, title: 'ASTEROID GOLF', cn: '引力高尔夫',
    tagline: '把彗星打进洞里，行星的引力会替你拐弯。',
    how: ['从彗星拖动：方向与力度', '每洞 5 杆，共 3 洞'],
    accent: '#64d2ff', glyph: '●', category: 'physics', aspect: 'landscape'
  },
  {
    id: 'shield-bubble', no: 22, title: 'SHIELD BUBBLE', cn: '护盾泡泡',
    tagline: '护盾只能挡住一个方向，而陨石从四面八方来。',
    how: ['拖动 / A D：旋转护盾', '守住核心 45 秒'],
    accent: '#ff6ec7', glyph: '◔', category: 'arcade', aspect: 'landscape'
  },
  {
    id: 'chain-pop', no: 23, title: 'CHAIN POP', cn: '连锁消消',
    tagline: '三个同色连在一起，就能炸出一整片。',
    how: ['点击 3 个以上相连的同色球', '60 秒内拿到最高分'],
    accent: '#ffd166', glyph: '●', category: 'puzzle', aspect: 'landscape'
  },
  {
    id: 'drone-herder', no: 24, title: 'DRONE HERDER', cn: '无人机牧人',
    tagline: '你没有武器，只有一个把无人机推开的力场。',
    how: ['拖动：移动斥力场', '把 6 架无人机赶进围栏'],
    accent: '#5ef2c0', glyph: '⌁', category: 'physics', aspect: 'landscape'
  },
  {
    id: 'hook-swing', no: 25, title: 'HOOK SWING', cn: '钩索飞荡',
    tagline: '抓住上方的锚点，把自己甩过深渊。',
    how: ['按住：发射钩索', '松开：飞出去'],
    accent: '#4dd6ff', glyph: '⌁', category: 'arcade', aspect: 'landscape'
  },
  {
    id: 'wall-jumper', no: 26, title: 'WALL JUMPER', cn: '蹬墙者',
    tagline: '左右墙之间，只有不断向上。',
    how: ['点击左 / 右半屏：蹬墙跳', '躲开尖刺，爬得越高越好'],
    accent: '#b28dff', glyph: '╱', category: 'arcade', aspect: 'landscape'
  },
  {
    id: 'bullet-time', no: 27, title: 'BULLET TIME', cn: '子弹时间',
    tagline: '你不动，世界就慢下来；你一走，子弹就追上来。',
    how: ['拖动 / WASD 移动', '坚持 45 秒'],
    accent: '#64d2ff', glyph: '◷', category: 'arcade', aspect: 'landscape'
  },
  {
    id: 'phase-dash', no: 28, title: 'PHASE DASH', cn: '相位冲刺',
    tagline: '按住让自己虚化，穿过一切障碍——但能量会耗尽。',
    how: ['按住 / 空格：相位化', '躲开实心障碍，收集光点'],
    accent: '#9b8cff', glyph: '◌', category: 'arcade', aspect: 'landscape'
  },
  {
    id: 'tunnel-run', no: 29, title: 'TUNNEL RUN', cn: '隧道穿梭',
    tagline: '隧道在收缩，拖动飞船留在中间。',
    how: ['拖动 / W S：上下移动', '撞墙就结束'],
    accent: '#4df0b0', glyph: '◍', category: 'arcade', aspect: 'landscape'
  },
  {
    id: 'space-cleaner', no: 30, title: 'SPACE CLEANER', cn: '太空清洁工',
    tagline: '把漂浮的碎片吸进回收环，别撞上它们。',
    how: ['拖动移动，按住牵引碎片', '60 秒内回收尽可能多的碎片'],
    accent: '#5ef2c0', glyph: '◎', category: 'arcade', aspect: 'landscape'
  },
  {
    id: 'laser-grid', no: 31, title: 'LASER GRID', cn: '激光网格',
    tagline: '激光在网格里来回扫，找到出口。',
    how: ['拖动 / WASD 移动', '碰到激光会回到起点'],
    accent: '#ff4d6d', glyph: '╱', category: 'arcade', aspect: 'landscape'
  },
  {
    id: 'turret-swap', no: 32, title: 'TURRET SWAP', cn: '炮塔转向',
    tagline: '炮塔只会朝一个方向开火，转它。',
    how: ['点击 / 空格：旋转 90°', '别让无人机靠近核心'],
    accent: '#ffd166', glyph: '⌖', category: 'arcade', aspect: 'landscape'
  },
  {
    id: 'lights-out', no: 33, title: 'LIGHTS OUT', cn: '关灯',
    tagline: '每按下一格，十字形的五盏灯会一起翻转。',
    how: ['点击灯格：翻转十字五格', '20 步内让整块电路熄灭'],
    accent: '#ffd166', glyph: '◍', category: 'puzzle', aspect: 'square'
  },
  {
    id: 'fifteen', no: 34, title: 'FIFTEEN', cn: '十五滑块',
    tagline: '把 1 到 15 推回原位，空格是唯一的入口。',
    how: ['点击空格旁的数字', '按顺序排好 1—15'],
    accent: '#64d2ff', glyph: '▦', category: 'puzzle', aspect: 'square'
  },
  {
    id: 'color-flood', no: 35, title: 'COLOR FLOOD', cn: '色彩泛滥',
    tagline: '从左上角开始，用有限步数把整块画布染成一种颜色。',
    how: ['点击底部颜色：吞并相连区域', '28 步内统一颜色'],
    accent: '#ff7a59', glyph: '◈', category: 'puzzle', aspect: 'square'
  },
  {
    id: 'ice-slide', no: 36, title: 'ICE SLIDE', cn: '冰面滑行',
    tagline: '冰面没有刹车，撞上墙才会停下来。',
    how: ['滑动 / 方向键 / 屏幕按钮', '吃光宝石，再停在绿色出口'],
    accent: '#64d2ff', glyph: '❄', category: 'puzzle', aspect: 'square'
  },
  {
    id: 'pipe-rotate', no: 37, title: 'PIPE ROTATE', cn: '转接管道',
    tagline: '旋转管道，让信号从左边流到右边。',
    how: ['点击管道：顺时针旋转 90°', '把起点和终点接通'],
    accent: '#5ef2c0', glyph: '╋', category: 'puzzle', aspect: 'square'
  },
  {
    id: 'laser-path', no: 38, title: 'LASER PATH', cn: '光路',
    tagline: '转动镜子，让一束光点亮所有晶体。',
    how: ['点击镜子：翻转 90°', '让光束击中所有目标'],
    accent: '#ff6ec7', glyph: '╱', category: 'puzzle', aspect: 'square'
  },
  {
    id: 'gravity-maze', no: 39, title: 'GRAVITY MAZE', cn: '重力迷宫',
    tagline: '你不能控制球，只能控制重力。',
    how: ['点击方向 / 滑动：旋转重力', '收集全部钥匙，抵达出口'],
    accent: '#b28dff', glyph: '↓', category: 'puzzle', aspect: 'square'
  },
  {
    id: 'black-hole-keep', no: 40, title: 'BLACK HOLE KEEP', cn: '黑洞守望',
    tagline: '握住反向推进器，别让黑洞把你吞掉。',
    how: ['按住推进器：朝远离手指的方向移动', '收集光球，活过 45 秒'],
    accent: '#b28dff', glyph: '◉', category: 'arcade', aspect: 'landscape'
  },
  {
    id: 'ricochet-arena', no: 41, title: 'RICOCHET ARENA', cn: '弹射竞技场',
    tagline: '你的子弹会在墙上拐弯，也会拐回来找你。',
    how: ['拖动瞄准，松手开火', '清掉所有波次，小心跳弹'],
    accent: '#ffb347', glyph: '⟲', category: 'arcade', aspect: 'landscape'
  },
  {
    id: 'minesweeper-mini', no: 42, title: 'MINESWEEPER', cn: '扫雷',
    tagline: '8×8 的雷区，第一次点击永远安全。',
    how: ['点击翻开，旗标模式插旗', '翻完所有安全格'],
    accent: '#64d2ff', glyph: '✹', category: 'puzzle', aspect: 'square'
  },
  {
    id: 'nonogram-mini', no: 43, title: 'NONOGRAM', cn: '数织',
    tagline: '数字是线索，方格是答案。',
    how: ['点击填充，旗标模式标记 ×', '按行列线索还原图案'],
    accent: '#ffd166', glyph: '▤', category: 'puzzle', aspect: 'square'
  },
  {
    id: 'connect-four', no: 44, title: 'CONNECT FOUR', cn: '四子棋',
    tagline: '把四枚同色棋子连成一线，别让 AI 先做到。',
    how: ['点击一列：落子', '赢下 5 局通关'],
    accent: '#ff6b6b', glyph: '◍', category: 'strategy', aspect: 'square'
  },
  {
    id: 'mastermind', no: 45, title: 'MASTERMIND', cn: '猜色',
    tagline: '八次机会，用反馈逼近四位密码。',
    how: ['选颜色放入四个槽位', '看准 ● 与 ○ 的反馈'],
    accent: '#9b8cff', glyph: '◉', category: 'puzzle', aspect: 'square'
  },
  {
    id: 'nim-match', no: 46, title: 'NIM', cn: '取火柴',
    tagline: '三堆火柴，最后拿的人赢。你能赢过它吗？',
    how: ['点一堆，再拿 1—3 根', '拿到最后一根获胜'],
    accent: '#ffb347', glyph: '||||', category: 'strategy', aspect: 'square'
  },
  {
    id: 'hanoi', no: 47, title: 'HANOI', cn: '汉诺塔',
    tagline: '把五枚圆盘全部搬到最右边。',
    how: ['点击柱子拿起 / 放下', '大盘不能压在小盘上'],
    accent: '#5ef2c0', glyph: '≋', category: 'puzzle', aspect: 'square'
  },
  {
    id: 'rush-hour', no: 48, title: 'RUSH HOUR', cn: '堵车突围',
    tagline: '红色小车要出去，但每一辆车都挡着路。',
    how: ['拖动 / 点击车辆：沿方向滑动', '把红车开到右侧出口'],
    accent: '#ff6b6b', glyph: '▭', category: 'puzzle', aspect: 'square'
  },
  {
    id: 'water-sort', no: 49, title: 'WATER SORT', cn: '倒水排序',
    tagline: '把混在一起的颜色，倒回各自的管子里。',
    how: ['点击源水管，再点目标管', '同色才能倒在一起'],
    accent: '#64d2ff', glyph: '▮', category: 'puzzle', aspect: 'square'
  },
  {
    id: 'stack-tower', no: 50, title: 'STACK TOWER', cn: '叠塔',
    tagline: '每一块都要落在上一块上，偏一点就少一截。',
    how: ['点击 / 空格：落块', '完美对齐会保留宽度'],
    accent: '#ffd166', glyph: '▤', category: 'arcade', aspect: 'landscape'
  },
  {
    id: 'slingshot-castle', no: 51, title: 'SLINGSHOT CASTLE', cn: '弹弓城堡',
    tagline: '五颗石头，一座城堡，全部推倒。',
    how: ['向后拖动瞄准，松手发射', '把城堡打出平台'],
    accent: '#ffb347', glyph: '◔', category: 'physics', aspect: 'landscape'
  },
  {
    id: 'pendulum-painter', no: 52, title: 'PENDULUM PAINTER', cn: '摆锤画家',
    tagline: '让摆锤上的颜料，落在它该落的地方。',
    how: ['点击：释放颜料', '覆盖 60% 画布或所有目标'],
    accent: '#ff6ec7', glyph: '◌', category: 'physics', aspect: 'landscape'
  },
  {
    id: 'domino-run', no: 53, title: 'DOMINO RUN', cn: '多米诺',
    tagline: '用有限的多米诺骨牌，推倒最远的目标。',
    how: ['点击放置骨牌', '按 PUSH 推倒第一块'],
    accent: '#ffd166', glyph: '▥', category: 'physics', aspect: 'landscape'
  },
  {
    id: 'chain-reaction', no: 54, title: 'CHAIN REACTION', cn: '连锁机关',
    tagline: '按对的顺序拨动机关，让整条链子跑起来。',
    how: ['按轨迹顺序点击机关', '点错会重来，5 次失误结束'],
    accent: '#5ef2c0', glyph: '⚙', category: 'puzzle', aspect: 'landscape'
  },
  {
    id: 'gravity-paint', no: 55, title: 'GRAVITY PAINT', cn: '重力涂鸦',
    tagline: '拖动引力井，让彩球把画布涂满。',
    how: ['按住 / 拖动：制造引力', '45 秒内覆盖 60%'],
    accent: '#9b8cff', glyph: '◉', category: 'physics', aspect: 'landscape'
  },
  {
    id: 'magnetic-sand', no: 56, title: 'MAGNETIC SAND', cn: '磁力沙',
    tagline: '沙子在往下掉，你只有一块磁铁。',
    how: ['拖动磁铁，把沙子引进杯子', '别让它掉进排水口'],
    accent: '#ffc46a', glyph: '⌁', category: 'physics', aspect: 'landscape'
  },
  {
    id: 'balloon-crate', no: 57, title: 'BALLOON CRATE', cn: '气球空投',
    tagline: '戳破气球，让箱子落在靶心。',
    how: ['点击气球：减少升力', '5 次空投，越准分越高'],
    accent: '#ff6ec7', glyph: '○', category: 'physics', aspect: 'landscape'
  },
  {
    id: 'reversi-mini', no: 98, title: 'REVERSI', cn: '黑白棋',
    tagline: '把对手的颜色翻成自己的，最后棋子多的赢。',
    how: ['点击虚线圈：落子', '夹住对方棋子即可翻面'],
    accent: '#5ef2c0', glyph: '●', category: 'strategy', aspect: 'square'
  },
  {
    id: 'bomb-defuse', no: 99, title: 'BOMB DEFUSE', cn: '拆弹',
    tagline: '线索指向唯一安全的那根线。',
    how: ['读线索，点击要剪的线', '剪错或超时会失去一颗心'],
    accent: '#ff4d6d', glyph: '✂', category: 'puzzle', aspect: 'square'
  },
  {
    id: 'cipher', no: 100, title: 'CIPHER', cn: '密码信',
    tagline: '密文里藏着什么？一个字母一个字母地拆开它。',
    how: ['点密文 / NEXT，再点明文字母', '三次错误结束'],
    accent: '#ffd166', glyph: '✉', category: 'word', aspect: 'square'
  },
  {
    id: 'sand-fall', no: 101, title: 'SAND FALL', cn: '流沙寻宝',
    tagline: '沙子在流动，宝物就埋在下面。',
    how: ['按住拖动：挖开沙层', '找齐 3 件宝物'],
    accent: '#ffc46a', glyph: '◈', category: 'physics', aspect: 'landscape'
  },
  {
    id: 'math-sprint', no: 58, title: 'MATH SPRINT', cn: '算术冲刺',
    tagline: '60 秒，能算对多少道？',
    how: ['点击正确答案', '答错扣 3 秒'],
    accent: '#64d2ff', glyph: '±', category: 'puzzle', aspect: 'square'
  },
  {
    id: 'twenty-four', no: 59, title: 'TWENTY FOUR', cn: '算 24',
    tagline: '四个数字，加减乘除，凑出 24。',
    how: ['点数字和运算符组合', '每个数字只能用一次'],
    accent: '#ffd166', glyph: '24', category: 'puzzle', aspect: 'square'
  },
  {
    id: 'higher-lower', no: 60, title: 'HIGHER LOWER', cn: '猜数字',
    tagline: '1 到 100，八次机会。',
    how: ['调整数字并点击 GUESS', '根据更高 / 更低缩小范围'],
    accent: '#5ef2c0', glyph: '↕', category: 'puzzle', aspect: 'square'
  },
  {
    id: 'word-rain', no: 61, title: 'WORD RAIN', cn: '单词雨',
    tagline: '单词不断落下，按字母顺序点掉它们。',
    how: ['按字母顺序点击单词', '点错或落地扣命'],
    accent: '#4df0b0', glyph: 'A', category: 'word', aspect: 'landscape'
  },
  {
    id: 'word-chain', no: 62, title: 'WORD CHAIN', cn: '接龙',
    tagline: '下一个词，必须从上一个词的最后一个字母开始。',
    how: ['从三个词中选出能接上的那个', '选错或超时结束'],
    accent: '#9b8cff', glyph: '→', category: 'word', aspect: 'square'
  },
  {
    id: 'emoji-riddle', no: 63, title: 'EMOJI RIDDLE', cn: '看图猜词',
    tagline: '几个 emoji，藏着一个答案。',
    how: ['看 emoji，点四个选项之一', '共十题'],
    accent: '#ffd166', glyph: '☺', category: 'word', aspect: 'square'
  },
  {
    id: 'odd-one-out', no: 64, title: 'ODD ONE OUT', cn: '找不同',
    tagline: '一堆相同符号里，有一个不一样。',
    how: ['找出不同的那个', '点错扣命，每格 5 秒'],
    accent: '#64d2ff', glyph: '⌕', category: 'reflex', aspect: 'square'
  },
  {
    id: 'count-flash', no: 65, title: 'COUNT FLASH', cn: '数一数',
    tagline: '一眨眼的光点，你到底看清了几个？',
    how: ['看清闪过的光点数量', '从四个数字里选'],
    accent: '#ff6ec7', glyph: '•', category: 'reflex', aspect: 'square'
  },
  {
    id: 'sequence-next', no: 66, title: 'SEQUENCE NEXT', cn: '下一项',
    tagline: '找出数字之间的规律。',
    how: ['观察数列，选择下一项', '答错扣命'],
    accent: '#ffc46a', glyph: '…', category: 'puzzle', aspect: 'square'
  },
  {
    id: 'peg-solitaire', no: 67, title: 'PEG SOLITAIRE', cn: '孔明棋',
    tagline: '跳过一个棋子，最后只留一个。',
    how: ['点棋子，再点合法落点', '跳过相邻棋子将其移除'],
    accent: '#5ef2c0', glyph: '◉', category: 'puzzle', aspect: 'square'
  },
  {
    id: 'card-pairs', no: 68, title: 'CARD PAIRS', cn: '记忆翻牌',
    tagline: '八对图案，记住它们的位置。',
    how: ['点两张牌翻开', '配对成功会留在场上'],
    accent: '#9b8cff', glyph: '▧', category: 'puzzle', aspect: 'square'
  },
  {
    id: 'shadow-match', no: 69, title: 'SHADOW MATCH', cn: '影子配对',
    tagline: '哪一个轮廓，和影子完全一样？',
    how: ['观察影子，点出对应的形状', '十轮，五秒一轮'],
    accent: '#64d2ff', glyph: '◐', category: 'reflex', aspect: 'square'
  },
  {
    id: 'tower-defense', no: 70, title: 'TOWER DEFENSE', cn: '微型塔防',
    tagline: '三个炮位，五波敌人。',
    how: ['点炮位建造或升级', '别让敌人走到核心'],
    accent: '#5ef2c0', glyph: '⌂', category: 'strategy', aspect: 'landscape'
  },
  {
    id: 'auto-battler', no: 71, title: 'AUTO BATTLER', cn: '自走棋',
    tagline: '购买单位，观看它们自动战斗。',
    how: ['花金币购买单位', '利用克制关系赢下五局'],
    accent: '#ffb347', glyph: '⛨', category: 'strategy', aspect: 'landscape'
  },
  {
    id: 'territory-claim', no: 72, title: 'TERRITORY', cn: '领地争夺',
    tagline: '从角落开始，把颜色铺满棋盘。',
    how: ['点击相邻空格扩张', '60 秒内占领超过一半'],
    accent: '#ff6ec7', glyph: '▦', category: 'strategy', aspect: 'square'
  },
  {
    id: 'sumo-push', no: 73, title: 'SUMO PUSH', cn: '相扑推挤',
    tagline: '把对手推出圆环，先赢三局。',
    how: ['拖动蓄力，松手冲撞', '把 AI 撞出圆环'],
    accent: '#ffb347', glyph: '◉', category: 'physics', aspect: 'landscape'
  },
  {
    id: 'castle-siege', no: 74, title: 'CASTLE SIEGE', cn: '攻城',
    tagline: '十点资源，进攻还是防守？',
    how: ['分配攻防点数', '攻破对手城墙，守住自己的'],
    accent: '#ff6b6b', glyph: '♜', category: 'strategy', aspect: 'square'
  },
  {
    id: 'market-trader', no: 75, title: 'MARKET TRADER', cn: '低买高卖',
    tagline: '用 10 个交易日，让初始资金增值。',
    how: ['低价买入，高价卖出', '关注新闻对价格的影响'],
    accent: '#5ef2c0', glyph: '↗', category: 'strategy', aspect: 'square'
  },
  {
    id: 'ant-colony', no: 76, title: 'ANT COLONY', cn: '蚁群',
    tagline: '画出信息素，让蚂蚁找到食物。',
    how: ['拖动绘制气味路径', '60 秒内运回 12 份食物'],
    accent: '#ffc46a', glyph: '⌁', category: 'physics', aspect: 'landscape'
  },
  {
    id: 'zombie-siege', no: 77, title: 'ZOMBIE SIEGE', cn: '尸潮',
    tagline: '修墙、开枪，活过 60 秒。',
    how: ['点缺口修补', '拖动瞄准，点击射击'],
    accent: '#ff4d6d', glyph: '☠', category: 'strategy', aspect: 'landscape'
  },
  {
    id: 'diplomacy-dice', no: 78, title: 'DIPLOMACY DICE', cn: '骰子战争',
    tagline: '五个领地，一场骰子战争。',
    how: ['选自己的领地，再点相邻敌地', '骰子大的赢，占领四个'],
    accent: '#ffb347', glyph: '⚄', category: 'strategy', aspect: 'square'
  },
  {
    id: 'one-pixel', no: 79, title: 'ONE PIXEL', cn: '一个像素',
    tagline: '你只是一个像素，世界很大。',
    how: ['拖动 / WASD 移动', '跟着指南针找到目标'],
    accent: '#64d2ff', glyph: '·', category: 'weird', aspect: 'square'
  },
  {
    id: 'blind-draw', no: 80, title: 'BLIND DRAW', cn: '盲画',
    tagline: '看一眼，然后凭记忆画出来。',
    how: ['记住目标轮廓', '一次拖动画完，松手揭晓'],
    accent: '#9b8cff', glyph: '✎', category: 'weird', aspect: 'square'
  },
  {
    id: 'invisible-platformer', no: 81, title: 'INVISIBLE PLATFORMER', cn: '隐形平台',
    tagline: '跳起来，平台才会出现。',
    how: ['左右拖动移动，点击跳跃', '踩空会回到检查点'],
    accent: '#b28dff', glyph: '▤', category: 'weird', aspect: 'landscape'
  },
  {
    id: 'time-rewind', no: 82, title: 'TIME REWIND', cn: '时间倒流',
    tagline: '被追上了？倒回两秒前。',
    how: ['按住 REWIND / R 倒流', '躲开电锯，活过 45 秒'],
    accent: '#64d2ff', glyph: '↶', category: 'arcade', aspect: 'landscape'
  },
  {
    id: 'reverse-control', no: 83, title: 'REVERSE CONTROL', cn: '反向操控',
    tagline: '每隔几秒，方向就会倒过来。',
    how: ['收集光球，躲开红雷', '注意反向警告'],
    accent: '#ff6ec7', glyph: '⇄', category: 'arcade', aspect: 'landscape'
  },
  {
    id: 'gravity-garden', no: 84, title: 'GRAVITY GARDEN', cn: '引力花园',
    tagline: '让藤蔓绕过岩石，抵达太阳。',
    how: ['拖动弯曲藤蔓', '躲开岩石，抵达太阳'],
    accent: '#5ef2c0', glyph: '✿', category: 'weird', aspect: 'square'
  },
  {
    id: 'feedback-loop', no: 85, title: 'FEEDBACK LOOP', cn: '反馈回路',
    tagline: '把频率调到和目标重合。',
    how: ['拖动滑块调整频率', '点 CONFIRM 提交'],
    accent: '#ffd166', glyph: '∿', category: 'weird', aspect: 'square'
  },
  {
    id: 'sound-maze', no: 86, title: 'SOUND MAZE', cn: '声音迷宫',
    tagline: '看不见墙，但能听见它们。',
    how: ['拖动 / 方向键移动', '根据立体声寻找出口'],
    accent: '#4dd6ff', glyph: '♪', category: 'weird', aspect: 'square'
  },
  {
    id: 'one-button-boss', no: 87, title: 'ONE BUTTON BOSS', cn: '一键 Boss',
    tagline: '攻击、闪避、格挡，都只有一个按钮。',
    how: ['看提示，点对动作', '打掉三个阶段'],
    accent: '#ff4d6d', glyph: '☠', category: 'arcade', aspect: 'landscape'
  },
  {
    id: 'spinning-plates', no: 88, title: 'SPINNING PLATES', cn: '转盘子',
    tagline: '五个盘子，一个都不能停。',
    how: ['点击盘子重新旋转', '撑过 45 秒'],
    accent: '#ffc46a', glyph: '◎', category: 'reflex', aspect: 'landscape'
  },
  {
    id: 'thermal-keep', no: 89, title: 'THERMAL KEEP', cn: '恒温',
    tagline: '别让反应堆冷掉，也别让它过热。',
    how: ['按住加热 / 冷却', '让指针留在绿区 60 秒'],
    accent: '#ff6b6b', glyph: '◍', category: 'arcade', aspect: 'landscape'
  },
  {
    id: 'word-snake', no: 90, title: 'WORD SNAKE', cn: '单词蛇',
    tagline: '吃字母，按顺序拼出目标词。',
    how: ['滑动转向，吃掉字母', '拼完整词得分，吃错扣命'],
    accent: '#4df0b0', glyph: 'S', category: 'word', aspect: 'landscape'
  },
  {
    id: 'kitchen-rush', no: 91, title: 'KITCHEN RUSH', cn: '厨房冲刺',
    tagline: '订单来了，按配料装盘。',
    how: ['点配料装满托盘', '点 SERVE 出餐，别超时'],
    accent: '#ffd166', glyph: '♨', category: 'strategy', aspect: 'landscape'
  },
  {
    id: 'pattern-lock', no: 92, title: 'PATTERN LOCK', cn: '图案锁',
    tagline: '看一眼，然后一笔连出同样的图案。',
    how: ['记住闪过的点阵路径', '拖动按顺序连接'],
    accent: '#9b8cff', glyph: '⠿', category: 'reflex', aspect: 'square'
  },
  {
    id: 'one-line', no: 93, title: 'ONE LINE', cn: '一笔画',
    tagline: '一笔走完所有边，不能抬笔。',
    how: ['从任意点开始拖动', '每条边只能走一次'],
    accent: '#5ef2c0', glyph: '∿', category: 'puzzle', aspect: 'square'
  },
  {
    id: 'color-switch', no: 94, title: 'COLOR SWITCH', cn: '换色',
    tagline: '颜色对了才能穿过光门。',
    how: ['点击切换青 / 品红', '匹配光门颜色，跑得更远'],
    accent: '#ff6ec7', glyph: '◐', category: 'arcade', aspect: 'landscape'
  },
  {
    id: 'orbit-run', no: 95, title: 'ORBIT RUN', cn: '环轨奔跑',
    tagline: '沿着圆环奔跑，跳过缺口。',
    how: ['点击跳跃', '完成更多圈数'],
    accent: '#64d2ff', glyph: '◯', category: 'arcade', aspect: 'landscape'
  },
  {
    id: 'battleship-mini', no: 96, title: 'BATTLESHIP', cn: '海战棋',
    tagline: '六乘六的海域，藏着三艘船。',
    how: ['点击格子开火', '20 发内击沉全部'],
    accent: '#4dd6ff', glyph: '▦', category: 'puzzle', aspect: 'square'
  },
  {
    id: 'dots-and-boxes', no: 97, title: 'DOTS & BOXES', cn: '点格棋',
    tagline: '画线围格，格子多的人赢。',
    how: ['点击两点之间画线', '围住第四边即可占格'],
    accent: '#ffc46a', glyph: '▢', category: 'strategy', aspect: 'square'
  }
];
