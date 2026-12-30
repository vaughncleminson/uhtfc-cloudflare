import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'

import { BooleanCell } from '@/admin/components/BooleanCell'

describe('BooleanCell', () => {
  it('renders true with the bright green admin colour', () => {
    const markup = renderToStaticMarkup(createElement(BooleanCell, { cellData: true }))

    expect(markup).toContain('color:#22c55e')
  })
})
