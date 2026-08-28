<!--
  消息导航器组件（MessageNavigator）

  功能说明：
  - 位于消息列表右侧靠近滚动条处、垂直居中，为每条用户消息显示一个短横导航标记
  - 用户消息数大于 1 时才展示
  - 高亮规则（两级判定）：优先锚定位于视口顶部容差区间内的用户消息（点击跳转后必命中）；
    无顶部锚定时取最后一条完整进入可视区域的消息，对应短横与消息内容高亮为蓝色
  - 短横默认最多显示 maxVisible 个（超出时折叠展示当前活跃位置附近的窗口），
    鼠标悬浮组件时展开全部短横（超出可见高度时支持滚动），并自动定位到活跃项
  - 悬浮时短横左侧显示用户消息内容（超长省略号截断）：
    * 内容颜色：默认灰色，滚动位置命中时蓝色，悬浮该条内容时黑色，短横颜色同步
  - 悬浮过长消息内容 1 秒后，通过 tooltip 展示完整用户消息内容
  - 点击某条内容后直接滚动至对应用户消息，并使其位于可视区域顶部

  Props：
  - scrollContainer {Ref<HTMLElement|null>} 消息列表滚动容器 ref（由 Main 传入）
  - beforeJump {Function|null} 跳转前置回调（由 Main 传入 useChatScroll 的 releaseBottomLock，
    用于解除底部自动滚动锁定，避免跳转后又被稳定检测循环拉回底部）
  - maxVisible {number} 短横最多显示数量，默认 6（可配置）
-->
<template>
  <transition name="el-fade-in">
    <div
      v-if="visible"
      class="message-navigator"
      @mouseenter="isHovering = true"
      @mouseleave="isHovering = false"
    >
      <div ref="navigatorList" class="message-navigator-list" :style="listStyle">
        <div
          v-for="entry in displayEntries"
          :key="entry.index"
          class="message-navigator-item"
          :class="{ 'is-active': entry.seq === activeIndex }"
          @click="handleJump(entry)"
        >
          <el-tooltip
            :content="entry.content"
            placement="left"
            :show-after="TOOLTIP_SHOW_DELAY"
            :disabled="!isLongContent(entry)"
          >
            <span class="message-navigator-content">{{ entry.content }}</span>
          </el-tooltip>
          <span class="message-navigator-dash" />
        </div>
      </div>
    </div>
  </transition>
</template>

<script setup>
import useChatStore from '@/store/modules/chat'

const props = defineProps({
  // 消息列表滚动容器 ref（由 Main 传入，用于测量消息位置与执行跳转滚动）
  scrollContainer: {
    type: Object,
    default: null
  },
  // 跳转前置回调：解除底部自动滚动锁定，避免跳转后被稳定检测循环拉回底部
  beforeJump: {
    type: Function,
    default: null
  },
  // 短横最多显示数量：超出时折叠展示活跃位置附近的窗口，悬浮展开全部
  maxVisible: {
    type: Number,
    default: 6
  }
})

const chatStore = useChatStore()

// 单行高度（px），需与样式保持一致，用于计算展开列表最大高度与活跃项定位
const ITEM_HEIGHT = 28
// 内容超过该字符数视为过长，悬浮 1s 后通过 tooltip 展示完整内容
const LONG_CONTENT_THRESHOLD = 20
// tooltip 延迟展示时长（ms）
const TOOLTIP_SHOW_DELAY = 1000
// 完整可见判定容差（px）：消息底部超出视口底部不超过该值仍视为完整可见
const ACTIVE_OFFSET = 1
// 顶部锚定容差：消息顶部在视口顶部上方不超过该值（被轻微裁切）仍视为位于顶部
const TOP_ANCHOR_ABOVE = 24
// 顶部锚定容差：消息顶部在视口顶部下方不超过该值仍视为位于顶部（覆盖跳转后的定位间隙）
const TOP_ANCHOR_BELOW = 20
// 跳转后用户消息距可视区域顶部的间距（px）
const JUMP_TOP_GAP = 8

// 是否悬浮组件：悬浮时展开全部短横并显示消息内容
const isHovering = ref(false)
// 当前活跃项序号（用户消息中的序号），每次滚动/跳转后实时计算
const activeIndex = ref(0)
// 折叠态可见窗口的起始索引（活跃项滑出窗口时整体平移，避免短横跳动）
const windowStart = ref(0)
// 展开列表 ref：悬浮展开时用于自动定位活跃项
const navigatorList = ref(null)

