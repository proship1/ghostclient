'use strict';

module.exports = {
  up: async (queryInterface, Sequelize) => {
    // This seeder creates a default message sequence for new clients
    // The actual default sequence will be created when a client registers
    // This is just a placeholder for the seeder structure
    
    const defaultMessages = [
      'สวัสดีครับ/ค่ะ ขอบคุณสำหรับข้อความของคุณ กรุณารอสักครู่นะครับ/ค่ะ เราจะตอบกลับโดยเร็วที่สุด 😊',
      'หวังว่าคุณยังสนใจสินค้าของเราอยู่นะครับ/ค่ะ หากมีคำถามเพิ่มเติมสามารถสอบถามได้เสมอครับ/ค่ะ',
      'คุณยังสนใจสินค้าของเราอยู่ใช่ไหมครับ/ค่ะ เรามีโปรโมชั่นพิเศษสำหรับคุณ กรุณาตอบกลับเพื่อรับรายละเอียดครับ/ค่ะ',
      'นี่เป็นข้อความสุดท้ายจากเราครับ/ค่ะ หากคุณไม่ตอบกลับ เราจะปิดการสนทนานี้ หากต้องการติดต่ออีกครั้งกรุณาส่งข้อความใหม่ครับ/ค่ะ'
    ];

    const defaultTimers = [5, 60, 180, 360]; // 5 minutes, 1 hour, 3 hours, 6 hours

    console.log('Default message sequence seeder completed');
  },

  down: async (queryInterface, Sequelize) => {
    // Remove any default sequences that were created
    console.log('Default message sequence seeder rolled back');
  }
};