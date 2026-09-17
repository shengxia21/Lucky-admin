import { YesNo } from '@/enums/system'

/** 时间分组标签（固定分组顺序：置顶、今天、昨天、7天内、30天内） */
const GROUP_LABELS = {
  pinned: '置顶',
  today: '今天',
  yesterday: '昨天',
  sevenDays: '7天内',
  thirtyDays: '30天内',
}

/** 时间间隔常量（毫秒） */
const ONE_DAY = 24 * 60 * 60 * 1000

/** 取某个日期当天的 00:00:00（用于按自然日比较） */
function startOfDay(date) {
  const d = new Date(date)
  d.setHours(0, 0, 0, 0)
  return d
}

/** 将日期格式化为 YYYY-MM（年-月分组用） */
function formatYearMonth(date) {
  const y = date.getFullYear()
  const m = String(date.getMonth() + 1).padStart(2, '0')
  return `${y}-${m}`
}

/**
 * 按 updateTime 将对话列表分组：
 * 固定分组 [置顶、今天、昨天、7天内、30天内]，
 * 超过 30 天的再按 年-月（YYYY-MM）分组（最近的月份在前）。
 * 各组内部保持传入顺序（调用方自行按 updateTime 排序后再传入）。
 */
export function groupByUpdateTime(list) {
  // 固定分组（对象插入顺序即展示顺序）
  const groupMap = {
    [GROUP_LABELS.pinned]: [],
    [GROUP_LABELS.today]: [],
    [GROUP_LABELS.yesterday]: [],
    [GROUP_LABELS.sevenDays]: [],
    [GROUP_LABELS.thirtyDays]: [],
  }
  // 超过 30 天的按月归集
  const monthMap = {}
  const todayStart = startOfDay(new Date())

  for (const conversation of list) {
    // 置顶分组优先，独立于时间分组
    if (conversation.pinned === YesNo.YES) {
      groupMap[GROUP_LABELS.pinned].push(conversation)
      continue
    }
    const updateDate = new Date(conversation.updateTime)
    // 距离今天的自然日差值（0=今天，1=昨天）
    const diffDays = Math.floor((todayStart - startOfDay(updateDate)) / ONE_DAY)

    if (diffDays <= 0) {
      // 今天（含未来时间兜底）
      groupMap[GROUP_LABELS.today].push(conversation)
    } else if (diffDays === 1) {
      // 昨天
      groupMap[GROUP_LABELS.yesterday].push(conversation)
    } else if (diffDays < 7) {
      // 7 天内（2~6 天前）
      groupMap[GROUP_LABELS.sevenDays].push(conversation)
    } else if (diffDays < 30) {
      // 30 天内（7~29 天前）
      groupMap[GROUP_LABELS.thirtyDays].push(conversation)
    } else {
      // 超过 30 天，按 年-月 分组
      const key = formatYearMonth(updateDate)
      if (!monthMap[key]) {
        monthMap[key] = []
      }
      monthMap[key].push(conversation)
    }
  }

  // 月份分组按时间倒序插入（最近的月份排在最前）
  const monthKeys = Object.keys(monthMap).sort((a, b) => (a < b ? 1 : -1))
  for (const key of monthKeys) {
    groupMap[key] = monthMap[key]
  }

  return groupMap
}
