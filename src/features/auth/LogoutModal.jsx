import ConfirmDialog from '../../shared/ui/ConfirmDialog'

export default function LogoutModal(props) {
  return (
    <ConfirmDialog {...props} title="Log out?" icon="👋" confirmLabel="Yes, log me out">
      You'll need to sign in again to access your career dashboard and AI mentor.
    </ConfirmDialog>
  )
}
