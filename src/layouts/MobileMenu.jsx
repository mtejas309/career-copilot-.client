import { useRef } from 'react'
import { Menu, X } from 'lucide-react'
import Sidebar from './Sidebar'

export default function MobileMenu() {
  const ref = useRef(null)
  return (
    <>
      <button aria-label="Open navigation" aria-haspopup="dialog" className="p-2"
        onClick={() => ref.current.showModal()}><Menu size={20} /></button>
      <dialog ref={ref} aria-label="Dashboard navigation"
        className="m-0 h-dvh max-h-dvh w-64 bg-white text-gray-900 backdrop:bg-black/50 dark:bg-gray-900 dark:text-white"
        onClick={event => {
          if (event.target === event.currentTarget || event.target.closest('a')) ref.current.close()
        }}>
        <button aria-label="Close navigation" className="absolute right-1 top-4 z-50 p-2"
          onClick={() => ref.current.close()}><X size={18} /></button>
        <Sidebar mobile />
      </dialog>
    </>
  )
}
