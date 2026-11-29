<template>
  <div class="p-2 app-container">
    <el-card shadow="hover" class="table-panel">
      <template #header>
        <div class="toolbar-shell">
          <div class="table-heading">
            <span class="panel-kicker">Resource Grant</span>
            <h3>资源授权</h3>
            <p>与菜单权限并行：菜单决定能不能进功能，这里决定能不能用某个具体资源。</p>
          </div>
        </div>
      </template>

      <el-alert type="info" :closable="false" show-icon class="grant-tip">
        <template #title>
          未配置授权的资源默认不限制；一旦配置了角色或用户，只有被授权的对象可以使用它。
        </template>
      </el-alert>

      <el-form label-width="110px" class="grant-form">
        <el-form-item label="资源类型">
          <el-radio-group v-model="resourceType" @change="onTypeChange">
            <el-radio v-for="dict in ai_resource_type" :key="dict.value" :value="dict.value">{{ dict.label }}</el-radio>
          </el-radio-group>
        </el-form-item>

        <el-form-item label="选择资源">
          <el-select
            v-model="resourceId"
            filterable
            placeholder="请选择要配置的资源"
            style="width: 100%"
            :loading="optionLoading"
            @change="loadGrants"
          >
            <el-option v-for="item in resourceOptions" :key="item.id" :label="item.name" :value="item.id" />
          </el-select>
        </el-form-item>

        <el-form-item label="授权角色">
          <el-select v-model="roleIds" multiple filterable placeholder="按角色批量授权" style="width: 100%">
            <el-option v-for="item in roleOptions" :key="item.roleId" :label="item.roleName" :value="item.roleId" />
          </el-select>
        </el-form-item>

        <el-form-item label="授权用户">
          <el-select v-model="userIds" multiple filterable placeholder="按用户单独授权" style="width: 100%">
            <el-option v-for="item in userOptions" :key="item.userId" :label="userLabel(item)" :value="item.userId" />
          </el-select>
          <div class="form-tip">
            {{ grantStateText }}
          </div>
        </el-form-item>

        <el-form-item>
          <el-button type="primary" :loading="saving" :disabled="!resourceId" @click="handleSave">保存授权</el-button>
          <el-button :disabled="!resourceId" @click="handleClear">清空授权</el-button>
        </el-form-item>
      </el-form>
    </el-card>
  </div>
</template>

<script setup name="AiResourceGrant" lang="ts">
import { optionAgent } from '@/api/ai/agent';
import type { AgentVO } from '@/api/ai/agent/types';
import { listGrantByResource, saveGrants } from '@/api/ai/grant';
import { optionKb } from '@/api/ai/knowledge';
import type { KnowledgeBaseVO } from '@/api/ai/knowledge/types';
import { optionModel } from '@/api/ai/model';
import type { ModelVO } from '@/api/ai/model/types';
import { AiResourceTypeEnum } from '@/api/ai/enums';
import { optionSelect as optionSelectRole } from '@/api/system/role';
import type { RoleVO } from '@/api/system/role/types';
import { optionSelect as optionSelectUser } from '@/api/system/user';
import type { UserVO } from '@/api/system/user/types';
import modal from '@/plugins/modal';
import { useDict } from '@/utils/dict';

const { ai_resource_type } = toRefs<any>(useDict('ai_resource_type'));

interface ResourceOption {
  id: number | string;
  name: string;
}

const resourceType = ref<string>(AiResourceTypeEnum.AGENT);
const resourceId = ref<number | string | undefined>(undefined);
const roleIds = ref<(number | string)[]>([]);
const userIds = ref<(number | string)[]>([]);
const resourceOptions = ref<ResourceOption[]>([]);
const roleOptions = ref<RoleVO[]>([]);
const userOptions = ref<UserVO[]>([]);
const optionLoading = ref(false);
const saving = ref(false);
const grantedCount = ref(0);

const grantStateText = computed(() => {
  if (!resourceId.value) {
    return '请先选择资源';
  }
  if (grantedCount.value === 0) {
    return '当前未配置授权，该资源对所有有菜单权限的人开放';
  }
  return `当前已限定 ${roleIds.value.length} 个角色、${userIds.value.length} 个用户，只有这些对象可以使用`;
});

const userLabel = (item: UserVO) => {
  if (!item.nickName && !item.userName) {
    return `用户 #${item.userId}`;
  }
  return `${item.nickName || item.userName}（${item.userName}）`;
};

// 角色下拉走 optionselect，一次取全部启用角色，不依赖分页接口
const loadRoles = async () => {
  const res = await optionSelectRole([]);
  roleOptions.value = res.data || [];
};

// 用户下拉同理，接口只返回 user_id / user_name / nick_name 三个字段
const loadUsers = async () => {
  const res = await optionSelectUser([]);
  userOptions.value = res.data || [];
};

const loadResources = async () => {
  optionLoading.value = true;
  resourceOptions.value = [];
  try {
    if (resourceType.value === AiResourceTypeEnum.AGENT) {
      const res = await optionAgent();
      resourceOptions.value = (res.data || []).map((item: AgentVO) => ({ id: item.agentId, name: item.agentName }));
    } else if (resourceType.value === AiResourceTypeEnum.KB) {
      const res = await optionKb();
      resourceOptions.value = (res.data || []).map((item: KnowledgeBaseVO) => ({ id: item.kbId, name: item.kbName }));
    } else {
      const res = await optionModel();
      resourceOptions.value = (res.data || []).map((item: ModelVO) => ({
        id: item.modelId,
        name: `${item.modelName}（${item.modelKey}）`
      }));
    }
  } finally {
    optionLoading.value = false;
  }
};

const onTypeChange = () => {
  resourceId.value = undefined;
  roleIds.value = [];
  userIds.value = [];
  grantedCount.value = 0;
  loadResources();
};

const loadGrants = async () => {
  if (!resourceId.value) {
    return;
  }
  const res = await listGrantByResource(resourceType.value, resourceId.value);
  const grants = res.data || [];
  roleIds.value = grants.filter(item => item.subjectType === 'role').map(item => item.subjectId);
  userIds.value = grants.filter(item => item.subjectType === 'user').map(item => item.subjectId);
  grantedCount.value = grants.length;
};

const handleSave = async () => {
  if (!resourceId.value) {
    return;
  }
  saving.value = true;
  try {
    await saveGrants({
      resourceType: resourceType.value,
      resourceId: resourceId.value,
      roleIds: roleIds.value,
      userIds: userIds.value
    });
    modal.msgSuccess(roleIds.value.length || userIds.value.length ? '授权已更新' : '已清空授权，该资源恢复为不限制');
    await loadGrants();
  } catch (e: any) {
    modal.msgError(e?.message || '保存失败');
  } finally {
    saving.value = false;
  }
};

const handleClear = async () => {
  await modal.confirm('清空后该资源对所有有菜单权限的人开放，是否继续？');
  roleIds.value = [];
  userIds.value = [];
  await handleSave();
};

onMounted(() => {
  loadRoles();
  loadUsers();
  loadResources();
});
</script>

<style lang="scss" scoped>
@use '@/assets/styles/components/page-shell' as pageShell;

@include pageShell.table-crud-page;

.grant-tip {
  margin-bottom: 18px;
}

.grant-form {
  max-width: 720px;
}

.form-tip {
  font-size: 12px;
  color: var(--el-text-color-secondary);
  line-height: 1.6;
  margin-top: 4px;
}
</style>
