<script setup lang="ts">
import { computed, nextTick, onMounted, onUnmounted, ref } from 'vue'
import { useData } from 'vitepress'
import { cloudflareCli, cloudflareSetup, docsOrigin, promptPath, promptText, scenarios, type Lang, type Scenario } from '../prompts'

const props = defineProps<{ scope?: 'migration' | Scenario }>()
const { lang } = useData()
const locale = computed<Lang>(() => lang.value.startsWith('en') ? 'en' : 'zh')
const t = (zh: string, en: string) => locale.value === 'zh' ? zh : en

const deployment = (id: Scenario) => id === 'deploy' || id === 'actions'
const choices = scenarios.filter(({ id }) =>
  !props.scope || (props.scope === 'migration' ? !deployment(id) : id === props.scope))
const groups = computed(() => [
  { name: t('部署主站', 'Deployment'), items: choices.filter(({ id }) => deployment(id)) },
  { name: t('迁移与升级', 'Migration & upgrades'), items: choices.filter(({ id }) => !deployment(id)) },
].filter(group => group.items.length))
const selected = ref<Scenario>(choices[0].id)
const choice = computed(() => choices.find(item => item.id === selected.value)![locale.value])
const text = computed(() => promptText(locale.value, selected.value))
const url = computed(() => promptPath(locale.value, selected.value))

const icons: Record<Scenario, string> = {
  deploy: 'M6 18H5a4 4 0 0 1-.2-8A7.5 7.5 0 0 1 19 8a5 5 0 0 1 0 10h-1M12 21V10m-4 4 4-4 4 4',
  actions: 'M5 8v8m0-8a3 3 0 1 0 0-6 3 3 0 1 0 0 6Zm0 14a3 3 0 1 0 0-6 3 3 0 1 0 0 6Zm14-14a3 3 0 1 0 0-6 3 3 0 1 0 0 6Zm0 0c0 9-11 2-11 10',
  auto: 'M10 3l2.1 6.9L19 12l-6.9 2.1L10 21l-2.1-6.9L1 12l6.9-2.1L10 3ZM19 2v5m-2.5-2.5h5M20 17v4m-2-2h4',
  move: 'M3 6a9 3.5 0 1 0 18 0A9 3.5 0 1 0 3 6Zm0 0v12c0 4.6 18 4.6 18 0V6m-18 6c0 4.6 18 4.6 18 0',
  upgrade: 'M3 10a9 9 0 0 1 15-5l3 3m0-5v5h-5M21 14a9 9 0 0 1-15 5l-3-3m0 5v-5h5',
  'xi-mail': 'M4 4h16a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2ZM2 6l10 7 10-7',
  convert: 'M12 3v12m-5-5 5 5 5-5M3 15v4a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-4',
}

// 面板按需加载，等事件绑定后再启用按钮。
const ready = ref(false)
onMounted(() => { ready.value = true })
const copied = ref<'text' | 'link' | ''>('')
const manual = ref('')
const fallback = ref<HTMLTextAreaElement>()
let timer: ReturnType<typeof setTimeout>
let attempt = 0

function clear() {
  attempt++
  clearTimeout(timer)
  copied.value = ''
  manual.value = ''
}
onUnmounted(clear)

async function copy(link = false) {
  clear()
  const request = attempt
  const value = link ? docsOrigin + url.value : text.value
  try {
    await navigator.clipboard.writeText(value)
    if (request !== attempt) return
    copied.value = link ? 'link' : 'text'
    timer = setTimeout(clear, 2200)
  } catch {
    if (request !== attempt) return
    manual.value = value
    await nextTick()
    fallback.value?.select()
  }
}
</script>

