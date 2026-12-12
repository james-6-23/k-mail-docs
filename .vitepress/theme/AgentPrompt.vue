<script setup lang="ts">
import { computed, onUnmounted, ref, nextTick } from 'vue'
import { useData } from 'vitepress'
import { cloudflareCli, cloudflareSetup, docsOrigin, promptPath, promptText, scenarios, type Lang, type Scenario } from '../prompts'

const props = defineProps<{ scope?: 'migration' | Scenario }>()
const { lang } = useData()
const locale = computed<Lang>(() => lang.value.startsWith('en') ? 'en' : 'zh')
const t = (zh: string, en: string) => locale.value === 'zh' ? zh : en
const choices = scenarios.filter(({ id }) => !props.scope || (props.scope === 'migration' ? id !== 'deploy' : id === props.scope))
const selected = ref<Scenario>(choices[0].id)
const choice = computed(() => choices.find(item => item.id === selected.value)![locale.value])
const text = computed(() => promptText(locale.value, selected.value))
const url = computed(() => promptPath(locale.value, selected.value))
const status = ref('')
const manual = ref('')
const fallback = ref<HTMLTextAreaElement>()
let timer: ReturnType<typeof setTimeout>

function clear() {
  clearTimeout(timer)
  status.value = ''
  manual.value = ''
}
onUnmounted(() => clearTimeout(timer))

async function copy(link = false) {
  clear()
  const value = link ? docsOrigin + url.value : text.value
  try {
    await navigator.clipboard.writeText(value)
    status.value = link ? t('链接已复制', 'Link copied') : t('提示词已复制', 'Prompt copied')
    timer = setTimeout(clear, 2200)
  } catch {
    manual.value = value
    status.value = t('请手动复制下方选中的内容', 'Copy the selected text below')
    await nextTick()
    fallback.value?.select()
  }
}
</script>

<template>
  <section class="agent-panel" :aria-label="t('Agent 提示词', 'Agent prompts')">
    <div class="agent-label">
      <svg width="18" height="18" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true">
        <rect x="4" y="7" width="16" height="13" rx="4"/><path d="M12 7V3H8M9 12v3m6-3v3M1 12v3m22-3v3"/>
      </svg>
      {{ t('交给 AI Agent', 'Use an AI agent') }}
      <a :href="url" target="_blank" rel="noopener">{{ t('查看 Markdown', 'Open Markdown') }} ↗</a>
    </div>
    <div v-if="choices.length > 1" class="agent-choices" role="group" :aria-label="t('选择任务', 'Choose a task')">
      <button v-for="item in choices" :key="item.id" type="button" :aria-pressed="selected === item.id"
        @click="selected = item.id; clear()">
        {{ item[locale].title }}
      </button>
    </div>
    <p>{{ choice.hint }}</p>
    <div class="agent-actions">
      <button type="button" class="primary" @click="copy()">
        <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true">
          <rect x="8" y="8" width="13" height="13" rx="3"/><path d="M16 5V4a1 1 0 0 0-1-1H6a3 3 0 0 0-3 3v9a1 1 0 0 0 1 1h1"/>
        </svg>
        {{ t('复制完整提示词', 'Copy full prompt') }}
      </button>
      <button type="button" @click="copy(true)">{{ t('复制 .md 链接', 'Copy .md link') }}</button>
      <span role="status">{{ status }}</span>
    </div>
    <textarea v-if="manual" ref="fallback" readonly :value="manual" :aria-label="status" rows="5" />
    <details :key="url">
      <summary>{{ t('预览提示词', 'Preview prompt') }} <code>{{ url }}</code></summary>
      <div class="agent-text" tabindex="0">{{ text }}</div>
    </details>
    <small>
      {{ t('已包含', 'Includes') }}
      <a :href="cloudflareCli" target="_blank" rel="noopener">{{ t('Cloudflare CLI 只读检查', 'Cloudflare CLI read-only checks') }} ↗</a>
      {{ t('和', 'and') }}
      <a :href="cloudflareSetup" target="_blank" rel="noopener">Agent Setup ↗</a>
    </small>
  </section>
</template>

<style scoped>
.agent-panel {
  margin: 24px 0;
  padding: 20px;
  border: 1px solid var(--vp-c-divider);
  border-radius: 16px;
  background: linear-gradient(122deg, var(--vp-c-brand-soft), transparent 60%), var(--vp-c-bg);
}
.agent-label, .agent-actions, .agent-choices, button {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px;
}
.agent-label {
  color: var(--vp-c-brand-1);
  font-weight: 650;
}
.agent-label a {
  margin-left: auto;
  font-size: 13px;
}
.agent-choices { margin-top: 16px; }
button {
  border-radius: 9px;
  padding: 6px 12px;
  font-size: 13px;
  line-height: 21px;
  font-weight: 550;
  color: var(--vp-c-text-2);
  border: 1px solid var(--vp-c-divider);
  background: var(--vp-c-bg);
}
button:hover, button[aria-pressed="true"] {
  border-color: var(--vp-c-brand-1);
  color: var(--vp-c-brand-1);
}
button[aria-pressed="true"] { background: var(--vp-c-brand-soft); }
button.primary {
  background: var(--vp-button-brand-bg);
  color: var(--vp-button-brand-text);
  border-color: transparent;
}
button.primary:hover { background: var(--vp-button-brand-hover-bg); }
button:focus-visible, summary:focus-visible { outline: 2px solid var(--vp-c-brand-1); outline-offset: 2px; }
.agent-actions { font-size: 13px; color: var(--vp-c-brand-1); }
.agent-panel p { font-size: 14px; line-height: 1.75; margin: 13px 0; }
details { margin: 18px 0 6px; border-top: 1px solid var(--vp-c-divider); padding-top: 12px; }
summary { cursor: pointer; font-size: 13px; font-weight: 550; }
summary code { color: var(--vp-c-text-2); font-size: 12px; }
.agent-text, textarea {
  width: 100%;
  max-height: 325px;
  overflow: auto;
  margin-top: 12px;
  padding: 14px;
  border-radius: 10px;
  border: 1px solid var(--vp-c-divider);
  background: var(--vp-c-bg-soft);
  white-space: pre-wrap;
  overflow-wrap: anywhere;
  font: 13px/1.75 var(--vp-font-family-mono);
}
small { color: var(--vp-c-text-2); font-size: 12px; }
small a { display: inline-block; }
@media (max-width: 480px) {
  .agent-panel { padding: 14px; }
  button { padding: 6px 9px; }
  .agent-label a { font-size: 12px; }
}
</style>
