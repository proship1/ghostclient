import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { format } from 'date-fns';
import { th } from 'date-fns/locale';
import { ChatBubbleLeftRightIcon, MagnifyingGlassIcon } from '@heroicons/react/24/outline';
import { dashboardAPI } from '../services/api';
import socketService from '../services/socket';

const statusColors = {
  active: 'badge-green',
  pending: 'badge-yellow',
  resolved: 'badge-gray',
  blocked: 'badge-red'
};

const statusLabels = {
  active: 'ใช้งานอยู่',
  pending: 'รอดำเนินการ',
  resolved: 'จบการสนทนา',
  blocked: 'ถูกบล็อก'
};

const Conversations = () => {
  const [conversations, setConversations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('all');
  const [pagination, setPagination] = useState({ page: 1, total: 0, pages: 0 });

  useEffect(() => {
    loadConversations();
  }, [search, status, pagination.page]);

  useEffect(() => {
    const handleNewMessage = (data) => {
      setConversations(prev => prev.map(conv => 
        conv.id === data.conversationId 
          ? { ...conv, ...data.conversation, lastMessage: data.message }
          : conv
      ));
    };

    const handleAutomationStarted = (data) => {
      setConversations(prev => prev.map(conv => 
        conv.id === data.conversationId 
          ? { ...conv, automationActive: true }
          : conv
      ));
    };

    const handleCustomerBlocked = (data) => {
      setConversations(prev => prev.map(conv => 
        conv.id === data.conversationId 
          ? { ...conv, ...data.conversation }
          : conv
      ));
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

  const loadConversations = async () => {
    try {
      setLoading(true);
      const response = await dashboardAPI.getConversations({
        page: pagination.page,
        limit: 20,
        search: search || undefined,
        status: status !== 'all' ? status : undefined
      });

      setConversations(response.data.conversations);
      setPagination(response.data.pagination);
    } catch (error) {
      console.error('Failed to load conversations:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleSearchChange = (e) => {
    setSearch(e.target.value);
    setPagination(prev => ({ ...prev, page: 1 }));
  };

  const handleStatusChange = (e) => {
    setStatus(e.target.value);
    setPagination(prev => ({ ...prev, page: 1 }));
  };

  const handlePageChange = (newPage) => {
    setPagination(prev => ({ ...prev, page: newPage }));
  };

  return (
    <div>
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-gray-900">การสนทนา</h1>
        <p className="mt-2 text-sm text-gray-600">
          จัดการและติดตามการสนทนาทั้งหมด
        </p>
      </div>

      <div className="card mb-6">
        <div className="flex flex-col sm:flex-row gap-4">
          <div className="flex-1">
            <div className="relative">
              <MagnifyingGlassIcon className="absolute left-3 top-1/2 transform -translate-y-1/2 h-5 w-5 text-gray-400" />
              <input
                type="text"
                placeholder="ค้นหาชื่อลูกค้า..."
                value={search}
                onChange={handleSearchChange}
                className="pl-10 input"
              />
            </div>
          </div>
          <div>
            <select
              value={status}
              onChange={handleStatusChange}
              className="input"
            >
              <option value="all">ทุกสถานะ</option>
              <option value="active">ใช้งานอยู่</option>
              <option value="pending">รอดำเนินการ</option>
              <option value="resolved">จบการสนทนา</option>
              <option value="blocked">ถูกบล็อก</option>
            </select>
          </div>
        </div>
      </div>

      {loading ? (
        <div className="flex items-center justify-center h-64">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600"></div>
        </div>
      ) : (
        <>
          <div className="bg-white shadow overflow-hidden sm:rounded-md">
            <ul className="divide-y divide-gray-200">
              {conversations.length === 0 ? (
                <li className="px-6 py-12 text-center">
                  <ChatBubbleLeftRightIcon className="mx-auto h-12 w-12 text-gray-400" />
                  <h3 className="mt-2 text-sm font-medium text-gray-900">ไม่มีการสนทนา</h3>
                  <p className="mt-1 text-sm text-gray-500">
                    {search || status !== 'all' 
                      ? 'ไม่พบการสนทนาที่ตรงกับการค้นหา' 
                      : 'ยังไม่มีการสนทนา'
                    }
                  </p>
                </li>
              ) : (
                conversations.map((conversation) => (
                  <li key={conversation.id}>
                    <Link
                      to={`/conversations/${conversation.id}`}
                      className="block hover:bg-gray-50 px-6 py-4"
                    >
                      <div className="flex items-center justify-between">
                        <div className="flex items-center min-w-0 flex-1">
                          <div className="flex-shrink-0">
                            <div className="h-10 w-10 rounded-full bg-primary-100 flex items-center justify-center">
                              <span className="text-primary-600 font-medium text-sm">
                                {conversation.customerName?.charAt(0) || '?'}
                              </span>
                            </div>
                          </div>
                          <div className="min-w-0 flex-1 px-4">
                            <div className="flex items-center justify-between">
                              <p className="text-sm font-medium text-gray-900 truncate">
                                {conversation.customerName || 'ไม่ทราบชื่อ'}
                              </p>
                              <div className="flex items-center space-x-2">
                                {conversation.automationActive && (
                                  <span className="badge-yellow">อัตโนมัติ</span>
                                )}
                                <span className={statusColors[conversation.conversationStatus]}>
                                  {statusLabels[conversation.conversationStatus]}
                                </span>
                              </div>
                            </div>
                            <div className="flex items-center justify-between mt-1">
                              <p className="text-sm text-gray-500 truncate">
                                {conversation.lastMessage?.messageText || 'ไม่มีข้อความ'}
                              </p>
                              <p className="text-xs text-gray-400">
                                {format(new Date(conversation.lastMessageAt), 'dd MMM yyyy HH:mm', { locale: th })}
                              </p>
                            </div>
                            <p className="text-xs text-gray-400 mt-1">
                              {conversation.facebookPage?.pageName}
                            </p>
                          </div>
                        </div>
                      </div>
                    </Link>
                  </li>
                ))
              )}
            </ul>
          </div>

          {pagination.pages > 1 && (
            <div className="mt-6 flex items-center justify-center space-x-2">
              <button
                onClick={() => handlePageChange(pagination.page - 1)}
                disabled={pagination.page <= 1}
                className="btn-secondary disabled:opacity-50"
              >
                ก่อนหน้า
              </button>
              <span className="text-sm text-gray-600">
                หน้า {pagination.page} จาก {pagination.pages}
              </span>
              <button
                onClick={() => handlePageChange(pagination.page + 1)}
                disabled={pagination.page >= pagination.pages}
                className="btn-secondary disabled:opacity-50"
              >
                ถัดไป
              </button>
            </div>
          )}
        </>
      )}
    </div>
  );
};

export default Conversations;