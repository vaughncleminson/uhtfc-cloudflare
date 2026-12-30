import type { Field } from 'payload'

export const FullName: Field = {
  type: 'ui',
  name: 'fullName',
  label: 'Full Name',
  admin: {
    disableListColumn: false,
    components: {
      Cell: '@/admin/components/FullNameCell#FullNameCell',
    },
  },
}
