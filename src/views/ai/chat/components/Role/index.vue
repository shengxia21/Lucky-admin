<template>
  <el-drawer v-model="open" title="角色仓库" size="623px">
    <el-tabs v-model="activeTab" @tab-click="handleTabsClick" class="chat-role-tabs">
      <el-tab-pane label="我的角色" name="my-role">
        <role-list ref="myRoleListRef" role-type="my" @on-use="handleRoleUse" />
      </el-tab-pane>
      <el-tab-pane label="公共角色" name="public-role">
        <role-list ref="publicRoleListRef" role-type="public" @on-use="handleRoleUse" />
      </el-tab-pane>
    </el-tabs>
  </el-drawer>
</template>

<script setup>
import { ref } from 'vue'
import RoleList from './RoleList.vue'

const emits = defineEmits(['onUseRole'])

const open = ref(false)
const activeTab = ref('my-role')

const myRoleListRef = ref()
const publicRoleListRef = ref()

/** 打开角色仓库抽屉 */
const openDrawer = () => {
  open.value = true
}

/** Tab 切换 */
const handleTabsClick = (tab) => {
  activeTab.value = tab.paneName
  if (activeTab.value === 'my-role') {
    myRoleListRef.value.refresh()
  } else if (activeTab.value === 'public-role') {
    publicRoleListRef.value.refresh()
  }
}

/** 角色使用回调 */
const handleRoleUse = (role) => {
  emits('onUseRole', role)
  open.value = false
}

defineExpose({ openDrawer })
</script>

<style lang="scss" scoped>
.chat-role-tabs {
  height: 100%;

  :deep(.el-tabs__header) {
    margin: 0;
    padding: 0 12px;
  }

  :deep(.el-tabs__content) {
    height: calc(100% - 40px);
  }

  :deep(.el-tab-pane) {
    height: 100%;
  }
}
</style>
