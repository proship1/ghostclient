import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { format } from 'date-fns';
import { th } from 'date-fns/locale';
import { ArrowLeftIcon, UserIcon, ComputerDesktopIcon } from '@heroicons/react/24/outline';
import { dashboardAPI } from '../services/api';
import socketService from '../services/socket';

const ConversationDetail = () => {
  const { conversationId } = useParams();
  const navigate = useNavigate();
  const [conversation, setConversation] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadConversation();
  }, [conversationId]);

  useEffect(() => {
    const handleNewMessage = (data) => {
      if (data.conversationId === conversationId) {
        setConversation(prev => ({
          ...prev,
          messages: [...(prev?.messages || []), {
            id: Date.now(),
            messageText: data.message.text,
            direction: data.message.direction,
            automationTriggered: data.message.automated,
            sentAt: data.message.timestamp
          }]
        }));
      }
    };

    socketService.on('newMessage', handleNewMessage);
    socketService.on('automationMessage', handleNewMessage);

    return () => {
      socketService.off('newMessage', handleNewMessage);
      socketService.off('automationMessage', handleNewMessage);
    };
  }, [conversationId]);

  const loadConversation = async () => {
    try {
      const response = await dashboardAPI.getConversation(conversationId);
      setConversation(response.data.conversation);
    } catch (error) {
      console.error('Failed to load conversation:', error);
      navigate('/conversations');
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

  if (!conversation) {
    return (
      <div className="text-center py-12">
        <h3 className="text-lg font-medium text-gray-900">ไม่พบการสนทนา</h3>
        <button
          onClick={() => navigate('/conversations')}
          className="mt-4 btn-primary"
        >
          กลับไปหน้าการสนทนา
        </button>
      </div>
    );
  }

  return (
    <div>
      <div className="mb-6">
        <button
          onClick={() => navigate('/conversations')}
          className="inline-flex items-center text-sm text-gray-500 hover:text-gray-700 mb-4"
        >
          <ArrowLeftIcon className="h-4 w-4 mr-1" />
          กลับไปหน้าการสนทนา
        </button>
        
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">
              {conversation.customerName || 'ไม่ทราบชื่อ'}
            </h1>
            <p className="text-sm text-gray-600">
              {conversation.facebookPage?.pageName} • 
              {conversation.automationActive ? ' ระบบอัตโนมัติทำงาน' : ' ระบบอัตโนมัติหยุด'}
            </p>
          </div>
        </div>
      </div>

      <div className="card">
        <div className="flex flex-col h-96">
          <div className="flex-1 overflow-y-auto p-4 space-y-4">
            {conversation.messages?.length === 0 ? (
              <div className="text-center text-gray-500 py-8">
                ยังไม่มีข้อความในการสนทนานี้
              </div>
            ) : (
              conversation.messages?.map((message) => (
                <div
                  key={message.id}
                  className={`flex ${message.direction === 'outbound' ? 'justify-end' : 'justify-start'}`}
                >
                  <div className="flex items-end space-x-2 max-w-xs">
                    {message.direction === 'inbound' && (
                      <UserIcon className="h-6 w-6 text-gray-400 flex-shrink-0" />
                    )}
                    <div>
                      <div className={`
                        ${message.direction === 'inbound' 
                          ? 'message-incoming' 
                          : message.automationTriggered 
                            ? 'message-automated' 
                            : 'message-outgoing'
                        }
                      `}>
                        <p className="text-sm">{message.messageText}</p>
                      </div>
                      <p className="text-xs text-gray-500 mt-1 flex items-center">
                        {message.automationTriggered && (
                          <>
                            <ComputerDesktopIcon className="h-3 w-3 mr-1" />
                            อัตโนมัติ •{' '}
                          </>
                        )}
                        {format(new Date(message.sentAt), 'HH:mm dd/MM/yyyy', { locale: th })}
                      </p>
                    </div>
                    {message.direction === 'outbound' && !message.automationTriggered && (
                      <UserIcon className="h-6 w-6 text-primary-400 flex-shrink-0" />
                    )}
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default ConversationDetail;