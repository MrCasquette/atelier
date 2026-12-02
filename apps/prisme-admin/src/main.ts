import { bindAppearance } from '@repo/ui/composables/useAppearance';
import { createApp } from 'vue';
import App from './App.vue';
import router from './router';
import './style.css';

// L'apparence et l'accent se posent avant le premier rendu.
bindAppearance();

createApp(App).use(router).mount('#app');
