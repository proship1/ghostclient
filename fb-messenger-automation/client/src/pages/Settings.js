import React, { useState, useEffect } from 'react';
import { LinkIcon, TrashIcon } from '@heroicons/react/24/outline';
import { facebookAPI } from '../services/api';
import { useAuth } from '../contexts/AuthContext';
import toast from 'react-hot-toast';

const Settings = () => {
  const { user, updateProfile } = useAuth();
  const [pages, setPages] = useState([]);
  const [loading, setLoading] = useState(true);
  const [profileData, setProfileData] = useState({ businessName: '' });
  const [connectingPage, setConnectingPage] = useState(false);

  useEffect(() => {
    loadPages();
    setProfileData({ businessName: user?.businessName || '' });
  }, [user]);

  const loadPages = async () => {
    try {
      const response = await facebookAPI.getPages();
      setPages(response.data.pages);
    } catch (error) {
      console.error('Failed to load pages:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleConnectFacebook = async () => {
    try {
      setConnectingPage(true);
      const response = await facebookAPI.getAuthUrl();
      window.open(response.data.authUrl, '_blank', 'width=600,height=600');
      
      toast.success('กรุณาเชื่อมต่อ Facebook Page ในหน้าต่างใหม่');
    } catch (error) {
      toast.error('เกิดข้อผิดพลาดในการเชื่อมต่อ Facebook');
    } finally {
      setConnectingPage(false);
    }
  };

  const handleDisconnectPage = async (pageId) => {
    if (!window.confirm('ต้องการตัดการเชื่อมต่อ Facebook Page นี้หรือไม่?')) return;

    try {
      await facebookAPI.disconnectPage(pageId);
      toast.success('ตัดการเชื่อมต่อสำเร็จ');
      loadPages();
    } catch (error) {
      toast.error('เกิดข้อผิดพลาดในการตัดการเชื่อมต่อ');
    }
  };

  const handleUpdateProfile = async (e) => {
    e.preventDefault();
    
    const result = await updateProfile(profileData);
    if (result.success) {
      toast.success('อัพเดทข้อมูลสำเร็จ');
    } else {
      toast.error(result.error);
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
        <h1 className="text-2xl font-bold text-gray-900">ตั้งค่า</h1>
        <p className="mt-2 text-sm text-gray-600">
          จัดการการตั้งค่าบัญชีและการเชื่อมต่อ
        </p>
      </div>

      <div className="space-y-8">
        <div className="card">
          <h3 className="text-lg font-medium text-gray-900 mb-4">ข้อมูลส่วนตัว</h3>
          <form onSubmit={handleUpdateProfile} className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                อีเมล
              </label>
              <input
                type="email"
                value={user?.email || ''}
                disabled
                className="input bg-gray-50"
              />
            </div>
            
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                ชื่อธุรกิจ
              </label>
              <input
                type="text"
                value={profileData.businessName}
                onChange={(e) => setProfileData(prev => ({ ...prev, businessName: e.target.value }))}
                className="input"
                placeholder="กรอกชื่อธุรกิจของคุณ"
              />
            </div>
            
            <div>
              <button type="submit" className="btn-primary">
                บันทึกการเปลี่ยนแปลง
              </button>
            </div>
          </form>
        </div>

        <div className="card">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-lg font-medium text-gray-900">Facebook Pages</h3>
            <button
              onClick={handleConnectFacebook}
              disabled={connectingPage}
              className="btn-facebook flex items-center"
            >
              {connectingPage ? (
                <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
              ) : (
                <LinkIcon className="h-4 w-4 mr-2" />
              )}
              เชื่อมต่อ Facebook Page
            </button>
          </div>

          {pages.length === 0 ? (
            <div className="text-center py-8">
              <p className="text-gray-500">ยังไม่มี Facebook Page ที่เชื่อมต่อ</p>
              <p className="text-sm text-gray-400 mt-2">
                เชื่อมต่อ Facebook Page เพื่อเริ่มใช้งานระบบอัตโนมัติ
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {pages.map((page) => (
                <div key={page.id} className="flex items-center justify-between p-3 border rounded-lg">
                  <div className="flex items-center space-x-3">
                    <div className="h-10 w-10 bg-primary-100 rounded-full flex items-center justify-center">
                      <span className="text-primary-600 font-medium text-sm">
                        {page.pageName?.charAt(0)}
                      </span>
                    </div>
                    <div>
                      <h4 className="font-medium text-gray-900">{page.pageName}</h4>
                      <p className="text-sm text-gray-500">
                        เชื่อมต่อเมื่อ {new Date(page.createdAt).toLocaleDateString('th-TH')}
                      </p>
                    </div>
                  </div>
                  
                  <div className="flex items-center space-x-2">
                    {page.webhookVerified ? (
                      <span className="badge-green">เชื่อมต่อแล้ว</span>
                    ) : (
                      <span className="badge-yellow">รอการยืนยัน</span>
                    )}
                    <button
                      onClick={() => handleDisconnectPage(page.id)}
                      className="p-2 text-gray-400 hover:text-red-600"
                      title="ตัดการเชื่อมต่อ"
                    >
                      <TrashIcon className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="card">
          <h3 className="text-lg font-medium text-gray-900 mb-4">วิธีการตั้งค่า Facebook App</h3>
          <div className="prose text-sm text-gray-600">
            <ol className="list-decimal list-inside space-y-2">
              <li>ไปที่ <a href="https://developers.facebook.com" target="_blank" rel="noopener noreferrer" className="text-primary-600 hover:underline">Facebook Developers</a></li>
              <li>สร้าง Facebook App ใหม่ หรือใช้ App ที่มีอยู่แล้ว</li>
              <li>เพิ่ม Messenger Platform ใน App</li>
              <li>ตั้งค่า Webhook URL: <code className="bg-gray-100 px-2 py-1 rounded">https://your-domain.fly.dev/webhooks/facebook</code></li>
              <li>ตั้งค่า Verify Token ให้ตรงกับที่กำหนดใน Environment Variables</li>
              <li>Subscribe to Page events: messages, messaging_postbacks</li>
              <li>Generate Page Access Token และเชื่อมต่อผ่านระบบ</li>
            </ol>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Settings;