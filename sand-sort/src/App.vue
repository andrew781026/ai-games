<script setup lang="ts">
import { computed } from 'vue'
import { useGame } from './composables/useGame'
import { levelInfo } from './game/logic'
import { settings } from './game/sound'
import Board from './components/Board.vue'

const {
  progress, buckets, selected, pouring, hint, shake, message, extraUsed,
  moves, won, stuck, best,
  tap, undo, restart, addBucket, showHint, go,
} = useGame()

const celebrate = computed(() => won.value && !pouring.value)
const newBest = computed(() => celebrate.value && best.value === moves.value)

const status = computed(() => {
  if (message.value) return message.value
  if (won.value) return '全部分好了！'
  if (stuck.value) return '沒有可以倒的了，試試「復原」或「重來」'
  if (hint.value) return `提示：把第 ${hint.value.from + 1} 桶倒進第 ${hint.value.to + 1} 桶`
  if (selected.value !== null) return '要倒進哪一桶？'
  if (moves.value === 0) return '點一個桶子，再點另一個，把沙倒過去'
  return '同顏色的沙才能疊在一起'
})
</script>

<template>
  <main class="app">
    <header class="top">
      <h1><span class="t1">桶子</span><span class="t2">跟</span><span class="t3">顏色沙</span></h1>
      <div class="toggles">
        <button
          class="icon"
          :aria-pressed="settings.sound"
          :aria-label="settings.sound ? '關閉聲音' : '開啟聲音'"
          @click="settings.sound = !settings.sound"
        >{{ settings.sound ? '🔊' : '🔇' }}</button>
        <button
          class="icon marks"
          :aria-pressed="settings.marks"
          aria-label="顏色符號"
          title="在沙上顯示符號，方便分辨顏色"
          @click="settings.marks = !settings.marks"
        >▲●</button>
      </div>
    </header>
    <p class="sub">把同一種顏色的沙，倒進同一個桶子</p>

    <nav class="bar" aria-label="關卡">
      <button class="arrow" aria-label="上一關" :disabled="progress.level <= 1" @click="go(progress.level - 1)">‹</button>
      <div class="level">
        <strong data-testid="level">第 {{ progress.level }} 關</strong>
        <small>{{ levelInfo(progress.level).colors }} 種顏色</small>
      </div>
      <button
        class="arrow"
        aria-label="下一關"
        :disabled="progress.level >= progress.unlocked"
        @click="go(progress.level + 1)"
      >›</button>
      <span class="grow" />
      <span class="stat">步數 <b data-testid="moves">{{ moves }}</b></span>
      <span v-if="best !== undefined" class="stat">最佳 <b data-testid="best">{{ best }}</b></span>
    </nav>

    <p class="status" :class="{ warn: stuck || message }" aria-live="polite">{{ status }}</p>

    <Board
      :buckets="buckets"
      :selected="selected"
      :pouring="pouring"
      :hint="hint"
      :shake="shake"
      :show-marks="settings.marks"
      :locked="won"
      @tap="tap"
    />

    <div class="controls">
      <button :disabled="!moves || !!pouring || won" @click="undo"><span aria-hidden="true">↶</span> 復原</button>
      <button :disabled="!moves || won" @click="restart"><span aria-hidden="true">↻</span> 重來</button>
      <button :disabled="extraUsed || won" title="每關可以加一次" @click="addBucket">
        <span aria-hidden="true">＋</span> 加一個桶子
      </button>
      <button :disabled="won" @click="showHint"><span aria-hidden="true">💡</span> 提示</button>
    </div>

    <Transition name="pop">
      <div v-if="celebrate" class="overlay">
        <div class="card" role="dialog" aria-modal="true" aria-labelledby="win-title">
          <div class="burst" aria-hidden="true">
            <i v-for="n in 14" :key="n" :style="{ '--n': n }" />
          </div>
          <h2 id="win-title">過關！</h2>
          <p>用了 <b>{{ moves }}</b> 步<span v-if="newBest" class="record">・新紀錄！</span></p>
          <div class="card-buttons">
            <button class="ghost" @click="restart">再玩一次</button>
            <button class="primary" autofocus @click="go(progress.level + 1)">下一關 →</button>
          </div>
        </div>
      </div>
    </Transition>
  </main>
</template>

<style scoped>
.app {
  max-width: 560px;
  margin: 0 auto;
  padding: 12px 12px 20px;
  text-align: center;
}
.icon.marks { font-size: 10px; letter-spacing: -1px; }
.icon.marks[aria-pressed="false"] { opacity: .55; }
h1 span { display: inline-block; }
.t1 { color: var(--ink-bucket); }
.t2 { color: var(--ink-soft); font-size: .6em; margin: 0 .2em; }
.t3 {
  background: linear-gradient(90deg, #ff6f61, #ffc83d, #3fcf9a, #479cff, #9a74ff);
  -webkit-background-clip: text;
  background-clip: text;
  color: transparent;
}
.stat { padding-right: 8px; color: var(--ink-soft); font-size: 13px; white-space: nowrap; }
.stat b { color: var(--text); font-size: 15px; }

.status {
  min-height: 1.5em;
  margin: 8px 0 0;
  font-size: 15px;
  font-weight: 600;
}
.status.warn { color: var(--warn); }

.controls {
  display: flex;
  flex-wrap: wrap;
  justify-content: center;
  gap: 8px;
  margin-top: 2px;
}
.controls button { padding: 8px 13px; font-size: 15px; }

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
.card p b { color: var(--text); font-size: 20px; }
.record { color: #e0912a; font-weight: 700; }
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
