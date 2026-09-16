<template>
  <transition name="el-fade-in">
    <div v-if="visible" class="message-navigator">
      <div ref="navigatorMeasure" class="message-navigator-measure" aria-hidden="true">
        <span v-for="entry in userEntries" :key="entry.id">{{ entry.content }}</span>
      </div>
      <div ref="navigatorList" class="message-navigator-list">
        <div
          v-for="entry in userEntries"
          :key="entry.index"
          class="message-navigator-item"
          :class="{ 'is-active': entry.seq === activeIndex }"
          @click="handleJump(entry)"
        >
          <!-- 悬浮内容 1s 后展示被省略的完整内容 -->
          <el-tooltip
            :content="entry.content"
            placement="left"
            :show-after="1000"
            :disabled="!truncatedSeqs.has(entry.seq)"
            popper-class="message-navigator-tooltip"
          >
            <span class="message-navigator-content">{{ entry.content }}</span>
          </el-tooltip>
          <span class="message-navigator-dash" />
        </div>
      </div>
      <!-- 覆盖式自定义滚动条：不占布局空间，位置与高度由滚动状态实时计算 -->
      <div
        ref="navigatorThumb"
        class="message-navigator-scrollbar"
        @pointerdown="handleThumbPointerDown"
      />
    </div>
  </transition>
</template>

<script setup>
import { computed, nextTick, onUnmounted, ref, watch } from 'vue'
import useChatStore from '@/store/modules/chat'

const props = defineProps({
  // 消息列表滚动容器 ref（由 Main 传入，用于测量消息位置与执行跳转滚动）
  scrollContainer: {
    type: Object,
    default: null,
  },
})

const chatStore = useChatStore()

// 实际被省略号截断的条目序号集合（离屏实测），仅截断项启用 tooltip 展示完整内容
const truncatedSeqs = ref(new Set())
// 当前活跃项序号（用户消息中的序号），每次滚动/跳转后实时计算
const activeIndex = ref(0)
// 短横列表 ref：用于将活跃项滚动到可视区域中部
const navigatorList = ref(null)
// 离屏测量层 ref：实测内容是否被省略号截断
const navigatorMeasure = ref(null)
// 自定义滚动条滑块 ref
const navigatorThumb = ref(null)

/**
 * 用户消息条目列表
 * - index：在 messageList 中的位置，用于定位 DOM 节点
 * - seq：在用户消息中的序号（从 0 递增），用于与 activeIndex 匹配高亮
 */
const userEntries = computed(() => {
  const entries = []
  chatStore.messageList.forEach((msg, index) => {
    if (msg.type === 'user') {
      entries.push({
        index,
        seq: entries.length,
        id: msg.id,
        content: msg.content || '',
      })
    }
  })
  return entries
})

/** 用户消息集合变化标识：仅当用户消息增删时触发重新计算（避免流式期间高频触发） */
const entriesKey = computed(() => userEntries.value.map(entry => entry.id).join(','))

/** 是否展示导航器：用户消息数大于 1 时展示 */
const visible = computed(() => userEntries.value.length > 1)

/**
 * 离屏实测各条目内容在展开宽度下是否被省略号截断。
 * 不用字符数估算：截断与否由实际渲染宽度决定，悬浮前即完成测量，
 * 保证 tooltip 的 disabled 状态在触发前就正确
 */
const updateTruncated = () => {
  const measureEl = navigatorMeasure.value
  if (!measureEl) return
  const truncated = new Set()
  measureEl.querySelectorAll('span').forEach((el, seq) => {
    if (el.scrollWidth > el.clientWidth) {
      truncated.add(seq)
    }
  })
  truncatedSeqs.value = truncated
}

/**
 * 基于最新 DOM 几何位置实时计算活跃项（不使用历史测量快照，避免位置过期导致误判）：
 * 1. 顶部锚定：用户消息顶部位于视口顶部 [-24px, +20px] 容差区间内时命中，取最靠上的一条——
 *    点击跳转后置顶的消息必命中，其下方即使已完整可见的消息也不会被误判
 * 2. 兜底：无顶部锚定时（阅读长回复、用户消息已滚出视口顶部）取最后一条完整进入
 *    可视区域的消息（底部超出视口不超过 1px 仍视为完整）——
 *    滚动下移时下一条消息完整出现在列表底部即切换高亮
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
    if (anchored < 0 && viewTop >= -24 && viewTop <= 20) {
      anchored = seq
    }
    if (viewBottom <= containerHeight + 1) {
      lastVisible = seq
    }
  })
  activeIndex.value = anchored >= 0 ? anchored : lastVisible >= 0 ? lastVisible : 0
}

// 滚动处理（rAF 节流）：基于最新滚动位置更新活跃项与自定义滚动条
let scrollRafId = null
const handleScroll = () => {
  if (scrollRafId) return
  scrollRafId = requestAnimationFrame(() => {
    scrollRafId = null
    updateActive()
    updateScrollbar()
  })
}

/**
 * 点击跳转：滚动至对应用户消息使其位于可视区域顶部（留 8px 间距），
 * 并立即基于新位置更新活跃项（不等异步滚动事件，避免高亮滞后或误判）。
 * 跳转后滚动位置偏离底部，自动跟随随之暂停，不会被拉回底部
 */
