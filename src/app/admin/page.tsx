import { redirect } from 'next/navigation'

export default function AdminPage() {
    // 访问 /admin 时重定向到 /admin/dashboard
    redirect('/admin/dashboard')
}
