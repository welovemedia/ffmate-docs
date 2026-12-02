<script setup>
import DefaultTheme from "vitepress/theme"
import { useRouter } from "vitepress"
import { nextTick, onMounted, onBeforeUnmount } from "vue"
import HeroDots from "./components/HeroDots.vue"

const { Layout } = DefaultTheme
const router = useRouter()

// Clicking "Get Started" animates into the first docs page: the hero title
// "FFmate" flies into the page heading while the rest of the page fades
// over. Browsers without view transitions, and visitors who prefer reduced
// motion, get the normal page change.
const TARGET = "/docs/what-is-ffmate"
const NAME = "ff-title"

function onClick(e) {
  const link = e.target.closest?.(".VPHero .actions a")
  if (!link || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return
  const url = new URL(link.href)
  if (url.origin !== location.origin || url.pathname.replace(/\.html$/, "") !== TARGET) return
  if (!document.startViewTransition || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return

  e.preventDefault() // the VitePress router skips clicks that are already handled
  const title = document.querySelector(".VPHero .name")
  if (title) title.style.viewTransitionName = NAME
  document.documentElement.classList.add("ff-get-started")

  const transition = document.startViewTransition(async () => {
    await router.go(url.pathname + url.hash)
    await nextTick()
    const heading = document.querySelector(".vp-doc h1")
    if (heading) heading.style.viewTransitionName = NAME
  })
  transition.finished.finally(() => {
    document.documentElement.classList.remove("ff-get-started")
    document.querySelector(".vp-doc h1")?.style.removeProperty("view-transition-name")
  })
}

onMounted(() => document.addEventListener("click", onClick, true))
onBeforeUnmount(() => document.removeEventListener("click", onClick, true))
</script>

<template>
  <Layout>
    <template #home-hero-info-before>
      <HeroDots />
      <img class="hero-logo" src="/icon.webp" alt="FFmate logo" width="112" height="112" />
    </template>
  </Layout>
</template>