const handleJump = entry => {
  const container = props.scrollContainer
  if (!container) return
  const wrapper = container.querySelectorAll('.chat-main-message')[entry.index]
  const node = wrapper?.querySelector('.chat-message--user') || wrapper
  if (!node) return
  const top =
    node.getBoundingClientRect().top - container.getBoundingClientRect().top + container.scrollTop
  container.scrollTop = Math.max(0, top - 8)
  updateActive()
}

/**
 * 列表溢出时将活跃短横滚动到可视区域中部（实测几何定位），
 * 使短横列表随消息滚动位置形成"以活跃项为中心"的展示；未溢出时无需滚动
 */
const scrollListToActive = () => {
  nextTick(() => {
    const listEl = navigatorList.value
    if (!listEl || activeIndex.value < 0) return
    const item = listEl.querySelectorAll('.message-navigator-item')[activeIndex.value]
    if (!item) return
    const listRect = listEl.getBoundingClientRect()
    const itemRect = item.getBoundingClientRect()
    // 活跃项顶部在内容坐标系中的位置 = 当前视口偏移 + 相对视口的偏移
    const itemTop = itemRect.top - listRect.top + listEl.scrollTop
    listEl.scrollTop = Math.max(0, itemTop + itemRect.height / 2 - listEl.clientHeight / 2)
  })
}

/** 按列表滚动位置更新滑块的高度与偏移（上下各留 8px 轨道内边距，滑块最小高度 24px） */
const updateScrollbar = () => {
  const listEl = navigatorList.value
  const thumbEl = navigatorThumb.value
  if (!listEl || !thumbEl) return
  const { scrollTop, scrollHeight, clientHeight } = listEl
  if (scrollHeight <= clientHeight) {
    thumbEl.style.display = 'none'
    return
  }
  const track = clientHeight - 16
  const height = Math.max(24, (track * clientHeight) / scrollHeight)
  const maxScroll = scrollHeight - clientHeight
  const top = 8 + (scrollTop / maxScroll) * (track - height)
  thumbEl.style.display = 'block'
  thumbEl.style.height = `${height}px`
  thumbEl.style.top = `${top}px`
}

/** 拖拽滑块滚动列表（pointer capture 保证移出滑块后仍持续跟踪） */
const handleThumbPointerDown = e => {
  const listEl = navigatorList.value
  const thumbEl = navigatorThumb.value
  if (!listEl || !thumbEl) return
  const track = listEl.clientHeight - 16
  const maxScroll = listEl.scrollHeight - listEl.clientHeight
  if (maxScroll <= 0 || track <= thumbEl.offsetHeight) return
  e.preventDefault()
  thumbEl.setPointerCapture(e.pointerId)
  const startY = e.clientY
  const startScrollTop = listEl.scrollTop
  const ratio = maxScroll / (track - thumbEl.offsetHeight)
  const move = ev => {
    listEl.scrollTop = startScrollTop + (ev.clientY - startY) * ratio
  }
  const up = () => {
    thumbEl.removeEventListener('pointermove', move)
    thumbEl.removeEventListener('pointerup', up)
  }
  thumbEl.addEventListener('pointermove', move)
  thumbEl.addEventListener('pointerup', up)
}

// 活跃项变化时同步居中短横列表
watch(activeIndex, () => scrollListToActive())

// 用户消息增删时，等待 DOM 更新后重测截断项、重算活跃项并刷新滚动条
watch(
  entriesKey,
  () => {
    nextTick(() => {
      updateTruncated()
      updateActive()
      scrollListToActive()
      updateScrollbar()
    })
  },
  { immediate: true },
)