/**
 * 用户消息条目列表
 * - index：在 messageList 中的位置，用于定位 DOM 节点
 * - seq：在用户消息中的序号（从 0 递增），用于与 activeIndex 匹配高亮
 */
const userEntries = computed(() => {
  const entries = []
  chatStore.messageList.forEach((msg, index) => {
    if (msg.type === 'user') {
      entries.push({ index, seq: entries.length, id: msg.id, content: msg.content || '' })
    }
  })
  return entries
})

/** 用户消息集合变化标识：仅当用户消息增删时触发重新计算（避免流式期间高频触发） */
const entriesKey = computed(() => userEntries.value.map((entry) => entry.id).join(','))

/** 是否展示导航器：用户消息数大于 1 时展示 */
const visible = computed(() => userEntries.value.length > 1)

/** 实际渲染的条目：悬浮时展示全部；否则按窗口切片最多展示 maxVisible 个 */
const displayEntries = computed(() => {
  const entries = userEntries.value
  if (isHovering.value || entries.length <= props.maxVisible) return entries
  return entries.slice(windowStart.value, windowStart.value + props.maxVisible)
})

// 展开列表最大高度：maxVisible 行 + 上下内边距（折叠态 4px * 2，悬浮展开态 12px * 2）
const listStyle = computed(() => ({
  maxHeight: `${props.maxVisible * ITEM_HEIGHT + (isHovering.value ? 24 : 8)}px`
}))

/** 内容是否过长（超过阈值字符数），决定 tooltip 是否启用 */
const isLongContent = (entry) => entry.content.length > LONG_CONTENT_THRESHOLD

/**
 * 基于最新 DOM 几何位置实时计算活跃项（不使用历史测量快照，避免位置过期导致误判）：
 * 1. 顶部锚定：用户消息顶部位于视口顶部容差区间 [-TOP_ANCHOR_ABOVE, +TOP_ANCHOR_BELOW] 内时命中，
 *    取最靠上的一条——点击跳转后置顶的消息必命中，其下方即使已完整可见的消息也不会被误判
 * 2. 兜底：无顶部锚定时（阅读长回复、用户消息已滚出视口顶部）取最后一条完整进入
 *    可视区域的消息——滚动下移时下一条消息完整出现在列表底部即切换高亮
 */
const updateActive = () => {
  const container = props.scrollContainer
  const entries = userEntries.value
  if (!container || !entries.length) {
    activeIndex.value = 0
    return
  }
  const nodes = container.querySelectorAll('.chat-main-message')
  const containerTop = container.getBoundingClientRect().top
  const containerHeight = container.clientHeight
  let anchored = -1
  let lastVisible = -1
  entries.forEach((entry, seq) => {
    // 优先取用户消息节点本身（其外层含 margin，直接用外层会导致定位偏差）
    const wrapper = nodes[entry.index]
    const node = wrapper?.querySelector('.chat-message--user') || wrapper
    if (!node) return
    const rect = node.getBoundingClientRect()
    const viewTop = rect.top - containerTop
    const viewBottom = rect.bottom - containerTop
    if (anchored < 0 && viewTop >= -TOP_ANCHOR_ABOVE && viewTop <= TOP_ANCHOR_BELOW) {
      anchored = seq
    }
    if (viewBottom <= containerHeight + ACTIVE_OFFSET) {
      lastVisible = seq
    }
  })
  activeIndex.value = anchored >= 0 ? anchored : lastVisible >= 0 ? lastVisible : 0
}

// 滚动处理（rAF 节流）：基于最新滚动位置更新活跃项
let scrollRafId = null
const handleScroll = () => {
  if (scrollRafId) return
  scrollRafId = requestAnimationFrame(() => {
    scrollRafId = null
    updateActive()
  })
}

/**
 * 点击跳转：先解除底部自动滚动锁定（否则稳定检测循环/ResizeObserver 会把滚动条
 * 拉回底部，导致跳转失效与内容闪烁），再直接滚动至对应用户消息使其位于可视区域顶部，
 * 并立即基于新位置更新活跃项（不等异步滚动事件，避免高亮滞后或误判）
 */
const handleJump = (entry) => {
  const container = props.scrollContainer
  if (!container) return
  const wrapper = container.querySelectorAll('.chat-main-message')[entry.index]
  const node = wrapper?.querySelector('.chat-message--user') || wrapper
  if (!node) return
  props.beforeJump?.()
  const top = node.getBoundingClientRect().top - container.getBoundingClientRect().top + container.scrollTop
  container.scrollTop = Math.max(0, top - JUMP_TOP_GAP)
  updateActive()
}

