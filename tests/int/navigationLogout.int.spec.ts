import { cleanup, fireEvent, render, waitFor, within } from '@testing-library/react'
import { createElement } from 'react'
import { afterEach, describe, expect, it, vi } from 'vitest'

import Nav from '@/frontend/components/layout/Nav'

const { auth, push, refresh } = vi.hoisted(() => ({
  auth: { user: { firstName: 'Member', role: 'member' } as null | Record<string, unknown> },
  push: vi.fn(),
  refresh: vi.fn(),
}))

vi.mock('next/navigation', () => ({
  useRouter: () => ({ push, refresh }),
}))

vi.mock('@/frontend/components/ui/AuthProvider', () => ({
  useAuth: () => auth,
}))

vi.mock('@/frontend/components/ui/ModalProvider', () => ({
  useConfirm: () => vi.fn(),
}))

afterEach(() => {
  auth.user = { firstName: 'Member', role: 'member' }
  cleanup()
  vi.unstubAllGlobals()
  vi.clearAllMocks()
})

describe('navigation logout', () => {
  it.each([
    { menu: 'mobile', link: '/profile/logout' },
    { menu: 'mobile', link: 'profile/logout' },
    { menu: 'desktop', link: '/profile/logout' },
    { menu: 'desktop', link: 'profile/logout' },
  ])('logs out from the $menu menu with link $link', async ({ menu, link }) => {
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({}),
    })
    vi.stubGlobal('fetch', fetchMock)

    const { container } = render(
      createElement(Nav, {
        navigation: [
          {
            title: 'Profile',
            auth: true,
            children: [{ title: 'Logout', link }],
          },
        ],
      }),
    )
    const nav = container.querySelector<HTMLElement>(
      menu === 'mobile' ? '.md\\:hidden' : '.md\\:block',
    )
    if (!nav) throw new Error(`${menu} navigation not found`)

    if (menu === 'mobile') {
      fireEvent.click(within(nav).getByRole('button', { name: 'Open menu' }))
      fireEvent.click(within(nav).getByText('Profile'))
    } else {
      fireEvent.click(within(nav).getByText('Member (member)'))
    }
    const logout = within(nav).getByText('Logout')
    expect(logout.closest('a')?.getAttribute('href')).toBe('/profile/logout')
    fireEvent.click(logout)

    await waitFor(() => {
      expect(fetchMock).toHaveBeenCalledWith(
        '/api/logout',
        expect.objectContaining({ method: 'POST', credentials: 'include' }),
      )
      expect(push).toHaveBeenCalledWith('/')
      expect(refresh).toHaveBeenCalled()
    })
  })

  it('hides an open authenticated submenu after the user is logged out', async () => {
    const navigation = [
      { title: 'Login/Signup', link: '/#login', auth: false },
      {
        title: 'Profile',
        auth: true,
        children: [
          { title: 'Profile', link: '/profile/my-profile' },
          { title: 'Bookings', link: '/profile/my-bookings' },
        ],
      },
    ]
    const { container, rerender } = render(createElement(Nav, { navigation }))
    const mobileNav = container.querySelector<HTMLElement>('.md\\:hidden')
    if (!mobileNav) throw new Error('Mobile navigation not found')

    fireEvent.click(within(mobileNav).getByRole('button', { name: 'Open menu' }))
    fireEvent.click(within(mobileNav).getByText('Profile'))
    expect(within(mobileNav).getByText('Bookings')).toBeTruthy()

    auth.user = null
    rerender(createElement(Nav, { navigation }))

    await waitFor(() => {
      expect(within(mobileNav).queryByText('Profile')).toBeNull()
      expect(within(mobileNav).queryByText('Bookings')).toBeNull()
    })
  })
})
