import { useEffect, useState } from 'react'
import FormField from './FormField'

export default function SearchField({ onSearch, ...props }) {
  const [value, setValue] = useState('')
  useEffect(() => {
    const timer = setTimeout(() => onSearch(value), 200)
    return () => clearTimeout(timer)
  }, [value, onSearch])
  return <FormField {...props} type="search" value={value} onChange={event => setValue(event.target.value)} />
}
