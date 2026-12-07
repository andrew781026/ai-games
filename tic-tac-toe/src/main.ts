import { createApp } from 'vue'
import './style.css'
import App from './App.vue'
import './settings'
import { initMusic } from './game/music'

initMusic()

createApp(App).mount('#app')