/** 悬浮展开时将活跃项滚动到列表中部可视 */
const scrollToActiveInList = () => {
  nextTick(() => {
    const listEl = navigatorList.value
    if (!listEl || activeIndex.value < 0) return
    const target = activeIndex.value * ITEM_HEIGHT - listEl.clientHeight / 2 + ITEM_HEIGHT / 2
    listEl.scrollTop = Math.max(0, target)
  })
}

// 活跃项滑出折叠窗口时平移窗口使其尽量居中；悬浮态下同步滚动展开列表
watch(activeIndex, (idx) => {
  const total = userEntries.value.length
  if (total <= props.maxVisible) {
    windowStart.value = 0
  } else if (idx < windowStart.value || idx >= windowStart.value + props.maxVisible) {
    windowStart.value = Math.min(
      Math.max(0, idx - Math.floor(props.maxVisible / 2)),
      total - props.maxVisible
    )
  }
  if (isHovering.value) {
    scrollToActiveInList()
  }
})

// 悬浮展开时自动定位到活跃项
watch(isHovering, (hovering) => {
  if (hovering) {
    scrollToActiveInList()
  }
})

// 用户消息增删时，等待 DOM 更新后重新计算活跃项
watch(entriesKey, () => {
  nextTick(updateActive)
})

// 滚动容器切换时重新挂载滚动监听并立即计算活跃项
watch(
  () => props.scrollContainer,
  (el, oldEl) => {
    oldEl?.removeEventListener('scroll', handleScroll)
    if (el) {
      el.addEventListener('scroll', handleScroll, { passive: true })
      updateActive()
    }
  },
  { immediate: true }
)

onUnmounted(() => {
  if (scrollRafId) {
    cancelAnimationFrame(scrollRafId)
    scrollRafId = null
  }
  props.scrollContainer?.removeEventListener('scroll', handleScroll)
})
</script>

<style lang="scss" scoped>
.message-navigator {
  position: absolute;
  top: 50%;
  right: 6px;
  transform: translateY(-50%);
  z-index: 20;

  .message-navigator-list {
    display: flex;
    flex-direction: column;
    align-items: flex-end;
    padding: 4px 6px;
    border-radius: 8px;
    overflow: hidden;
    transition: background-color 0.2s, box-shadow 0.2s;

    // 展开后支持滚动，样式细化滚动条
    &::-webkit-scrollbar {
      width: 4px;
    }

    &::-webkit-scrollbar-thumb {
      background-color: var(--el-border-color-darker);
      border-radius: 2px;
    }
  }

  .message-navigator-item {
    display: flex;
    align-items: center;
    justify-content: flex-end;
    gap: 8px;
    height: 28px;
    flex-shrink: 0;
    cursor: pointer;

    .message-navigator-content {
      max-width: 0;
      opacity: 0;
      overflow: hidden;
      white-space: nowrap;
      text-overflow: ellipsis;
      font-size: 12px;
      line-height: 28px;
      color: var(--el-text-color-secondary);
      transition: max-width 0.25s ease, opacity 0.25s ease, color 0.2s;
    }

    .message-navigator-dash {
      flex-shrink: 0;
      width: 14px;
      height: 3px;
      border-radius: 2px;
      background-color: var(--el-border-color-darker);
      transition: background-color 0.2s;
    }

    // 滚动位置命中：短横与内容同步显示为蓝色
    &.is-active {
      .message-navigator-content {
        color: var(--el-color-primary);
      }

      .message-navigator-dash {
        background-color: var(--el-color-primary);
      }
    }

    // 悬浮非活跃项：内容与短横同步显示为黑色（活跃项保持蓝色不受悬浮影响）
    &:hover:not(.is-active) {
      .message-navigator-content {
        color: var(--el-text-color-primary);
      }

      .message-navigator-dash {
        background-color: var(--el-text-color-primary);
      }
    }
  }

  // 悬浮时展开为面板：显示全部短横（可滚动）与消息内容
  // （需置于 .message-navigator-item 之后，确保展开规则能覆盖默认隐藏样式）
  &:hover {
    .message-navigator-list {
      overflow-y: auto;
      background-color: var(--el-bg-color);
      box-shadow: var(--el-box-shadow-light);
      // 展开时增加上、左、下内边距，避免消息内容与容器边缘过于贴近
      padding: 12px 6px 12px 16px;
    }

    .message-navigator-content {
      max-width: 200px;
      opacity: 1;
    }
  }
}
</style>