<template>
  <section class="agent-panel" :aria-label="t('Agent 提示词', 'Agent prompts')">
    <div class="agent-layout" :class="{ picker: choices.length > 1 }">
      <div v-if="choices.length > 1" class="agent-choices">
        <div v-for="group in groups" :key="group.name" role="group" :aria-label="group.name">
          <div class="group-label">{{ group.name }}</div>
          <button v-for="item in group.items" :key="item.id" type="button" :data-task="item.id"
            :disabled="!ready" :aria-pressed="selected === item.id" @click="selected = item.id; clear()">
            <svg viewBox="0 0 24 24" aria-hidden="true"><path :d="icons[item.id]" /></svg>
            {{ item[locale].title }}
          </button>
        </div>
      </div>
      <div class="agent-info">
        <div class="agent-label">
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <rect x="4" y="7" width="16" height="13" rx="4"/><path d="M12 7V3H8M9 12v3m6-3v3M1 12v3m22-3v3"/>
          </svg>
          {{ t('交给 AI Agent', 'Use an AI agent') }}
        </div>
        <div aria-live="polite">
          <strong class="task-title">{{ choice.title }}</strong>
          <p>{{ choice.hint }}</p>
        </div>
        <div class="agent-actions" aria-live="polite">
          <button type="button" class="primary" :disabled="!ready" @click="copy()">
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path v-if="copied === 'text'" d="m4 12 5 5 11-11" />
              <g v-else><rect x="8" y="8" width="13" height="13" rx="3"/><path d="M16 5V4a1 1 0 0 0-1-1H6a3 3 0 0 0-3 3v9a1 1 0 0 0 1 1h1"/></g>
            </svg>
            {{ copied === 'text' ? t('提示词已复制', 'Prompt copied') : t('复制完整提示词', 'Copy full prompt') }}
          </button>
          <button type="button" :disabled="!ready" @click="copy(true)">
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path v-if="copied === 'link'" d="m4 12 5 5 11-11" />
              <path v-else d="M9 15l6-6m-4-3 2-2a5 5 0 0 1 7 7l-3 3m-4 4-2 2a5 5 0 0 1-7-7l3-3"/>
            </svg>
            {{ copied === 'link' ? t('链接已复制', 'Link copied') : t('复制 .md 链接', 'Copy .md link') }}
          </button>
        </div>
        <label v-if="manual" class="manual">
          {{ t('请手动复制下方选中的内容', 'Copy the selected text below') }}
          <textarea ref="fallback" readonly :value="manual" rows="4" />
        </label>
        <a class="md-link" :href="url" target="_blank" rel="noopener">
          {{ url }} <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 18 18 6M7 6h11v11"/></svg>
        </a>
      </div>
    </div>
    <details :key="url">
      <summary>
        <span class="vpi-chevron-right" aria-hidden="true" />
        {{ t('预览提示词', 'Preview prompt') }}
      </summary>
      <div class="agent-text" tabindex="0">{{ text }}</div>
    </details>
    <small>
      <a :href="cloudflareCli" target="_blank" rel="noopener">Cloudflare CLI ↗</a>
      <a :href="cloudflareSetup" target="_blank" rel="noopener">Agent Setup ↗</a>
    </small>
  </section>
</template>

