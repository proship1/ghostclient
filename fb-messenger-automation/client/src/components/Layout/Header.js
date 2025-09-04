import React, { useState, useEffect } from 'react';
import { Menu } from '@headlessui/react';
import { 
  Bars3Icon, 
  BellIcon, 
  UserCircleIcon,
  PowerIcon,
  PlayIcon,
  PauseIcon
} from '@heroicons/react/24/outline';
import { useAuth } from '../../contexts/AuthContext';
import { automationAPI } from '../../services/api';
import toast from 'react-hot-toast';
import socketService from '../../services/socket';

const Header = ({ setSidebarOpen }) => {
  const { user, logout } = useAuth();
  const [automationStatus, setAutomationStatus] = useState({ globalPause: false });
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    loadAutomationStatus();
    
    const handleAutomationToggle = (data) => {
      setAutomationStatus(prev => ({
        ...prev,
        globalPause: data.globalPause
      }));
    };

    socketService.on('automationToggle', handleAutomationToggle);

    return () => {
      socketService.off('automationToggle', handleAutomationToggle);
    };
  }, []);

  const loadAutomationStatus = async () => {
    try {
      const response = await automationAPI.getStatus();
      setAutomationStatus(response.data.status);
    } catch (error) {
      console.error('Failed to load automation status:', error);
    }
  };

  const toggleAutomation = async () => {
    setLoading(true);
    try {
      await automationAPI.toggleGlobal(!automationStatus.globalPause);
      setAutomationStatus(prev => ({
        ...prev,
        globalPause: !prev.globalPause
      }));
      
      toast.success(
        automationStatus.globalPause 
          ? 'เปิดระบบอัตโนมัติแล้ว' 
          : 'หยุดระบบอัตโนมัติแล้ว'
      );
    } catch (error) {
      toast.error('เกิดข้อผิดพลาดในการเปลี่ยนสถานะ');
    } finally {
      setLoading(false);
    }
  };

  const handleLogout = () => {
    logout();
    toast.success('ออกจากระบบสำเร็จ');
  };

  return (
    <div className="relative z-10 flex-shrink-0 flex h-16 bg-white shadow">
      <button
        type="button"
        className="px-4 border-r border-gray-200 text-gray-500 focus:outline-none focus:ring-2 focus:ring-inset focus:ring-primary-500 md:hidden"
        onClick={() => setSidebarOpen(true)}
      >
        <span className="sr-only">เปิดเมนู</span>
        <Bars3Icon className="h-6 w-6" />
      </button>
      
      <div className="flex-1 px-4 flex justify-between">
        <div className="flex-1 flex items-center">
          <button
            onClick={toggleAutomation}
            disabled={loading}
            className={`
              inline-flex items-center px-3 py-1.5 border text-sm font-medium rounded-md transition-colors
              ${automationStatus.globalPause
                ? 'border-green-300 text-green-700 bg-green-50 hover:bg-green-100'
                : 'border-red-300 text-red-700 bg-red-50 hover:bg-red-100'
              }
              ${loading ? 'opacity-50 cursor-not-allowed' : ''}
            `}
          >
            {loading ? (
              <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-current mr-2"></div>
            ) : automationStatus.globalPause ? (
              <PlayIcon className="h-4 w-4 mr-1" />
            ) : (
              <PauseIcon className="h-4 w-4 mr-1" />
            )}
            {automationStatus.globalPause ? 'เปิดระบบอัตโนมัติ' : 'หยุดระบบอัตโนมัติ'}
          </button>
        </div>
        
        <div className="ml-4 flex items-center md:ml-6 space-x-4">
          <button
            type="button"
            className="bg-white p-1 rounded-full text-gray-400 hover:text-gray-500 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-primary-500"
          >
            <span className="sr-only">ดูการแจ้งเตือน</span>
            <BellIcon className="h-6 w-6" />
          </button>

          <Menu as="div" className="ml-3 relative">
            <div>
              <Menu.Button className="max-w-xs bg-white flex items-center text-sm rounded-full focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-primary-500">
                <span className="sr-only">เปิดเมนูผู้ใช้</span>
                <div className="flex items-center space-x-3">
                  <UserCircleIcon className="h-8 w-8 text-gray-400" />
                  <div className="hidden md:block text-left">
                    <div className="text-sm font-medium text-gray-700">{user?.businessName || 'ผู้ใช้'}</div>
                    <div className="text-xs text-gray-500">{user?.email}</div>
                  </div>
                </div>
              </Menu.Button>
            </div>
            
            <Menu.Items className="origin-top-right absolute right-0 mt-2 w-48 rounded-md shadow-lg py-1 bg-white ring-1 ring-black ring-opacity-5 focus:outline-none">
              <Menu.Item>
                {({ active }) => (
                  <button
                    onClick={handleLogout}
                    className={`${
                      active ? 'bg-gray-100' : ''
                    } flex items-center px-4 py-2 text-sm text-gray-700 w-full text-left`}
                  >
                    <PowerIcon className="h-4 w-4 mr-3" />
                    ออกจากระบบ
                  </button>
                )}
              </Menu.Item>
            </Menu.Items>
          </Menu>
        </div>
      </div>
    </div>
  );
};

export default Header;