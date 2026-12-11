import { createRouter, createWebHistory } from 'vue-router';

const router = createRouter({
  history: createWebHistory(),
  routes: [
    { path: '/', redirect: '/surveys' },
    {
      path: '/login',
      name: 'login',
      component: () => import('../views/LoginView.vue'),
      meta: { public: true },
    },
    {
      path: '/surveys',
      name: 'surveys',
      component: () => import('../views/SurveyListView.vue'),
    },
    {
      path: '/surveys/:id/design',
      name: 'survey-design',
      component: () => import('../views/SurveyDesignView.vue'),
    },
    {
      path: '/surveys/:id/stats',
      name: 'survey-stats',
      component: () => import('../views/StatsView.vue'),
    },
    {
      path: '/fill/:id',
      name: 'fill',
      component: () => import('../views/FillView.vue'),
      meta: { public: true },
    },
  ],
});

router.beforeEach((to) => {
  const token = localStorage.getItem('token');
  if (!to.meta.public && !token) {
    return { name: 'login' };
  }
  if (to.name === 'login' && token) {
    return { name: 'surveys' };
  }
  return true;
});

export default router;