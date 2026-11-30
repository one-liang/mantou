import { createRouter, createWebHashHistory } from 'vue-router'
import LibraryView from './views/LibraryView.vue'

// 用 #/ 開頭的網址：GitHub Pages 沒辦法設定「所有路徑都回 index.html」，
// hash 模式重新整理也不會 404
export const router = createRouter({
  history: createWebHashHistory(),
  routes: [
    { path: '/', name: 'library', component: LibraryView },
    { path: '/read/:bookId', name: 'reader', component: () => import('./views/ReaderView.vue'), props: true },
    { path: '/:pathMatch(.*)*', redirect: '/' },
  ],
})
