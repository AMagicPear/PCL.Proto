import { inject, onUnmounted, type InjectionKey } from 'vue'
import { pclText } from '@/api/pclLocale'
import { useModal } from '@/composables/useModal'

export interface NavActionRegistry {
  register: (kind: string, handler: () => unknown) => () => void
}

export const NAV_ACTION_REGISTRY: InjectionKey<NavActionRegistry> = Symbol('navActionRegistry')

/**
 * 页面注册左侧导航按钮（刷新 / 初始化）的实际行为。
 * 未注册时 SideNavLayout 保留默认行为（刷新重挂载页面、初始化弹未实现提示）。
 */
export function useNavAction(kind: string, handler: () => unknown) {
  const registry = inject<NavActionRegistry | null>(NAV_ACTION_REGISTRY, null)
  if (!registry) return
  onUnmounted(registry.register(kind, handler))
}

/** 为设置页注册统一的“初始化设置”确认弹窗与重置回调。 */
export function useInitializeAction(
  messageKey: string,
  onConfirm: () => unknown | Promise<unknown>,
) {
  const modal = useModal()
  useNavAction('initialize', async () => {
    if (modal.isOpen.value) return
    const result = await modal.open({
      title: pclText('Setup.Left.Reset.Title'),
      content: pclText(messageKey),
      buttons: [
        {
          type: 'tint',
          content: pclText('Common.Action.Confirm'),
          operation: () => modal.close(true),
        },
        {
          type: 'warn',
          content: pclText('Common.Action.Cancel'),
          operation: () => modal.close(false),
        },
      ],
    })
    if (result.confirmed) await onConfirm()
  })
}
