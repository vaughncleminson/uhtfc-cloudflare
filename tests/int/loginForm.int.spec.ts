import { cleanup, fireEvent, render, waitFor } from '@testing-library/react'
import { createElement } from 'react'
import { afterEach, describe, expect, it, vi } from 'vitest'

import LoginForm from '@/frontend/components/forms/loginForm'

const { push, refresh } = vi.hoisted(() => ({ push: vi.fn(), refresh: vi.fn() }))

vi.mock('next/navigation', () => ({
  useRouter: () => ({ push, refresh }),
}))

vi.mock('@/frontend/components/ui/ModalProvider', () => ({
  useConfirm: () => vi.fn(),
}))

afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
  vi.clearAllMocks()
})

describe('login form redirect', () => {
  it.each([
    { committeeMember: true, destination: '/dashboard' },
    { committeeMember: false, destination: '/' },
  ])(
    'redirects committeeMember=$committeeMember to $destination',
    async ({ committeeMember, destination }) => {
      vi.stubGlobal(
        'fetch',
        vi.fn().mockResolvedValue({
          json: async () => ({
            message: 'Authentication Passed',
            user: { committeeMember },
          }),
        }),
      )

      const { container, getByRole } = render(
        createElement(LoginForm, { setAuthType: vi.fn() }),
      )
      const email = container.querySelector<HTMLInputElement>('input[name="email"]')
      const password = container.querySelector<HTMLInputElement>('input[name="password"]')
      if (!email || !password) throw new Error('Login fields not found')

      fireEvent.change(email, { target: { value: 'member@example.com' } })
      fireEvent.change(password, { target: { value: 'password' } })
      fireEvent.click(getByRole('button', { name: 'LOGIN' }))

      await waitFor(() => {
        expect(push).toHaveBeenCalledWith(destination)
        expect(refresh).toHaveBeenCalled()
      })
    },
  )
})
