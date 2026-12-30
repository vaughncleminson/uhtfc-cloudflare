import type { DefaultServerCellComponentProps } from 'payload'

export function PaymentStatusCell({ cellData }: Pick<DefaultServerCellComponentProps, 'cellData'>) {
  const status = typeof cellData === 'string' ? cellData : ''

  return (
    <span style={status === 'payment-received' ? { color: '#22c55e' } : undefined}>{status}</span>
  )
}

export default PaymentStatusCell
