import { redirect } from 'next/navigation'
import { getAdminSession } from '@/lib/auth'
import AdminLayout from '@/components/admin/AdminLayout'

export default async function DashboardLayout({
    children,
}: {
    children: React.ReactNode
}) {
    const session = await getAdminSession()

    // 未登录则跳转到登录页
    if (!session) {
        redirect('/admin/login')
    }

    return <AdminLayout session={session}>{children}</AdminLayout>
}
