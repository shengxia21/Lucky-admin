import HighLight from '@highlightjs/vue-plugin';
import { ElDialog } from 'element-plus';
import { createApp } from 'vue';
import VxeUIPlugin, { VxeUI } from 'vxe-pc-ui';
import VxeTablePlugin from 'vxe-table';
import 'virtual:uno.css';
import 'element-plus/theme-chalk/dark/css-vars.css';
import '@/assets/styles/index.scss';
import 'highlight.js/styles/atom-one-dark.css';
import 'highlight.js/lib/common';
import 'virtual:svg-icons-register';
import 'vxe-pc-ui/lib/style.css';
import 'vxe-table/lib/style.css';
import i18n from '@/lang/index';
import ElementIcons from '@/plugins/svgicon';
import App from './App.vue';
import directive from './directive';
import plugins from './plugins/index';
import './permission';
import router from './router';
import store from './store';

VxeUI.setConfig({
  zIndex: 999999
});

ElDialog.props.closeOnClickModal.default = false;

const app = createApp(App);

app.use(HighLight);
app.use(ElementIcons);
app.use(store);
app.use(router);
app.use(i18n);
app.use(VxeUIPlugin);
app.use(VxeTablePlugin);
app.use(plugins);
directive(app);

app.mount('#app');

// 路由与首屏组件就绪后再淡出启动动画，避免出现空白闪烁
const appLoader = document.getElementById('app-loader');
if (appLoader) {
  let loaderHidden = false;
  const hideAppLoader = () => {
    if (loaderHidden) {
      return;
    }
    loaderHidden = true;
    appLoader.classList.add('is-hidden');
    window.setTimeout(() => appLoader.remove(), 400);
  };
  // 兜底：路由或首屏资源异常时不阻塞用户进入系统
  const loaderFallback = window.setTimeout(hideAppLoader, 8000);
  router.isReady().finally(() => {
    window.clearTimeout(loaderFallback);
    window.requestAnimationFrame(hideAppLoader);
  });
}
