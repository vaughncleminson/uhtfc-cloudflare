import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'

import { PaymentStatusCell } from '@/admin/components/Payments/PaymentStatusCell'

describe('PaymentStatusCell', () => {
  it('renders payment-received in green', () => {
    const markup = renderToStaticMarkup(
      createElement(PaymentStatusCell, { cellData: 'payment-received' }),
    )

    expect(markup).toBe('<span style="color:#22c55e">payment-received</span>')
  })

  it('does not colour other statuses', () => {
    const markup = renderToStaticMarkup(createElement(PaymentStatusCell, { cellData: 'pending' }))

    expect(markup).toBe('<span>pending</span>')
  })
})
