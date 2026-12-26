'use client'

import { orderAtom } from '@/frontend/atoms/orderAtom'
import { settingsAtom } from '@/frontend/atoms/settingsAtom'
import { userAtom } from '@/frontend/atoms/userAtom'
import { useSetAtom } from 'jotai'
import { RESET } from 'jotai/utils'
import Link from 'next/link'
import { useRouter } from 'next/navigation'

export default function Logout() {
  const router = useRouter()
  const resetOrder = useSetAtom(orderAtom)
  const resetSettings = useSetAtom(settingsAtom)
  const resetUser = useSetAtom(userAtom)

  const logout = async () => {
    try {
      const response = await fetch('/api/logout', {
        method: 'POST',
        credentials: 'include',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({}),
      })

      if (!response.ok) {
        throw new Error(`Logout failed with status ${response.status}`)
      }

      resetOrder(RESET)
      resetSettings(RESET)
      resetUser(RESET)
      router.push('/')
      router.refresh()
    } catch (error) {
      console.error('Unable to log out', error)
    }
  }

  return (
    <Link
      className="hover:text-slate-300 cursor-pointer"
      href="/profile/logout"
      onClick={(event) => {
        event.preventDefault()
        void logout()
      }}
    >
      Logout
    </Link>
  )
}
