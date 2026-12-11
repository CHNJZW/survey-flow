import { createApp } from 'vue';
import { createPinia } from 'pinia';
import ElementPlus from 'element-plus';
import 'element-plus/dist/index.css';
import './style.css';
import App from './App.vue';
import router from './router';

const app = createApp(App);

app.use(createPinia()); // 状态管理
app.use(router); // 路由
app.use(ElementPlus); // UI 组件库

app.mount('#app');