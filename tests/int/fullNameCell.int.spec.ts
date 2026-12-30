import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'

import { FullNameCell } from '@/admin/components/FullNameCell'

describe('FullNameCell', () => {
  it('combines the first and last names', () => {
    const markup = renderToStaticMarkup(
      createElement(FullNameCell, {
        rowData: { firstName: 'Jane', lastName: 'Doe' },
      }),
    )

    expect(markup).toBe('<span>Jane Doe</span>')
  })
})
