export function filterUsers(users, search) {
  const term = search.trim().toLowerCase()
  if (!term) return users
  return users.filter(user => [user.name, user.email, user.role].some(
    value => value?.toLowerCase().includes(term),
  ))
}
