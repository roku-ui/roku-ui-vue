import { createRouter, createWebHistory } from "vue-router";
import { pages } from "./nav";

export const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes: [
    { path: "/", component: () => import("./pages/HomePage.vue") },
    { path: "/reference/tokens", component: () => import("./pages/TokensPage.vue") },
    ...pages
      .filter((page) => page.file && page.to !== "/reference/tokens")
      .map((page) => ({
        path: page.to,
        component: () => import("./pages/DocPage.vue"),
        props: { file: page.file },
      })),
    { path: "/:rest(.*)*", component: () => import("./pages/MissingPage.vue") },
  ],
});
