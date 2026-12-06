import DefaultTheme from 'vitepress/theme';
import { useData, withBase } from 'vitepress';
import { h } from 'vue';
import './codant.css';

const WebsiteLink = {
  setup() {
    const { lang } = useData();
    return () => {
      const english = lang.value === 'en';
      const href = withBase('/').replace(/docs\/$/, english ? 'en/' : '');
      return h('a', { class: 'codant-site-link', href, target: '_self' }, english ? 'Website ↗' : '官网 ↗');
    };
  },
};

export default {
  extends: DefaultTheme,
  Layout: () => h(DefaultTheme.Layout, null, {
    'nav-bar-content-after': () => h(WebsiteLink),
    'nav-screen-content-after': () => h(WebsiteLink),
  }),
};
