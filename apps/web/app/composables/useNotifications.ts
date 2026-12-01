export type AppNotification = {
  id: string
  title: string
  href: string
  tone: 'warning' | 'info' | 'danger'
}

export function useNotifications() {
  const items = useState<AppNotification[]>('app-notifications', () => [
    { id: 'n1', title: 'Receiving variance on GRN-2610-018', href: '/make-and-trace/procurement/receipts/GRN-2610-018', tone: 'warning' },
    { id: 'n2', title: 'QC hold awaiting disposition', href: '/make-and-trace/quality', tone: 'info' },
    { id: 'n3', title: 'Overdue CRM follow-up', href: '/sell-and-settle/crm/activities', tone: 'danger' },
  ])
  return { items, count: computed(() => items.value.length) }
}
