import type { DefaultServerCellComponentProps } from 'payload'

export function FullNameCell({ rowData }: Pick<DefaultServerCellComponentProps, 'rowData'>) {
  const fullName = [rowData?.firstName, rowData?.lastName]
    .filter((value): value is string => typeof value === 'string' && value.length > 0)
    .join(' ')

  return <span>{fullName || '-'}</span>
}

export default FullNameCell
