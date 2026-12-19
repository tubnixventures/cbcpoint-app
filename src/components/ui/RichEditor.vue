<script setup lang="ts">
import { onBeforeUnmount, ref, watch } from 'vue'

const props = withDefaults(
  defineProps<{ modelValue: string; placeholder?: string; minHeight?: string; compact?: boolean }>(),
  { placeholder: 'Write something…', minHeight: '140px', compact: false },
)
const emit = defineEmits<{ (e: 'update:modelValue', value: string): void }>()

const editor = ref<HTMLElement | null>(null)
const active = ref<Record<string, boolean>>({})
const color = ref('#1e293b')
const showColor = ref(false)

function currentHtml(): string {
  return editor.value?.innerHTML ?? ''
}

function syncOut() {
  const html = currentHtml()
  if (html !== props.modelValue) emit('update:modelValue', html)
}

watch(
  () => props.modelValue,
  (value) => {
    if (editor.value && currentHtml() !== value) editor.value.innerHTML = value || ''
  },
  { immediate: true },
)

function focusEditor() {
  editor.value?.focus()
}

function exec(command: string, value?: string) {
  focusEditor()
  document.execCommand(command, false, value)
  syncOut()
  refreshActive()
}

function selectionRange(): Range | null {
  const sel = window.getSelection()
  if (!sel || sel.rangeCount === 0) return null
  const range = sel.getRangeAt(0)
  if (!editor.value?.contains(range.commonAncestorContainer)) return null
  return range
}

function transformSelection(mode: 'upper' | 'lower' | 'title') {
  const range = selectionRange()
  const text = range?.toString() ?? ''
  if (!range || !text) return
  const next =
    mode === 'upper'
      ? text.toUpperCase()
      : mode === 'lower'
        ? text.toLowerCase()
        : text.replace(/\w\S*/g, (w) => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase())
  range.deleteContents()
  range.insertNode(document.createTextNode(next))
  syncOut()
}

function applyLineHeight(value: string) {
  const range = selectionRange()
  let node: Node | null = range ? range.commonAncestorContainer : null
  if (node?.nodeType === Node.TEXT_NODE) node = node.parentNode
  while (node && node !== editor.value && node instanceof HTMLElement) {
    if (/^(P|DIV|LI|H1|H2|H3|H4|BLOCKQUOTE)$/.test(node.tagName)) {
      node.style.lineHeight = value
      syncOut()
      return
    }
    node = node.parentNode
  }
  exec('formatBlock', 'p')
}

function selectAll() {
  focusEditor()
  document.execCommand('selectAll', false)
}

function refreshActive() {
  try {
    active.value = {
      bold: document.queryCommandState('bold'),
      italic: document.queryCommandState('italic'),
      underline: document.queryCommandState('underline'),
      strikeThrough: document.queryCommandState('strikeThrough'),
      insertUnorderedList: document.queryCommandState('insertUnorderedList'),
      insertOrderedList: document.queryCommandState('insertOrderedList'),
      justifyLeft: document.queryCommandState('justifyLeft'),
      justifyCenter: document.queryCommandState('justifyCenter'),
      justifyRight: document.queryCommandState('justifyRight'),
    }
  } catch {
    active.value = {}
  }
}

document.addEventListener('selectionchange', refreshActive)
onBeforeUnmount(() => document.removeEventListener('selectionchange', refreshActive))

const btn = 'rounded-md p-1.5 text-slate-600 transition-colors hover:bg-slate-100 hover:text-slate-900 disabled:opacity-40'
const btnActive = '!bg-brand-50 !text-brand-700'
</script>