<style scoped>
.agent-panel {
  container-type: inline-size;
  position: relative;
  margin: 24px 0;
  border: 1px solid var(--vp-c-divider);
  border-radius: 16px;
  background: var(--vp-c-bg);
  box-shadow: 0 4px 18px rgb(32 63 130 / 5%);
}
.agent-layout {
  background: linear-gradient(135deg, var(--vp-c-brand-soft), transparent 70%);
  border-radius: 15px 15px 0 0;
}
.picker {
  display: grid;
  grid-template-columns: clamp(228px, 40%, 248px) minmax(0, 1fr);
}
.agent-choices {
  padding: 17px 12px;
  border-right: 1px solid var(--vp-c-divider);
  background: var(--vp-c-bg-soft);
  border-top-left-radius: inherit;
}
.agent-choices [role="group"] + [role="group"] {
  margin-top: 12px;
  border-top: 1px solid var(--vp-c-divider);
  padding-top: 12px;
}
.group-label {
  padding: 0 10px 6px;
  color: var(--vp-c-text-2);
  font-size: 12px;
  line-height: 20px;
  font-weight: 600;
}
svg {
  width: 16px;
  height: 16px;
  flex: none;
  fill: none;
  stroke: currentColor;
  stroke-width: 1.8;
  stroke-linecap: round;
  stroke-linejoin: round;
}
button, .agent-actions, .agent-label, .md-link, .agent-panel summary, .agent-panel small {
  display: flex;
  align-items: center;
  gap: 8px;
}
button {
  padding: 8px 12px;
  border: 1px solid transparent;
  border-radius: 9px;
  font-size: 13px;
  line-height: 20px;
  font-weight: 550;
  text-align: left;
}
.agent-panel button:disabled { cursor: wait; opacity: .65; }
.agent-choices button { width: 100%; padding: 7px 9px; letter-spacing: -.01em; }
.agent-choices button:hover { background: var(--vp-c-bg); }
.agent-choices button[aria-pressed="true"] {
  color: var(--vp-c-brand-1);
  background: var(--vp-c-brand-soft);
  border-color: color-mix(in srgb, var(--vp-c-brand-1) 26%, transparent);
  font-weight: 650;
}
.agent-info { padding: 22px 26px; display: flex; flex-direction: column; justify-content: center; }
.agent-label { color: var(--vp-c-brand-1); font-size: 13px; font-weight: 600; }
.agent-label svg { width: 18px; height: 18px; }
.task-title { display: block; margin-top: 10px; font-size: 21px; line-height: 1.35; letter-spacing: -.02em; }
.agent-panel p { font-size: 14px; color: var(--vp-c-text-2); line-height: 1.7; margin: 8px 0 20px; text-wrap: balance; }
.agent-actions { flex-wrap: wrap; }
.agent-actions button { justify-content: center; border-color: var(--vp-c-divider); background: var(--vp-c-bg); }
.agent-actions button:hover { color: var(--vp-c-brand-1); border-color: var(--vp-c-brand-1); }
.agent-actions .primary { border-color: transparent; color: var(--vp-button-brand-text); background: var(--vp-button-brand-bg); }
.agent-actions .primary:hover { color: var(--vp-button-brand-text); background: var(--vp-button-brand-hover-bg); }
.agent-panel :is(button, summary, a):focus-visible { outline: 2px solid var(--vp-c-brand-1); outline-offset: 2px; }
.agent-panel .md-link {
  color: var(--vp-c-text-2);
  margin-top: 12px;
  width: fit-content;
  max-width: 100%;
  overflow-wrap: anywhere;
  font: 12px/1.6 var(--vp-font-family-mono);
  text-decoration: none;
}
.agent-panel .md-link:hover, .agent-panel small a:hover { color: var(--vp-c-brand-1); text-decoration: underline; }
.agent-panel details { border-top: 1px solid var(--vp-c-divider); }
.agent-panel summary {
  margin: 0;
  padding: 13px 20px;
  font-size: 13px;
  font-weight: 600;
  line-height: 22px;
  cursor: pointer;
  list-style: none;
}
.agent-panel summary::-webkit-details-marker { display: none; }
.agent-panel details[open] summary span { transform: rotate(90deg); }
.agent-panel small {
  position: absolute;
  right: 18px;
  gap: 14px;
  bottom: 13px;
  font-size: 12px;
  line-height: 22px;
}
.agent-panel details[open] + small { position: static; justify-content: flex-end; margin: 10px 18px 13px; }
.agent-panel small a { color: var(--vp-c-text-2); font-weight: 500; text-decoration: none; }
.manual { display: block; margin-top: 12px; font-size: 13px; }
.agent-text, textarea {
  width: 100%;
  max-height: 340px;
  overflow: auto;
  padding: 16px;
  border-radius: 10px;
  background: var(--vp-c-bg-soft);
  white-space: pre-wrap;
  overflow-wrap: anywhere;
  font: 13px/1.7 var(--vp-font-family-mono);
}
.agent-text { margin: 0 16px; width: auto; }
@container (min-width: 561px) and (max-width: 620px) {
  .agent-info { padding-inline: 16px; }
}
@container (max-width: 560px) {
  .picker { grid-template-columns: minmax(0, 1fr); }
  .agent-choices { border-right: none; border-bottom: 1px solid var(--vp-c-divider); border-radius: 15px 15px 0 0; padding: 12px; }
  .agent-choices [role="group"] { display: grid; gap: 4px; grid-template-columns: repeat(2, minmax(0, 1fr)); }
  .agent-choices [role="group"] + [role="group"] { padding-top: 8px; margin-top: 8px; }
  .agent-choices :is(.group-label, [data-task="upgrade"]) { grid-column: 1 / -1; }
  .group-label { padding: 0 6px; }
  .agent-choices button { background: var(--vp-c-bg); padding: 8px; gap: 6px; }
  .agent-info { padding: 18px; }
  .agent-actions { display: grid; grid-template-columns: 1fr 1fr; }
  .agent-actions button { padding-inline: 6px; gap: 5px; }
  .agent-panel summary { padding: 12px 16px; }
}
@container (max-width: 400px) {
  .agent-panel small { position: static; padding: 0 16px 12px; }
  .agent-panel details[open] + small { margin: 10px 0 0; justify-content: flex-start; }
  .agent-choices button, .agent-actions button { font-size: 12px; justify-content: center; text-align: center; }
}
@container (max-width: 320px) {
  .agent-choices button svg, .agent-actions button svg { display: none; }
}
</style>
