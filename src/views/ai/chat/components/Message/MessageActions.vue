<template>
  <!-- 消息操作行：内置复制/删除，差异操作通过默认 slot 扩展（User 的编辑、Assistant 的元信息） -->
  <div class="chat-message-actions" :class="{ 'is-reverse': reverse }">
    <el-tooltip content="复制" :placement="placement">
      <el-button
        class="chat-message-action-btn"
        link
        v-copyText="() => item.content"
        v-copyText:callback="copyTextSuccess"
      >
        <el-icon size="17"><DocumentCopy /></el-icon>
      </el-button>
    </el-tooltip>
    <!-- .stop 阻止冒泡到分组容器：onDelete 已进入勾选模式并预选当前组，
         若事件继续冒泡会触发 handleSelectGroup 把刚预选的组又取消掉 -->
    <el-tooltip
      v-if="item.id > 0 && !chatStore.messageSelectMode"
      content="删除"
      :placement="placement"
    >
      <el-button class="chat-message-action-btn" link @click.stop="onDelete()">
        <el-icon size="17"><Delete /></el-icon>
      </el-button>
    </el-tooltip>
    <slot />
  </div>
</template>

<script setup>
import { useMessageActions } from '../../composables/useMessageActions.js'
import useChatStore from '@/store/modules/chat'

const chatStore = useChatStore()

const props = defineProps({
  /** 消息对象 */
  item: {
    type: Object,
    required: true,
  },
  /** tooltip 展示方位（用户消息在下方，助手消息在上方） */
  placement: {
    type: String,
    default: 'top',
  },
  /** 是否反转排列（用户消息靠右展示） */
  reverse: {
    type: Boolean,
    default: false,
  },
})

const { onDelete, copyTextSuccess } = useMessageActions(props.item)
</script>

<style lang="scss" scoped>
.chat-message-actions {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-top: 8px;

  // 用户消息：整体靠右，按钮紧凑排列
  &.is-reverse {
    flex-direction: row-reverse;
    gap: 2px;

    .chat-message-action-btn {
      width: 26px;
      height: 26px;
      padding: 0;
      justify-content: center;
    }
  }

  .chat-message-action-btn {
    display: flex;
    margin: 0;
    align-items: center;
    background: transparent;
    cursor: pointer;

    &:hover {
      background-color: var(--el-fill-color-lighter);
    }
  }
}
</style>