<template>
  <div class="overflow-hidden rounded-xl border border-slate-300 bg-white focus-within:border-brand-500 focus-within:ring-2 focus-within:ring-brand-100">
    <div class="flex flex-wrap items-center gap-0.5 border-b border-slate-200 bg-slate-50/70 px-2 py-1.5" role="toolbar" aria-label="Formatting">
      <button type="button" title="Bold" :class="[btn, active.bold && btnActive]" @click="exec('bold')"><b class="block h-5 w-5 text-sm leading-5">B</b></button>
      <button type="button" title="Italic" :class="[btn, active.italic && btnActive]" @click="exec('italic')"><i class="block h-5 w-5 text-sm leading-5">I</i></button>
      <button type="button" title="Underline" :class="[btn, active.underline && btnActive]" @click="exec('underline')"><u class="block h-5 w-5 text-sm leading-5">U</u></button>
      <button v-if="!compact" type="button" title="Strikethrough" :class="[btn, active.strikeThrough && btnActive]" @click="exec('strikeThrough')"><s class="block h-5 w-5 text-sm leading-5">S</s></button>
      <span class="mx-1 h-5 w-px bg-slate-200" />
      <div class="relative">
        <button type="button" title="Text color" :class="btn" @click="showColor = !showColor">
          <span class="block h-5 w-5 text-sm font-bold leading-4">A<span class="block h-1 rounded-full" :style="{ backgroundColor: color }" /></span>
        </button>
        <input
          v-if="showColor"
          v-model="color"
          type="color"
          class="absolute left-0 top-8 z-10 h-8 w-16 cursor-pointer rounded border border-slate-300 bg-white p-0.5"
          aria-label="Pick text color"
          @input="exec('foreColor', ($event.target as HTMLInputElement).value)"
          @change="showColor = false"
        />
      </div>
      <span class="mx-1 h-5 w-5 w-px bg-slate-200" />
      <button type="button" title="Bulleted list" :class="[btn, active.insertUnorderedList && btnActive]" @click="exec('insertUnorderedList')">
        <svg class="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path stroke-linecap="round" d="M8 6h13M8 12h13M8 18h13M3.5 6h.01M3.5 12h.01M3.5 18h.01" /></svg>
      </button>
      <button type="button" title="Numbered list" :class="[btn, active.insertOrderedList && btnActive]" @click="exec('insertOrderedList')">
        <svg class="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path stroke-linecap="round" stroke-linejoin="round" d="M10 6h10M10 12h10M10 18h10M4 6h1v4M4 10h2M6 18.5a1.5 1.5 0 1 1-3 0 1.5 1.5 0 0 1 3 0Z" /></svg>
      </button>
      <button type="button" title="Decrease indent" :class="btn" @click="exec('outdent')">
        <svg class="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path stroke-linecap="round" stroke-linejoin="round" d="M3 6h11M3 12h11m-11 6h11M17 8l-4 4 4 4" /></svg>
      </button>
      <button type="button" title="Increase indent" :class="btn" @click="exec('indent')">
        <svg class="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path stroke-linecap="round" stroke-linejoin="round" d="M3 6h11M3 12h11m-11 6h11M13 8l4 4-4 4" /></svg>
      </button>
      <span v-if="!compact" class="mx-1 h-5 w-px bg-slate-200" />
      <button v-if="!compact" type="button" title="Align left" :class="[btn, active.justifyLeft && btnActive]" @click="exec('justifyLeft')">
        <svg class="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path stroke-linecap="round" d="M4 6h16M4 10h10M4 14h16M4 18h10" /></svg>
      </button>
      <button v-if="!compact" type="button" title="Align center" :class="[btn, active.justifyCenter && btnActive]" @click="exec('justifyCenter')">
        <svg class="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path stroke-linecap="round" d="M4 6h16M7 10h10M4 14h16M7 18h10" /></svg>
      </button>
      <button v-if="!compact" type="button" title="Align right" :class="[btn, active.justifyRight && btnActive]" @click="exec('justifyRight')">
        <svg class="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path stroke-linecap="round" d="M4 6h16M10 10h10M4 14h16M10 18h10" /></svg>
      </button>
      <span v-if="!compact" class="mx-1 h-5 w-px bg-slate-200" />
      <button v-if="!compact" type="button" title="Single spacing" :class="btn" @click="applyLineHeight('1.25')"><span class="block h-5 w-5 text-xs leading-5">1.0</span></button>
      <button v-if="!compact" type="button" title="Wide spacing" :class="btn" @click="applyLineHeight('1.75')"><span class="block h-5 w-5 text-xs leading-5">1.5</span></button>
      <span class="mx-1 h-5 w-px bg-slate-200" />
      <button type="button" title="UPPERCASE selection" :class="btn" @click="transformSelection('upper')"><span class="block h-5 px-0.5 text-xs font-bold leading-5">AA</span></button>
      <button type="button" title="lowercase selection" :class="btn" @click="transformSelection('lower')"><span class="block h-5 px-0.5 text-xs leading-5">aa</span></button>
      <button v-if="!compact" type="button" title="Title Case selection" :class="btn" @click="transformSelection('title')"><span class="block h-5 px-0.5 text-xs leading-5">Aa</span></button>
      <span class="mx-1 h-5 w-px bg-slate-200" />
      <button type="button" title="Select all" :class="btn" @click="selectAll">
        <svg class="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path stroke-linecap="round" stroke-linejoin="round" d="M9 9V6a1 1 0 0 1 1-1h1m8 4V6a1 1 0 0 0-1-1h-1m-8 14v-3a1 1 0 0 1 1-1h1m8 4v-3a1 1 0 0 0-1-1h-1" /></svg>
      </button>
      <button type="button" title="Clear formatting" :class="btn" @click="exec('removeFormat')">
        <svg class="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path stroke-linecap="round" stroke-linejoin="round" d="M6 18 18 6M6 6l12 12" /></svg>
      </button>
    </div>
    <div
      ref="editor"
      class="rich-body max-w-none overflow-y-auto px-3 py-2.5 text-sm text-slate-800 outline-none empty:before:text-slate-400 empty:before:content-[attr(data-placeholder)]"
      :style="{ minHeight }"
      role="textbox"
      aria-multiline="true"
      contenteditable="true"
      :data-placeholder="placeholder"
      @input="syncOut"
      @keyup="refreshActive"
      @mouseup="refreshActive"
      @blur="syncOut"
    />
  </div>
</template>

<style scoped>
.rich-body :deep(p) { margin: 0 0 0.5em; }
.rich-body :deep(h1) { font-size: 1.25rem; font-weight: 700; margin: 0 0 0.5em; }
.rich-body :deep(h2) { font-size: 1.125rem; font-weight: 700; margin: 0 0 0.5em; }
.rich-body :deep(h3) { font-size: 1rem; font-weight: 700; margin: 0 0 0.5em; }
.rich-body :deep(h4) { font-size: 0.875rem; font-weight: 700; margin: 0 0 0.5em; }
.rich-body :deep(ul) { list-style: disc; padding-left: 1.5em; margin: 0 0 0.5em; }
.rich-body :deep(ol) { list-style: decimal; padding-left: 1.5em; margin: 0 0 0.5em; }
.rich-body :deep(blockquote) { border-left: 3px solid #e2e8f0; padding-left: 0.75em; color: #475569; margin: 0 0 0.5em; }
.rich-body :deep(a) { color: #1668dc; text-decoration: underline; }
</style>
