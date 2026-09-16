<template>
  <div
    class="chat-aside-item"
    :class="{
      'chat-aside-item--active': isActive,
      'chat-aside-item--streaming': showStreamingIndicator,
    }"
    @click="batchMode ? $emit('toggle', conversation.id) : $emit('select', conversation.id)"
  >
    <div class="chat-aside-item-info">
      <!-- 批量管理模式：圆形选择框替代头像 -->
      <span v-if="batchMode" class="chat-aside-item-checkbox" :class="{ 'is-checked': checked }">
        <el-icon v-if="checked"><Check /></el-icon>
      </span>
      <img v-else class="chat-aside-item-avatar" :src="avatarUrl" />
      <span class="chat-aside-item-title">
        {{ conversation.title }}
      </span>
      <div v-if="!batchMode" class="chat-aside-item-trigger">
        <!-- 流式渲染中加载标识：覆盖操作按钮，hover 时隐藏露出原操作按钮 -->
        <div v-if="showStreamingIndicator" class="chat-aside-item-streaming" @click.stop>
          <el-icon class="is-loading"><Loading /></el-icon>
        </div>
        <el-dropdown
          trigger="click"
          placement="bottom-end"
          popper-class="chat-aside-popper"
          @command="cmd => $emit('command', cmd, conversation)"
        >
          <el-button class="chat-aside-more-btn" link @click.stop>
            <el-icon><MoreFilled /></el-icon>
          </el-button>
          <template #dropdown>
            <el-dropdown-menu>
              <el-dropdown-item :command="conversation.pinned === YesNo.YES ? 'unpin' : 'pin'">
                <el-icon>
                  <Top v-if="conversation.pinned !== YesNo.YES" />
                  <Bottom v-if="conversation.pinned === YesNo.YES" />
                </el-icon>
                {{ conversation.pinned === YesNo.YES ? '取消' : '置顶' }}
              </el-dropdown-item>
              <el-dropdown-item command="edit">
                <el-icon><Edit /></el-icon>
                编辑
              </el-dropdown-item>
              <el-dropdown-item command="delete" style="color: var(--el-color-danger)">
                <el-icon><Delete /></el-icon>
                删除
              </el-dropdown-item>
            </el-dropdown-menu>
          </template>
        </el-dropdown>
      </div>
    </div>
  </div>
</template>

<script setup>
import { computed } from 'vue'
import roleAvatarDefaultImg from '@/assets/images/chat/gpt.png'
import { YesNo } from '@/enums/system'

/**
 * 单条对话项：头像 + 标题 + 更多操作 dropdown
 * 批量管理模式下以圆形选择框替代头像，点击切换选中状态
 * 通过 select / toggle / command 事件与父级通信，自身不持有业务逻辑。
 */
const props = defineProps({
  conversation: {
    type: Object,
    required: true,
  },
  isActive: {
    type: Boolean,
    default: false,
  },
  /** 对话是否正在进行流式渲染（用于显示加载标识） */
  inProgress: {
    type: Boolean,
    default: false,
  },
  /** 是否处于批量管理模式 */
  batchMode: {
    type: Boolean,
    default: false,
  },
  /** 批量管理模式下是否已选中 */
  checked: {
    type: Boolean,
    default: false,
  },
})

defineEmits(['select', 'toggle', 'command'])

// 处理头像 URL：有 avatar 则拼接 base API，否则使用默认头像
const avatarUrl = computed(() => {
  return props.conversation.avatar
    ? import.meta.env.VITE_APP_BASE_API + props.conversation.avatar
    : roleAvatarDefaultImg
})

/**
 * 是否显示流式渲染中加载标识
 * 对话正在进行流式渲染时默认展示，hover 时隐藏露出原操作按钮
 */
const showStreamingIndicator = computed(() => props.inProgress)
</script>

<style lang="scss" scoped>
.chat-aside-item {
  margin-top: 4px;
  position: relative;
  display: flex;
  align-items: center;
  justify-content: space-between;
  height: 36px;
  padding: 0 8px;
  border-radius: var(--el-border-radius-base);
  cursor: pointer;
  transition: background-color 0.2s ease;

  &:hover {
    background-color: var(--chat-aside-item-hover-bg);

    .chat-aside-item-info {
      .chat-aside-item-trigger {
        opacity: 1;
        pointer-events: auto;

        // 同步加载标识背景为 hover 态，避免与 item 背景色不一致产生色差
        .chat-aside-item-streaming {
          background-color: var(--chat-aside-item-hover-bg);
        }
      }
    }
  }

  &.chat-aside-item--active {
    background-color: var(--chat-aside-item-active-bg);
    border: 1px solid var(--chat-aside-item-active-border);

    .chat-aside-item-info {
      .chat-aside-item-title {
        color: var(--chat-aside-item-active-title-color);
      }

      // 同步加载标识背景为激活态（含 hover，此时 item 背景仍为激活色），避免产生色差
      .chat-aside-item-trigger {
        .chat-aside-item-streaming {
          background-color: var(--chat-aside-item-active-bg);
        }
      }
    }
  }

  // 流式渲染中：持续显示 trigger（含加载标识），不依赖父级 hover
  &.chat-aside-item--streaming {
    .chat-aside-item-info {
      .chat-aside-item-trigger {
        opacity: 1;
        pointer-events: auto;
      }
    }
  }

  .chat-aside-item-info {
    display: flex;
    align-items: center;
    min-width: 0;
    flex: 1;

    .chat-aside-item-avatar {
      width: 24px;
      height: 24px;
      border-radius: var(--el-border-radius-base);
      flex-shrink: 0;
    }

    // 批量管理模式圆形选择框
    .chat-aside-item-checkbox {
      display: flex;
      align-items: center;
      justify-content: center;
      width: 18px;
      height: 18px;
      margin: 0 3px;
      border: 1px solid var(--el-border-color);
      border-radius: 50%;
      background-color: var(--el-bg-color);
      color: var(--el-color-white);
      font-size: 12px;
      flex-shrink: 0;
      transition: all 0.15s ease;

      &:hover {
        border-color: var(--el-color-primary);
      }

      &.is-checked {
        border-color: var(--el-color-primary);
        background-color: var(--el-color-primary);
      }
    }

    .chat-aside-item-title {
      flex: 1;
      min-width: 0;
      padding: 0 8px;
      font-size: 14px;
      font-weight: 400;
      color: var(--el-text-color-regular);
      overflow: hidden;
      white-space: nowrap;
      text-overflow: ellipsis;
    }

    .chat-aside-item-trigger {
      position: relative;
      display: flex;
      align-items: center;
      flex-shrink: 0;
      opacity: 0;
      pointer-events: none;
      transition: opacity 0.15s ease;

      .chat-aside-more-btn {
        padding: 2px;
        z-index: 1;
      }

      // 流式渲染中加载标识：absolute 覆盖操作按钮，hover trigger 时隐藏露出操作按钮
      .chat-aside-item-streaming {
        position: absolute;
        inset: 0;
        display: flex;
        align-items: center;
        justify-content: center;
        color: var(--el-color-primary);
        // 背景与对话列表区域一致，避免透出下方操作按钮
        background-color: var(--chat-aside-bg);
        z-index: 2;
        transition: opacity 0.15s ease;
      }

      // hover trigger 时隐藏加载标识，露出原操作按钮
      &:hover .chat-aside-item-streaming {
        opacity: 0;
        pointer-events: none;
      }
    }
  }
}
</style>
