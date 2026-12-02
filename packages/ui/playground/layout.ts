import { createApp } from 'vue';
import { bindAppearance } from '../src/composables/useAppearance';
import Layout from './Layout.vue';
import './style.css';

bindAppearance();
createApp(Layout).mount('#app');
