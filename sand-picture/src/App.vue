<script setup lang="ts">
import { computed } from 'vue'
import { useGame } from './composables/useGame'
import { COLORS } from './game/logic'
import { settings } from './game/sound'
import SandPicture from './components/SandPicture.vue'
import Pail from './components/Pail.vue'

const {
  progress, game, round, extraUsed, total, left, shakeLine, pictureName,
  won, stuck, busy,
  tap, addSlot, restart, go, onDrain,
} = useGame()

/** How many waiting buckets to draw behind the front one. */
const PEEK = 2

const status = computed(() => {
  if (won.value) return '沙畫接完了！'
  if (stuck.value) return '格子都滿了，沒有桶子接得到沙'
  if (game.value.slots.every((s) => s)) return '格子滿了，等桶子裝滿離開'
  if (left.value === total.value && !busy.value) return '點下面一排最前面的桶子，讓它去接同顏色的沙'
  return '沙會從畫的最下面流進同顏色的桶子'
})

const slotLabel = (i: number) => {
  const b = game.value.slots[i]
  return b ? `格子 ${i + 1}：${COLORS[b.color].name}桶子，還要 ${b.size - b.got}` : `格子 ${i + 1}：空`
}
const lineLabel = (i: number) => {
  const front = game.value.queues[i][0]
  return front ? `第 ${i + 1} 排：${COLORS[front.color].name}桶子，要 ${front.size}` : `第 ${i + 1} 排：沒有桶子了`
}
</script>

<template>
  <main class="app">
    <header class="top">
      <h1><span class="a">沙畫</span><span class="b">接桶子</span></h1>
      <div class="toggles">
        <button
          class="icon"
          :aria-pressed="settings.sound"
          :aria-label="settings.sound ? '關閉聲音' : '開啟聲音'"
          @click="settings.sound = !settings.sound"
        >{{ settings.sound ? '🔊' : '🔇' }}</button>
      </div>
    </header>
    <p class="sub">點下面的桶子，接住同顏色的沙，把整幅畫接完</p>

    <nav class="bar" aria-label="關卡">
      <button class="arrow" aria-label="上一關" :disabled="progress.level <= 1" @click="go(progress.level - 1)">‹</button>
      <div class="level">
        <strong data-testid="level">第 {{ progress.level }} 關</strong>
        <small>{{ pictureName }}</small>
      </div>
      <button
        class="arrow"
        aria-label="下一關"
        :disabled="progress.level >= progress.unlocked"
        @click="go(progress.level + 1)"
      >›</button>
      <div class="meter grow" role="progressbar" aria-label="接到的沙" :aria-valuemax="total" :aria-valuenow="total - left">
        <span :style="{ width: `${((total - left) / total) * 100}%` }" />
      </div>
    </nav>

    <section class="play" :data-busy="busy ? '' : undefined">
      <SandPicture :game="game" :round="round" :left="left" :on-drain="onDrain" />

      <div class="slots" :style="{ '--n': game.slots.length }">
        <div
          v-for="(b, i) in game.slots"
          :key="i"
          class="slot"
          :class="{ empty: !b }"
          role="group"
          :aria-label="slotLabel(i)"
          data-testid="slot"
        >
          <Pail v-if="b" :key="b.id" :color="b.color" :size="b.size" :got="b.got" class="arrive" />
        </div>
      </div>
    </section>

    <p class="status" :class="{ warn: stuck }" aria-live="polite">{{ status }}</p>

    <div class="lines" :style="{ '--n': game.queues.length }">
      <div v-for="(q, i) in game.queues" :key="i" class="line" :class="{ shake: shakeLine === i }">
        <button class="front" :aria-label="lineLabel(i)" :disabled="!q.length || won" data-testid="line" @click="tap(i)">
          <Pail v-if="q[0]" :key="q[0].id" :color="q[0].color" :size="q[0].size" :got="0" class="arrive" />
          <span v-else class="none">✓</span>
        </button>
        <div class="behind" aria-hidden="true">
          <Pail v-for="b in q.slice(1, 1 + PEEK)" :key="b.id" :color="b.color" :size="b.size" :got="0" small />
          <span v-if="q.length > 1 + PEEK" class="more">+{{ q.length - 1 - PEEK }}</span>
        </div>
      </div>
    </div>

    <div class="controls">
      <button @click="restart"><span aria-hidden="true">↻</span> 重來</button>
      <button :disabled="extraUsed || won" title="每關可以加一次" @click="addSlot">
        <span aria-hidden="true">＋</span> 多一個格子
      </button>
    </div>

    <Transition name="pop">
      <div v-if="won && !busy" class="overlay">
        <div class="card" role="dialog" aria-modal="true" aria-labelledby="end-title">
          <div class="burst" aria-hidden="true"><i v-for="n in 14" :key="n" :style="{ '--n': n }" /></div>
          <h2 id="end-title">過關！</h2>
          <p>「{{ pictureName }}」的沙全部接完了</p>
          <div class="card-buttons">
            <button class="ghost" @click="restart">再玩一次</button>
            <button class="primary" autofocus @click="go(progress.level + 1)">下一關 →</button>
          </div>
        </div>
      </div>
      <div v-else-if="stuck" class="overlay">
        <div class="card" role="dialog" aria-modal="true" aria-labelledby="end-title">
          <h2 id="end-title">卡住了！</h2>
          <p>格子裡的桶子都接不到沙了</p>
          <div class="card-buttons">
            <button v-if="!extraUsed" class="ghost" @click="addSlot">＋ 多一個格子</button>
            <button class="primary" autofocus @click="restart">重來</button>
          </div>
        </div>
      </div>
    </Transition>
  </main>
