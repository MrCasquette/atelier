import { createApp } from 'vue';
import { bindAppearance } from '../src/composables/useAppearance';
import Catalog from './Catalog.vue';
import './style.css';

bindAppearance();
createApp(Catalog).mount('#app');