// 列表自身滚动（滚轮 / 拖拽滑块 / 程序化滚动）时同步滑块位置；
// 此前仅监听聊天容器，列表滚动不会触发任何更新，导致滑块静止
watch(navigatorList, (el, oldEl) => {
  oldEl?.removeEventListener('scroll', updateScrollbar)
  el?.addEventListener('scroll', updateScrollbar, { passive: true })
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
  { immediate: true },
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
  // 悬浮面板内内容的可用宽度：264 - 左内边距 24 - 间距 8 - 短横容器 16 - 容器右留白 12
  --nav-content-width: 204px;

  position: absolute;
  top: 50%;
  right: 16px;
  transform: translateY(-50%);
  z-index: 5;
  // 折叠态宽度 = 短横容器 26 + 滚动条区 8 = 34（与 DS 一致），内容右缘在窗口外被裁切
  width: 34px;
  // 高度随列表内容自适应（上限由列表 max-height 控制），消息较少时不产生留白
  border-radius: 8px;
  overflow: hidden;
  user-select: none;
  display: flex;
  // 列表固定宽度、右缘对齐根容器，折叠时左侧溢出部分被裁切，
  // 悬浮时根容器宽度过渡向左"揭示"内容——内容自身位置不动，无滑动动画
  justify-content: flex-end;
  transition: all 0.2s;

  &:hover {
    width: 264px;
    background-color: var(--el-bg-color);
    box-shadow: var(--el-box-shadow-light);

    // 滚动条滑块仅悬浮展开时展示
    .message-navigator-scrollbar {
      opacity: 1;
      pointer-events: auto;
    }
  }

  // 离屏测量层：复现悬浮态的内容宽度与单行省略样式，不参与展示与交互
  .message-navigator-measure {
    position: absolute;
    left: -9999px;
    top: 0;
    width: var(--nav-content-width);
    visibility: hidden;
    pointer-events: none;

    span {
      display: block;
      overflow: hidden;
      white-space: nowrap;
      text-overflow: ellipsis;
      font-size: 13px;
    }
  }

  .message-navigator-list {
    flex-shrink: 0;
    width: 264px;
    // 高度随内容自适应、上限 300px：消息较少时列表收缩贴合内容，不产生留白
    max-height: 300px;
    padding: 15px 0 15px 24px;
    overflow-y: auto;
    // 原生滚动条隐藏，改用右侧覆盖式自定义滚动条（不占布局空间，短横位置与滚动条无关）
    scrollbar-width: none;

    &::-webkit-scrollbar {
      display: none;
    }
  }

  .message-navigator-scrollbar {
    position: absolute;
    top: 8px;
    right: 2px;
    width: 4px;
    height: 0;
    border-radius: 2px;
    // 滑块颜色对齐 DS（--scroll-color / --scroll-color-hover）
    background-color: rgba(0, 0, 0, 0.08);
    cursor: pointer;
    touch-action: none;
    // 默认隐藏，仅悬浮展开时展示（是否有滚动由 JS 控制 display）
    opacity: 0;
    pointer-events: none;
    // 高度与 top 由 JS 按滚动状态计算，此处做显隐与 hover 反馈
    transition:
      opacity 0.2s,
      background-color 0.2s;

    &:hover {
      background-color: rgba(0, 0, 0, 0.15);
    }
  }

  .message-navigator-item {
    display: flex;
    align-items: center;
    justify-content: flex-end;
    gap: 8px;
    height: 30px;
    flex-shrink: 0;
    cursor: pointer;

    .message-navigator-content {
      flex: 0 1 auto;
      min-width: 0;
      overflow: hidden;
      white-space: nowrap;
      text-overflow: ellipsis;
      font-size: 13px;
      line-height: 30px;
      color: var(--el-text-color-secondary);
      transition: color 0.2s;
    }

    .message-navigator-dash {
      // 固定 16px 占位（右留白 12 + 容器 16 + 间距 8 ≥ 折叠窗口 34，保证折叠态内容被完全裁切），
      // 视觉短横由伪元素右对齐绘制：活跃项全长 14px、非活跃项右半 7px，
      // 长度变化不改变布局，标题内容不随之偏移
      position: relative;
      flex-shrink: 0;
      width: 16px;
      height: 3px;
      // 与右侧滚动条滑块（right: 2px, 宽 4px）保持 6px 间隙
      margin-right: 12px;

      &::before {
        content: '';
        position: absolute;
        top: 0;
        right: 0;
        width: 7px;
        height: 100%;
        border-radius: 2px;
        background-color: var(--el-border-color-darker);
        transition:
          width 0.2s,
          background-color 0.2s;
      }
    }

    // 滚动位置命中：短横与内容同步显示为蓝色，且短横保持全长
    &.is-active {
      .message-navigator-content {
        color: var(--el-color-primary);
      }

      .message-navigator-dash::before {
        width: 14px;
        background-color: var(--el-color-primary);
      }
    }

    // 悬浮非活跃项：内容与短横同步显示为黑色（活跃项保持蓝色不受悬浮影响）
    &:hover:not(.is-active) {
      .message-navigator-content {
        color: var(--el-text-color-primary);
      }

      .message-navigator-dash::before {
        background-color: var(--el-text-color-primary);
      }
    }
  }
}
</style>

<style lang="scss">
// 完整内容弹层（teleport 至 body，需用全局样式）：限制尺寸，超出部分以省略号截断
.message-navigator-tooltip {
  max-width: 300px;
  display: -webkit-box;
  -webkit-box-orient: vertical;
  -webkit-line-clamp: 6;
  overflow: hidden;
  word-break: break-word;
}
</style>
