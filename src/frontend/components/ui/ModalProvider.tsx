'use client'

import { createContext, ReactNode, useContext, useState } from 'react'
import Button from './Button'

type ConfirmOptions = {
  title?: string
  message: string | ReactNode

  cancelTitle?: string
  confirmTitle?: string

  cancelUrl?: string
  confirmUrl?: string

  showCancelButton?: boolean
}

type ConfirmContextType = {
  confirm: (options: ConfirmOptions) => Promise<boolean>
}

const ConfirmContext = createContext<ConfirmContextType | null>(null)

export function ConfirmProvider({ children }: { children: ReactNode }) {
  const [options, setOptions] = useState<ConfirmOptions | null>(null)
  const [resolver, setResolver] = useState<((value: boolean) => void) | null>(null)

  const confirm = (options: ConfirmOptions) => {
    setOptions({
      showCancelButton: true,
      ...options,
    })

    return new Promise<boolean>((resolve) => {
      setResolver(() => resolve)
    })
  }

  const handleClose = (result: boolean) => {
    resolver?.(result)
    setResolver(null)
    setOptions(null)
  }

  const handleCancel = () => {
    if (options?.cancelUrl) {
      // Force a native clean browser redirect
      // This wipes the state completely and loads the new URL cleanly
      window.location.assign(options.cancelUrl)
    } else {
      handleClose(false)
    }
  }

  const handleConfirm = () => {
    if (options?.confirmUrl) {
      // Force a native clean browser redirect
      // This eliminates Next.js component unmounting state conflicts
      window.location.assign(options.confirmUrl)
    } else {
      handleClose(true)
    }
  }

  return (
    <ConfirmContext.Provider value={{ confirm }}>
      {children}

      {options && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60">
          <div className="w-full max-w-md rounded-md bg-slate-700 p-6">
            <h2 className="text-lg font-semibold uppercase text-white">
              {options.title ?? 'Confirm'}
            </h2>

            <div className="mt-3 text-center text-white">{options.message}</div>

            <div className="mt-6 flex gap-3">
              {options.showCancelButton && (
                <Button
                  className="w-full bg-slate-800 hover:bg-slate-900"
                  title={options.cancelTitle ?? 'Cancel'}
                  onClick={handleCancel}
                />
              )}

              <Button
                className="w-full"
                title={options.confirmTitle ?? 'Continue'}
                onClick={handleConfirm}
              />
            </div>
          </div>
        </div>
      )}
    </ConfirmContext.Provider>
  )
}

export function useConfirm() {
  const context = useContext(ConfirmContext)

  if (!context) {
    throw new Error('useConfirm must be used within ConfirmProvider')
  }

  return context.confirm
}