</template>

<style scoped>
.app {
  max-width: 520px;
  margin: 0 auto;
  padding: 12px 12px 20px;
  text-align: center;
}
h1 .a {
  background: linear-gradient(90deg, #ff5a4e, #ffd23f, #4cc46a, #3f86f2, #a77cf2);
  -webkit-background-clip: text;
  background-clip: text;
  color: transparent;
}
h1 .b { color: var(--ink-bucket); }

.meter {
  height: 8px;
  margin-right: 8px;
  border-radius: 4px;
  background: var(--track);
  overflow: hidden;
}
.meter span {
  display: block;
  height: 100%;
  border-radius: 4px;
  background: linear-gradient(90deg, #ffd23f, #ff9a2e);
  transition: width .1s linear;
}

.slots {
  display: grid;
  grid-template-columns: repeat(var(--n), 1fr);
  width: min(288px, 100%);
  margin: 0 auto;
  padding: 6px 0;
  border-radius: 0 0 16px 16px;
  background: var(--tray);
}
.slot {
  display: grid;
  place-items: center;
  height: 58px;
}
.slot.empty::before {
  content: '';
  width: 38px;
  height: 40px;
  margin-top: 10px;
  border: 2px dashed var(--slot-line);
  border-radius: 6px 6px 12px 12px;
}

.play { margin-top: 12px; }
.status { min-height: 1.5em; margin: 8px 0 6px; font-size: 15px; font-weight: 600; }
.status.warn { color: var(--warn); }

.lines {
  display: grid;
  grid-template-columns: repeat(var(--n), minmax(0, 92px));
  justify-content: center;
  gap: 12px;
}
.line { display: grid; justify-items: center; gap: 4px; }
.line.shake { animation: shake .36s ease; }
.front {
  width: 70px;
  height: 70px;
  padding: 0;
  border-radius: 18px;
  display: grid;
  place-items: center;
}
.front:not(:disabled):hover { transform: translateY(-2px); }
.none { font-size: 22px; color: var(--ink-soft); }
.behind {
  display: grid;
  justify-items: center;
  gap: 0;
  opacity: .75;
}
.behind > * + * { margin-top: -10px; }
.behind > .more { margin-top: 0; }
.more { font-size: 13px; color: var(--ink-soft); font-weight: 600; }

.controls { display: flex; justify-content: center; gap: 8px; margin-top: 10px; }
.controls button { padding: 8px 13px; font-size: 15px; }

.arrive { animation: arrive .3s var(--spring) both; }
@keyframes arrive { from { transform: translateY(16px) scale(.7); opacity: 0; } }
@keyframes shake {
  20%, 60% { transform: translateX(-5px); }
  40%, 80% { transform: translateX(5px); }
}

.overlay {
  position: fixed;
  inset: 0;
  display: grid;
  place-items: center;
  padding: 20px;
  background: rgb(40 25 10 / .35);
  backdrop-filter: blur(2px);
  z-index: 10;
}
.card {
  position: relative;
  width: min(320px, 100%);
  padding: 28px 22px 22px;
  border-radius: 24px;
  background: var(--card);
  box-shadow: 0 6px 0 var(--card-shadow), 0 20px 50px rgb(0 0 0 / .2);
}
.card h2 { margin: 0; font-size: 34px; }
.card p { margin: 8px 0 20px; color: var(--ink-soft); }
.card-buttons { display: flex; gap: 10px; justify-content: center; }
.card-buttons button { padding: 10px 18px; }
.primary { background: var(--accent); color: #fff; box-shadow: 0 3px 0 var(--accent-shadow); }
.ghost { background: transparent; box-shadow: inset 0 0 0 2px var(--btn-shadow); }

.burst { position: absolute; left: 50%; top: 40px; }
.burst i {
  position: absolute;
  width: 8px;
  height: 8px;
  border-radius: 50%;
  background: hsl(calc(var(--n) * 26) 90% 62%);
  animation: fly .9s cubic-bezier(.2, .8, .3, 1) both;
  --a: calc(var(--n) * 25.7deg);
}
@keyframes fly {
  from { transform: rotate(var(--a)) translateX(0) scale(1.4); opacity: 1; }
  to { transform: rotate(var(--a)) translateX(130px) scale(.3); opacity: 0; }
}
.pop-enter-active { transition: opacity .25s; }
.pop-enter-active .card { transition: transform .4s var(--spring); }
.pop-enter-from { opacity: 0; }
.pop-enter-from .card { transform: scale(.7); }
.pop-leave-active { transition: opacity .15s; }
.pop-leave-to { opacity: 0; }
</style>
