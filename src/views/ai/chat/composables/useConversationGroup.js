/** 时间分组标签 */
const GROUP_LABELS = {
  pinned: '置顶',
  today: '今天',
  oneDay: '一天前',
  threeDays: '三天前',
  sevenDays: '七天前',
  thirtyDays: '三十天前'
}

/** 时间间隔常量（毫秒） */
const ONE_DAY = 24 * 60 * 60 * 1000
const THREE_DAYS = 3 * ONE_DAY
const SEVEN_DAYS = 7 * ONE_DAY
const THIRTY_DAYS = 30 * ONE_DAY

/**
 * 按 createTime 将对话列表分组（置顶、今天、一天前...三十天前），
 * 各组内部保持传入顺序（调用方自行排序后再传入）。
 */
export function groupByCreateTime(list) {
  const groupMap = {
    [GROUP_LABELS.pinned]: [],
    [GROUP_LABELS.today]: [],
    [GROUP_LABELS.oneDay]: [],
    [GROUP_LABELS.threeDays]: [],
    [GROUP_LABELS.sevenDays]: [],
    [GROUP_LABELS.thirtyDays]: []
  }
  const now = Date.now()

  for (const conversation of list) {
    if (conversation.pinned) {
      groupMap[GROUP_LABELS.pinned].push(conversation)
      continue
    }
    const diff = now - new Date(conversation.createTime).getTime()
    if (diff < ONE_DAY) {
      groupMap[GROUP_LABELS.today].push(conversation)
    } else if (diff < THREE_DAYS) {
      groupMap[GROUP_LABELS.oneDay].push(conversation)
    } else if (diff < SEVEN_DAYS) {
      groupMap[GROUP_LABELS.threeDays].push(conversation)
    } else if (diff < THIRTY_DAYS) {
      groupMap[GROUP_LABELS.sevenDays].push(conversation)
    } else {
      groupMap[GROUP_LABELS.thirtyDays].push(conversation)
    }
  }
  return groupMap
}
