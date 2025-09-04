import React, { useState, useEffect } from 'react';
import { PlusIcon, PencilIcon, TrashIcon, StarIcon } from '@heroicons/react/24/outline';
import { StarIcon as StarIconSolid } from '@heroicons/react/24/solid';
import { sequencesAPI } from '../services/api';
import toast from 'react-hot-toast';

const MessageSequences = () => {
  const [sequences, setSequences] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [editingSequence, setEditingSequence] = useState(null);
  const [formData, setFormData] = useState({
    name: '',
    messages: [''],
    timers: [5],
    finalAction: 'block'
  });

  useEffect(() => {
    loadSequences();
  }, []);

  const loadSequences = async () => {
    try {
      const response = await sequencesAPI.getSequences();
      setSequences(response.data.sequences);
    } catch (error) {
      toast.error('เกิดข้อผิดพลาดในการดึงข้อมูล');
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    if (formData.messages.some(msg => !msg.trim())) {
      toast.error('กรุณากรอกข้อความให้ครบทุกช่อง');
      return;
    }

    try {
      if (editingSequence) {
        await sequencesAPI.updateSequence(editingSequence.id, formData);
        toast.success('อัพเดทลำดับข้อความสำเร็จ');
      } else {
        await sequencesAPI.createSequence(formData);
        toast.success('สร้างลำดับข้อความสำเร็จ');
      }
      
      setShowModal(false);
      setEditingSequence(null);
      resetForm();
      loadSequences();
    } catch (error) {
      toast.error('เกิดข้อผิดพลาด');
    }
  };

  const handleEdit = (sequence) => {
    setEditingSequence(sequence);
    setFormData({
      name: sequence.name,
      messages: sequence.messages,
      timers: sequence.timers,
      finalAction: sequence.finalAction
    });
    setShowModal(true);
  };

  const handleDelete = async (sequence) => {
    if (!window.confirm('ต้องการลบลำดับข้อความนี้หรือไม่?')) return;
    
    try {
      await sequencesAPI.deleteSequence(sequence.id);
      toast.success('ลบลำดับข้อความสำเร็จ');
      loadSequences();
    } catch (error) {
      toast.error('เกิดข้อผิดพลาดในการลบ');
    }
  };

  const handleSetDefault = async (sequence) => {
    try {
      await sequencesAPI.setDefault(sequence.id);
      toast.success('ตั้งเป็นลำดับข้อความเริ่มต้นสำเร็จ');
      loadSequences();
    } catch (error) {
      toast.error('เกิดข้อผิดพลาด');
    }
  };

  const addMessage = () => {
    setFormData(prev => ({
      ...prev,
      messages: [...prev.messages, ''],
      timers: [...prev.timers, 5]
    }));
  };

  const removeMessage = (index) => {
    if (formData.messages.length <= 1) return;
    
    setFormData(prev => ({
      ...prev,
      messages: prev.messages.filter((_, i) => i !== index),
      timers: prev.timers.filter((_, i) => i !== index)
    }));
  };

  const updateMessage = (index, value) => {
    setFormData(prev => ({
      ...prev,
      messages: prev.messages.map((msg, i) => i === index ? value : msg)
    }));
  };

  const updateTimer = (index, value) => {
    setFormData(prev => ({
      ...prev,
      timers: prev.timers.map((timer, i) => i === index ? parseInt(value) || 1 : timer)
    }));
  };

  const resetForm = () => {
    setFormData({
      name: '',
      messages: [''],
      timers: [5],
      finalAction: 'block'
    });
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
      <div className="flex justify-between items-center mb-8">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">ลำดับข้อความ</h1>
          <p className="mt-2 text-sm text-gray-600">
            จัดการลำดับข้อความติดตามลูกค้า
          </p>
        </div>
        <button
          onClick={() => setShowModal(true)}
          className="btn-primary flex items-center"
        >
          <PlusIcon className="h-5 w-5 mr-2" />
          เพิ่มลำดับข้อความ
        </button>
      </div>

      <div className="grid grid-cols-1 gap-6">
        {sequences.map((sequence) => (
          <div key={sequence.id} className="card">
            <div className="flex items-start justify-between">
              <div className="flex-1">
                <div className="flex items-center space-x-2 mb-2">
                  <h3 className="text-lg font-medium text-gray-900">
                    {sequence.name}
                  </h3>
                  {sequence.isDefault && (
                    <StarIconSolid className="h-5 w-5 text-yellow-400" />
                  )}
                </div>
                <p className="text-sm text-gray-600 mb-4">
                  {sequence.messages.length} ข้อความ • 
                  การกระทำสุดท้าย: {sequence.finalAction === 'block' ? 'บล็อกลูกค้า' : 'แจ้งเตือน'}
                </p>
                
                <div className="space-y-3">
                  {sequence.messages.map((message, index) => (
                    <div key={index} className="flex items-start space-x-3">
                      <div className="flex-shrink-0 w-6 h-6 bg-primary-100 rounded-full flex items-center justify-center text-xs font-medium text-primary-600">
                        {index + 1}
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm text-gray-900">{message}</p>
                        <p className="text-xs text-gray-500">
                          หลังจาก {sequence.timers[index]} นาที
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
              
              <div className="flex items-center space-x-2 ml-4">
                {!sequence.isDefault && (
                  <button
                    onClick={() => handleSetDefault(sequence)}
                    className="p-2 text-gray-400 hover:text-yellow-600"
                    title="ตั้งเป็นค่าเริ่มต้น"
                  >
                    <StarIcon className="h-5 w-5" />
                  </button>
                )}
                <button
                  onClick={() => handleEdit(sequence)}
                  className="p-2 text-gray-400 hover:text-primary-600"
                  title="แก้ไข"
                >
                  <PencilIcon className="h-5 w-5" />
                </button>
                {!sequence.isDefault && (
                  <button
                    onClick={() => handleDelete(sequence)}
                    className="p-2 text-gray-400 hover:text-red-600"
                    title="ลบ"
                  >
                    <TrashIcon className="h-5 w-5" />
                  </button>
                )}
              </div>
            </div>
          </div>
        ))}

        {sequences.length === 0 && (
          <div className="text-center py-12">
            <h3 className="text-lg font-medium text-gray-900">ยังไม่มีลำดับข้อความ</h3>
            <p className="mt-2 text-sm text-gray-600">
              เริ่มต้นสร้างลำดับข้อความติดตามลูกค้าของคุณ
            </p>
            <button
              onClick={() => setShowModal(true)}
              className="mt-4 btn-primary"
            >
              สร้างลำดับข้อความแรก
            </button>
          </div>
        )}
      </div>

      {showModal && (
        <div className="fixed inset-0 bg-gray-600 bg-opacity-50 overflow-y-auto h-full w-full z-50">
          <div className="relative top-20 mx-auto p-5 border w-11/12 max-w-2xl shadow-lg rounded-md bg-white">
            <div className="mb-4">
              <h3 className="text-lg font-medium text-gray-900">
                {editingSequence ? 'แก้ไขลำดับข้อความ' : 'เพิ่มลำดับข้อความใหม่'}
              </h3>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  ชื่อลำดับข้อความ
                </label>
                <input
                  type="text"
                  value={formData.name}
                  onChange={(e) => setFormData(prev => ({ ...prev, name: e.target.value }))}
                  className="input"
                  placeholder="เช่น ติดตามลูกค้าทั่วไป"
                  required
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  ข้อความและเวลา
                </label>
                <div className="space-y-3 max-h-60 overflow-y-auto">
                  {formData.messages.map((message, index) => (
                    <div key={index} className="border rounded-lg p-3">
                      <div className="flex items-center justify-between mb-2">
                        <span className="text-sm font-medium text-gray-700">
                          ข้อความที่ {index + 1}
                        </span>
                        {formData.messages.length > 1 && (
                          <button
                            type="button"
                            onClick={() => removeMessage(index)}
                            className="text-red-600 hover:text-red-800"
                          >
                            <TrashIcon className="h-4 w-4" />
                          </button>
                        )}
                      </div>
                      <textarea
                        value={message}
                        onChange={(e) => updateMessage(index, e.target.value)}
                        className="input mb-2"
                        rows="3"
                        placeholder="กรอกข้อความที่ต้องการส่ง"
                        required
                      />
                      <div className="flex items-center space-x-2">
                        <label className="text-sm text-gray-600">ส่งหลังจาก:</label>
                        <input
                          type="number"
                          min="1"
                          max="10080"
                          value={formData.timers[index]}
                          onChange={(e) => updateTimer(index, e.target.value)}
                          className="w-20 input"
                        />
                        <span className="text-sm text-gray-600">นาที</span>
                      </div>
                    </div>
                  ))}
                </div>
                
                {formData.messages.length < 10 && (
                  <button
                    type="button"
                    onClick={addMessage}
                    className="mt-3 btn-secondary text-sm"
                  >
                    + เพิ่มข้อความ
                  </button>
                )}
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  การกระทำสุดท้าย
                </label>
                <select
                  value={formData.finalAction}
                  onChange={(e) => setFormData(prev => ({ ...prev, finalAction: e.target.value }))}
                  className="input"
                >
                  <option value="block">บล็อกลูกค้า</option>
                  <option value="notify">แจ้งเตือนเจ้าของเพจ</option>
                  <option value="none">ไม่ทำอะไร</option>
                </select>
              </div>

              <div className="flex justify-end space-x-3 pt-4">
                <button
                  type="button"
                  onClick={() => {
                    setShowModal(false);
                    setEditingSequence(null);
                    resetForm();
                  }}
                  className="btn-secondary"
                >
                  ยกเลิก
                </button>
                <button type="submit" className="btn-primary">
                  {editingSequence ? 'อัพเดท' : 'สร้าง'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default MessageSequences;