import { Dialog, Notify, Quasar } from 'quasar';
import { createPinia } from 'pinia';
import { createApp } from 'vue';
import App from './App.vue';
import { router } from './router';
import 'quasar/src/css/index.sass';
import '@quasar/extras/material-icons/material-icons.css';
import './styles.css';

const app = createApp(App);

app.use(createPinia());
app.use(router);
app.use(Quasar, {
  config: {
    notify: {
      position: 'top',
      timeout: 2200,
      progress: true
    }
  },
  plugins: {
    Notify,
    Dialog
  }
});

app.mount('#app');
