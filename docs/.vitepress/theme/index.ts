import DefaultTheme from 'vitepress/theme';
import './custom.css';
import ReferenceTable from './components/ReferenceTable.vue';
import Stats from './components/Stats.vue';

export default {
  extends: DefaultTheme,
  enhanceApp({ app }) {
    app.component('ReferenceTable', ReferenceTable);
    app.component('Stats', Stats);
  },
};
