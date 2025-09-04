import React, { useState, useEffect } from 'react';
import {
  ChatBubbleLeftRightIcon,
  UserGroupIcon,
  CogIcon,
  ExclamationTriangleIcon,
  DocumentTextIcon,
  GlobeAltIcon
} from '@heroicons/react/24/outline';
import { dashboardAPI } from '../services/api';
import socketService from '../services/socket';

const StatCard = ({ title, value, icon: Icon, color = 'blue' }) => {
  const colorClasses = {
    blue: 'bg-blue-500',
    green: 'bg-green-500',
    yellow: 'bg-yellow-500',
    red: 'bg-red-500',
    purple: 'bg-purple-500',
    gray: 'bg-gray-500'
  };

  return (
    <div className="card">
      <div className="flex items-center">
        <div className="flex-shrink-0">
          <div className={`p-3 rounded-lg ${colorClasses[color]}`}>
            <Icon className="h-6 w-6 text-white" />
          </div>
        </div>
        <div className="ml-4 flex-1">
          <div className="text-sm font-medium text-gray-600">{title}</div>
          <div className="text-2xl font-bold text-gray-900">{value}</div>
        </div>
      </div>
    </div>
  );
};

const Dashboard = () => {
  const [stats, setStats] = useState({
    totalConversations: 0,
    activeConversations: 0,
    automationActive: 0,
    blockedConversations: 0,
    todayMessages: 0,
    connectedPages: 0
  });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadDashboardData();

    const handleNewMessage = () => {
      loadDashboardData();
    };

    const handleAutomationStarted = () => {
      setStats(prev => ({
        ...prev,
        automationActive: prev.automationActive + 1
      }));
    };

    const handleCustomerBlocked = () => {
      setStats(prev => ({
        ...prev,
        blockedConversations: prev.blockedConversations + 1,
        automationActive: Math.max(0, prev.automationActive - 1)
      }));
    };

    socketService.on('newMessage', handleNewMessage);
    socketService.on('automationStarted', handleAutomationStarted);
    socketService.on('customerBlocked', handleCustomerBlocked);

    return () => {
      socketService.off('newMessage', handleNewMessage);
      socketService.off('automationStarted', handleAutomationStarted);
      socketService.off('customerBlocked', handleCustomerBlocked);
    };
  }, []);

  const loadDashboardData = async () => {
    try {
      const response = await dashboardAPI.getDashboard();
      setStats(response.data);
    } catch (error) {
      console.error('Failed to load dashboard data:', error);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600"></div>
      </div>
    );
  }

  return (
    <div>
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-gray-900">แดshบอร์ด</h1>
        <p className="mt-2 text-sm text-gray-600">
          ภาพรวมของระบบส่งข้อความอัตโนมัติ
        </p>
      </div>

      <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
        <StatCard
          title="การสนทนาทั้งหมด"
          value={stats.totalConversations}
          icon={ChatBubbleLeftRightIcon}
          color="blue"
        />
        
        <StatCard
          title="การสนทนาที่ใช้งานอยู่"
          value={stats.activeConversations}
          icon={UserGroupIcon}
          color="green"
        />
        
        <StatCard
          title="ระบบอัตโนมัติทำงาน"
          value={stats.automationActive}
          icon={CogIcon}
          color="yellow"
        />
        
        <StatCard
          title="ลูกค้าที่ถูกบล็อก"
          value={stats.blockedConversations}
          icon={ExclamationTriangleIcon}
          color="red"
        />
        
        <StatCard
          title="ข้อความวันนี้"
          value={stats.todayMessages}
          icon={DocumentTextIcon}
          color="purple"
        />
        
        <StatCard
          title="เพจที่เชื่อมต่อ"
          value={stats.connectedPages}
          icon={GlobeAltIcon}
          color="gray"
        />
      </div>

      <div className="mt-8 grid grid-cols-1 gap-8 lg:grid-cols-2">
        <div className="card">
          <h3 className="text-lg font-medium text-gray-900 mb-4">คำแนะนำการใช้งาน</h3>
          <ul className="space-y-3 text-sm text-gray-600">
            <li className="flex items-start">
              <div className="flex-shrink-0 w-2 h-2 bg-primary-500 rounded-full mt-2 mr-3"></div>
              <span>เชื่อมต่อ Facebook Page ของคุณในหน้าตั้งค่า</span>
            </li>
            <li className="flex items-start">
              <div className="flex-shrink-0 w-2 h-2 bg-primary-500 rounded-full mt-2 mr-3"></div>
              <span>สร้างลำดับข้อความติดตามในหน้าลำดับข้อความ</span>
            </li>
            <li className="flex items-start">
              <div className="flex-shrink-0 w-2 h-2 bg-primary-500 rounded-full mt-2 mr-3"></div>
              <span>ติดตามการสนทนาในหน้าการสนทนา</span>
            </li>
            <li className="flex items-start">
              <div className="flex-shrink-0 w-2 h-2 bg-primary-500 rounded-full mt-2 mr-3"></div>
              <span>ใช้ปุ่มหยุด/เปิดระบบอัตโนมัติตามต้องการ</span>
            </li>
          </ul>
        </div>

        <div className="card">
          <h3 className="text-lg font-medium text-gray-900 mb-4">สถานะระบบ</h3>
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <span className="text-sm text-gray-600">ระบบอัตโนมัติ</span>
              <span className="badge-green">ทำงานปกติ</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-sm text-gray-600">การเชื่อมต่อฐานข้อมูล</span>
              <span className="badge-green">เชื่อมต่อแล้ว</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-sm text-gray-600">WebSocket</span>
              <span className="badge-green">เชื่อมต่อแล้ว</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Dashboard;