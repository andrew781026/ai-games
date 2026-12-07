<script setup lang="ts">
import { COLORS } from '../game/logic'

/** A bucket: shows its color, how full it is, and how much sand it still needs. */
defineProps<{ color: string; size: number; got: number; small?: boolean }>()
</script>

<template>
  <span class="pail" :class="{ small }" :style="{ '--c': COLORS[color].hex }">
    <span class="handle" />
    <span class="body">
      <span class="fill" :style="{ height: `${(got / size) * 100}%` }" />
      <span class="tint" />
      <b class="count">{{ size - got }}</b>
    </span>
    <span class="rim" />
  </span>
</template>

<style scoped>
.pail {
  --pw: 46px;
  --ph: 44px;
  position: relative;
  display: inline-block;
  width: var(--pw);
  height: calc(var(--ph) + 12px);
  padding-top: 12px;
  filter: drop-shadow(0 2px 0 var(--pail-shadow));
}
.pail.small { --pw: 34px; --ph: 30px; }
.handle {
  position: absolute;
  left: 16%;
  right: 16%;
  top: 0;
  height: 26px;
  border: 2.5px solid var(--handle);
  border-bottom: 0;
  border-radius: 50% 50% 0 0 / 90% 90% 0 0;
}
.small .handle { height: 20px; top: 2px; }
.body {
  position: relative;
  display: block;
  height: var(--ph);
  clip-path: polygon(0 0, 100% 0, 86% 100%, 14% 100%);
  background: var(--pail);
  overflow: hidden;
}
/* A see-through band of the bucket's color, so you can tell what it wants. */
.tint {
  position: absolute;
  inset: 0;
  background: var(--c);
  opacity: .38;
}
.fill {
  position: absolute;
  left: 0;
  right: 0;
  bottom: 0;
  background-color: var(--c);
  background-image:
    radial-gradient(rgb(255 255 255 / .45) .8px, transparent 1.4px),
    radial-gradient(rgb(0 0 0 / .16) .8px, transparent 1.4px);
  background-size: 6px 6px, 5px 5px;
  background-position: 0 0, 2px 3px;
  transition: height .08s linear;
}
.count {
  position: absolute;
  inset: 0;
  display: grid;
  place-items: center;
  font-size: 16px;
  color: #fff;
  text-shadow: 0 1px 2px rgb(0 0 0 / .45);
}
.small .count { font-size: 12px; }
.rim {
  position: absolute;
  left: -3px;
  right: -3px;
  top: 9px;
  height: 7px;
  border-radius: 4px;
  background: var(--c);
  box-shadow: inset 0 -2px 0 rgb(0 0 0 / .15);
}
</style>
