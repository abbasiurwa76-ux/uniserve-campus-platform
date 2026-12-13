import { motion } from 'framer-motion'
import { 
  TrendingUp, 
  Users, 
  FileText, 
  Calendar, 
  AlertTriangle,
  CheckCircle,
  Clock,
  Brain
} from 'lucide-react'
import { StatCard } from '@/components/ui/StatCard'
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/Card'
import { StatusBadge } from '@/components/ui/StatusBadge'
import { ComplaintStatus } from '@/utils/constants'

// Mock data - would come from API
const stats = {
  totalUsers: 2547,
  activeComplaints: 42,
  pendingBookings: 15,
  aiAccuracy: 91.2,
  complaintsToday: 8,
  resolvedToday: 12,
}

const recentComplaints = [
  { id: '1', title: 'WiFi not working', status: 'SUBMITTED' as ComplaintStatus, user: 'John Doe', time: '5 min ago' },
  { id: '2', title: 'AC broken', status: 'IN_PROGRESS' as ComplaintStatus, user: 'Jane Smith', time: '15 min ago' },
  { id: '3', title: 'Lost ID card', status: 'ASSIGNED' as ComplaintStatus, user: 'Bob Johnson', time: '1 hour ago' },
]

export function AdminDashboard() {
  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-3xl font-bold text-[var(--text-primary)] mb-2">Admin Dashboard</h1>
        <p className="text-[var(--text-secondary)]">System overview and key metrics</p>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
        >
          <StatCard
            title="Total Users"
            value={stats.totalUsers}
            icon={Users}
            trend={{ value: 12, isPositive: true }}
            description="vs last month"
          />
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
        >
          <StatCard
            title="Active Complaints"
            value={stats.activeComplaints}
            icon={FileText}
            description={`${stats.complaintsToday} submitted today`}
          />
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3 }}
        >
          <StatCard
            title="Pending Bookings"
            value={stats.pendingBookings}
            icon={Calendar}
            description="Awaiting approval"
          />
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.4 }}
        >
          <StatCard
            title="AI Accuracy"
            value={`${stats.aiAccuracy}%`}
            icon={Brain}
            trend={{ value: 1.2, isPositive: true }}
            description="Classification accuracy"
          />
        </motion.div>
      </div>

      <div className="grid lg:grid-cols-2 gap-6">
        {/* Recent Complaints */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.5 }}
        >
          <Card>
            <CardHeader>
              <CardTitle>Recent Complaints</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {recentComplaints.map((complaint) => (
                  <div
                    key={complaint.id}
                    className="flex items-center justify-between p-3 rounded-lg hover:bg-[var(--bg-secondary)] transition-colors"
                  >
                    <div className="flex-1">
                      <p className="font-medium text-[var(--text-primary)] mb-1">
                        {complaint.title}
                      </p>
                      <p className="text-sm text-[var(--text-tertiary)]">
                        {complaint.user} • {complaint.time}
                      </p>
                    </div>
                    <StatusBadge status={complaint.status} />
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </motion.div>

        {/* Quick Actions */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.6 }}
        >
          <Card>
            <CardHeader>
              <CardTitle>System Health</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-lg bg-green-100 dark:bg-green-900/30 flex items-center justify-center">
                      <CheckCircle className="w-5 h-5 text-green-600 dark:text-green-400" />
                    </div>
                    <div>
                      <p className="font-medium text-[var(--text-primary)]">Database</p>
                      <p className="text-sm text-[var(--text-tertiary)]">Operational</p>
                    </div>
                  </div>
                  <span className="text-sm font-medium text-green-600">99.9%</span>
                </div>

                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-lg bg-green-100 dark:bg-green-900/30 flex items-center justify-center">
                      <Brain className="w-5 h-5 text-green-600 dark:text-green-400" />
                    </div>
                    <div>
                      <p className="font-medium text-[var(--text-primary)]">AI Model</p>
                      <p className="text-sm text-[var(--text-tertiary)]">Running</p>
                    </div>
                  </div>
                  <span className="text-sm font-medium text-green-600">Active</span>
                </div>

                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-lg bg-amber-100 dark:bg-amber-900/30 flex items-center justify-center">
                      <Clock className="w-5 h-5 text-amber-600 dark:text-amber-400" />
                    </div>
                    <div>
                      <p className="font-medium text-[var(--text-primary)]">SLA Compliance</p>
                      <p className="text-sm text-[var(--text-tertiary)]">3 overdue</p>
                    </div>
                  </div>
                  <span className="text-sm font-medium text-amber-600">92%</span>
                </div>
              </div>
            </CardContent>
          </Card>
        </motion.div>
      </div>
    </div>
  )
}
